# Coolify или Dokploy: что умеют на нашем сервере

Исследование к issue #97. Здесь только факты с источниками, выбора между вариантами нет.

Условия: Beget VPS (Москва), 2 vCPU / 4 ГБ ОЗУ / 40 ГБ NVMe, Ubuntu 26.04 LTS. Приложение: Next.js standalone + Payload 3 + PostgreSQL 17, загрузки в `/app/media` (подробности в `docs/research/docker-packaging.md` на ветке `research/docker-packaging`). Деплой только после зелёного CI в GitHub Actions. Пик `next build` ≈ 2,27 ГиБ, рантайм сайта ≈ 174 МиБ (замер из того же исследования). Лимит тела Server Actions: 12 МБ.

Проверенные версии на 2026-12-21: Coolify **v4.7.13** (стабильная, 2026-12-19; есть v4.8.0-rc.2), Dokploy **v0.31.13** (2026-12-19). Источники: [Coolify releases](https://github.com/coollabsio/coolify/releases), [Dokploy releases](https://github.com/Dokploy/dokploy/releases).

## 1. Из чего состоит панель и сколько она ест

### Coolify

- Требования из документации: «2 CPU cores, 2 GB RAM, and 10 GB disk space». Работа на 1 ядре / 512 МБ / 4 ГБ возможна, но не рекомендуется ([Installation](https://coolify.io/docs/get-started/installation)).
- Установщик при общем объёме диска меньше 30 ГБ или свободном меньше 20 ГБ только выводит предупреждение и ждёт 5 секунд, установку не прерывает (`REQUIRED_TOTAL_SPACE=30`, `REQUIRED_AVAILABLE_SPACE=20` в [scripts/install.sh](https://github.com/coollabsio/coolify/blob/main/scripts/install.sh)). 40 ГБ под это подходят.
- Контейнеры панели: `coolify` (Laravel; realtime теперь живёт внутри него, отдельный `soketi` выключен), `coolify-db` (`postgres:15-alpine`), `coolify-redis` (`redis:7-alpine`) и прокси `coolify-proxy` (Traefik или Caddy) ([docker-compose.yml](https://github.com/coollabsio/coolify/blob/main/docker-compose.yml), [docker-compose.prod.yml](https://github.com/coollabsio/coolify/blob/main/docker-compose.prod.yml)).
- Официальных цифр потребления в простое нет. Есть пользовательский замер на такой же машине (2 vCPU / 4 ГБ) из [coolify#9489](https://github.com/coollabsio/coolify/issues/9489): `coolify` 320 МиБ, `coolify-realtime` 54 МиБ, `coolify-redis` 20 МиБ, `coolify-db` 77 МиБ, `coolify-proxy` 121 МиБ, в сумме **≈ 0,6 ГиБ**. В том же issue жалоба на постоянную нагрузку CPU контейнера `coolify` (40–45 % одного ядра без приложений) после апрельского обновления 2026 года.
- Был случай, когда `coolify-redis` разросся и съел диск и ОЗУ, мейнтейнер лечил удалением тома Redis и переустановкой ([coolify#8290](https://github.com/coollabsio/coolify/issues/8290)).

### Dokploy

- Требования: «at least 2GB of RAM» и «at least 30GB of disk space», CPU не указан ([Installation](https://docs.dokploy.com/docs/core/installation)).
- Установщик ([install.sh](https://dokploy.com/install.sh)) включает **Docker Swarm** (`docker swarm init`) и поднимает три компонента: сервис `dokploy` (порт 3000), `dokploy-postgres` (`postgres:16`) и контейнер `dokploy-traefik` (`traefik:v3.8.0`, порты 80/443). Redis в текущем установщике нет. Приложения Dokploy работают как Swarm-сервисы.
- Потребление: до декабря 2026 контейнер `dokploy` занимал 464 МиБ на пустом сервере и 633 МиБ с нагрузкой ([dokploy#3755](https://github.com/Dokploy/dokploy/issues/3755)). Мейнтейнеры открыли [dokploy#3909](https://github.com/Dokploy/dokploy/issues/3909) именно про VPS на 4 ГБ, где жалуются на OOM. Ответ: интерфейс переведён с Next.js на TanStack Start ([PR #6214](https://github.com/Dokploy/dokploy/pull/6214), вошёл в v0.31.9). Замер мейнтейнера на 2 vCPU / 4 ГБ: **~190 МБ** в простое против 600–800 МБ раньше, пик 406–443 МБ при 20 параллельных загрузках страниц, образ 1,74 ГБ вместо 4,44 ГБ. Это цифра только процесса `dokploy`, без `dokploy-postgres` и Traefik. Независимых замеров после релиза в issues пока нет, а #3909 остаётся открытым.

### Хватит ли 4 ГБ

Оценка из чисел выше, не замер:

| Что | Coolify | Dokploy |
|---|---|---|
| Панель целиком | ≈ 0,6 ГиБ (замер пользователя) | ~0,2 ГБ процесс `dokploy` + Postgres 16 + Traefik (не замерялось) |
| Сайт (Next standalone) | ≈ 0,17 ГиБ | ≈ 0,17 ГиБ |
| Postgres 17 сайта | не замерялось | не замерялось |
| `next build` на сервере | +2,27 ГиБ пик | +2,27 ГиБ пик |

Если образ собирается в CI (как в разделе 2), пик сборки на сервер не попадает, и в 4 ГБ помещаются оба варианта. Если собирать на сервере, панель, обе базы и сборка близки к 4 ГБ, и нужен swap (см. `docs/deploy.md`).

## 2. Деплой готового образа из GHCR после CI

Схема у обоих одинаковая: Actions собирает образ, пушит в `ghcr.io`, последним шагом дёргает панель. На сервер попадает только то, что прошло CI.

### Coolify

- Тип ресурса **Docker Image** (или Docker Compose с `image:` вместо `build:`). Для приватного образа сервер должен быть залогинен в реестр, например `docker login ghcr.io` ([GitHub Actions](https://coolify.io/docs/applications/ci-cd/github/actions)).
- Триггер: POST на **Deploy webhook URL** приложения с заголовком `Authorization: Bearer <token>`. Токен создаётся в **Keys & Tokens → API Tokens** с правом **Deploy**. На self-hosted API сначала включают в **Settings → Advanced**. Документация прямо советует ставить этот шаг после всех тестов и пуша образа.
- Автодеплой по пушу настраивается в **Advanced → Deployment → Auto deploy**, вариант **Manual deployments only** его выключает. Ручной Deploy и вебхук при этом работают ([Advanced](https://coolify.io/docs/applications/configuration/advanced)). У приложения типа Docker Image нет Git-источника, поэтому пуш в репозиторий его не задевает.

### Dokploy

- Источник **Docker** у приложения. Триггер из Actions: `POST https://<панель>/api/application.deploy` с заголовком `x-api-key` и телом `{"applicationId": "..."}` ([Auto Deploy](https://docs.dokploy.com/docs/core/auto-deploy), [API: Application](https://docs.dokploy.com/docs/api/application)). Пример workflow есть в [Going Production](https://docs.dokploy.com/docs/core/applications/going-production). В нём ошибка: в одном шаге одновременно `uses:` и `run:`, так GitHub Actions не разрешает.
- Есть ещё вебхук для DockerHub (деплой, когда совпал тег), но для GHCR его нет.
- Для GitHub-источника деплой по пушу работает «без настройки». Флаг **Auto Deploy** в General выключает его, в API это поле `autoDeploy`.

Общее: GitHub-раннеры должны достучаться до API панели из интернета. Значит, полностью спрятать панель (только VPN или белый список IP) при деплое вебхуком нельзя. Это следует из схемы, сама документация Coolify говорит то же про Tailscale: вебхуки до панели в tailnet не дойдут ([Secure Your Server](https://coolify.io/docs/knowledge-base/how-to/secure-your-server)).

## 3. Бэкапы Postgres

### Coolify

- Расписание: cron или `daily`/`weekly`/… PostgreSQL снимается `pg_dump` в custom-формате, вариант «All databases» делает `pg_dumpall` с gzip ([Backups](https://coolify.io/docs/databases/backups)).
- Куда: **локально** в `/data/coolify/backups/...` на сервере и, по желанию, в S3-совместимое хранилище, SFTP, FTPS или WebDAV. Можно удалять локальную копию после успешной выгрузки.
- Хранение: «Backups to keep», «Days to keep», «Maximum storage (GB)», отдельно для локальных копий и S3.
- Восстановление **из интерфейса**: Backups → Import backup. Файл можно загрузить с компьютера, взять по пути на сервере или из S3. Restore идёт в одной транзакции, а при замене база подменяется только после успеха ([Restore](https://coolify.io/docs/databases/restore)).
- Оговорки из документации: если база остановлена в момент запуска, запуск пропускается; расписания после сбоев сами не выключаются; «A successful backup only proves that Coolify created a file», то есть restore нужно проверять.
- Это работает для базы, созданной как ресурс Coolify. Для Postgres внутри Compose-сервиса Coolify читает `POSTGRES_PASSWORD`/`POSTGRES_USER`/`POSTGRES_DB` из контейнера.

### Dokploy

- Расписание cron, `pg_dump -Fc --no-acl --no-owner` с gzip, «Keep the latest N» ([Backups](https://docs.dokploy.com/docs/core/databases/backups), [Restore](https://docs.dokploy.com/docs/core/databases/restore)).
- Куда: документация говорит **только об S3-«destinations»**, локальное хранение не описано. Значит, без S3-совместимого хранилища бэкапов по расписанию из панели не будет.
- Восстановление из интерфейса: Backup → Restore, файл выбирается из S3-бакета. Загрузки файла с компьютера в документации нет.
- Отдельно есть бэкап самой панели (база `dokploy-postgres` и `/etc/dokploy` в zip на S3). Ключ шифрования хранится в этой же базе, его нужно сохранить отдельно ([Web Server Backups](https://docs.dokploy.com/docs/core/backups)).
- В v0.31.13 исправлены ошибки бэкапов: брались устаревшие настройки при запуске по расписанию, панель падала при сбое бэкапа ([release v0.31.13](https://github.com/Dokploy/dokploy/releases/tag/v0.31.13)).

## 4. Постоянный том для `media/`

Требования из прошлого исследования: один том на `/app/media` покрывает `media/orders`, а писать в него должен uid 1001 (`nextjs`).

### Coolify

- Configuration → Persistent Storage → Add: Volume Mount (именованный том Docker), Directory Mount (каталог хоста), File Mount, Host File Mount. Для Compose источником правды служит сам compose-файл ([Persistent storage](https://coolify.io/docs/knowledge-base/persistent-storage)).
- Про права: «The user running inside the container must be able to read or write the mounted destination». Для Directory Mount владельца каталога на хосте выставляют самостоятельно.
- **Бэкап тома**: есть scheduled storage backups для Volume Mount и Directory Mount. Это `.tar.gz` с выгрузкой в S3/SFTP/FTPS/WebDAV и с тем же набором ограничений хранения. Можно выбрать «Stop containers during archive», тогда сайт будет недоступен на время архивации. Восстановления **из интерфейса нет**: «does not provide a dashboard restore action», архив скачивают и разворачивают вручную ([Storage backups](https://coolify.io/docs/core/persistent-storage/storage-mounts/backups)). Функция есть в стабильных 4.x (бэкапы томов упоминаются в [v4.5.0](https://github.com/coollabsio/coolify/releases/tag/v4.5.0), SFTP/FTPS/WebDAV добавлены в [v4.7.0](https://github.com/coollabsio/coolify/releases/tag/v4.7.0)).

### Dokploy

- Advanced → Volumes/Mounts: Volume (именованный том), Bind, File Mount ([Applications](https://docs.dokploy.com/docs/core/applications)).
- **Volume Backups** работают «only with Docker named volumes, not with bind mounts». Делаются по cron в S3, есть опция остановить контейнер на время бэкапа. Восстановление **есть в интерфейсе**: Restore Volume, затем бакет, файл и имя тома. Том должен ещё не существовать и не использоваться контейнерами ([Volume Backups](https://docs.dokploy.com/docs/core/volume-backups)).

Как и для баз, бэкапы томов в Dokploy есть только с S3.

## 5. HTTPS, www, лимит тела запроса

### Coolify

- Домен приложения добавляется в разделе Domains с протоколом `https`, сертификат Let's Encrypt выпускает прокси после redeploy. Для www у домена есть настройка **www redirect**: No redirect / Redirect to www / Redirect to non-www. Нужны оба хоста в Domains и DNS-записи для обоих ([Domains](https://coolify.io/docs/knowledge-base/domains)).
- Лимит тела: прокси Coolify (Traefik или Caddy) **сам ограничения не ставит**, ошибка 413 обычно приходит от CDN или веб-сервера внутри контейнера ([Payload Too Large](https://coolify.io/docs/troubleshoot/applications/payload-too-large)).

### Dokploy

- Add Domain → HTTPS → Certificate Provider: Let's Encrypt. Для www: добавить домен `www.…`, затем Advanced → Redirects → пресет www → non-www ([Domains](https://docs.dokploy.com/docs/core/domains)).
- Прокси Traefik v3.8. У Traefik ограничение тела задаётся только buffering-middleware, а `maxRequestBodyBytes` по умолчанию `0`, то есть «unlimited» ([Traefik: Buffering](https://doc.traefik.io/traefik/middlewares/http/buffering/)). Отдельного лимита в документации Dokploy нет.

Итого 12 МБ для Server Actions ни один прокси по умолчанию не режет. Ограничение останется только у самого Next (`bodySizeLimit: "12mb"`).

## 6. Ubuntu 26.04, установка, обновление, Beget

### Coolify

- Документация советует «LTS release such as 20.04, 22.04, or 24.04». 26.04 в списке пока нет, но это LTS ([Installation](https://coolify.io/docs/get-started/installation)). Мейнтейнер в [coolify#11089](https://github.com/coollabsio/coolify/issues/11089) пишет: «Coolify supports Docker 29 on Ubuntu 26.04. We tested docker-ce 29.6.2… on a clean 26.04 install and after an upgrade from 24.04».
- Установка: `curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash` от root. Скрипт ставит Docker последней версии через `get.docker.com` и кладёт файлы в `/data/coolify`. Порты панели: 8000 (UI), 6001 (realtime), 6002 (терминал).
- Обновление: **Settings → Updates**, есть автообновление (по умолчанию проверка раз в час, установка в `0 0 * * *`) или вручную `upgrade.sh <версия>`. `install.sh` для обновления запускать нельзя. Обновляется только панель, приложения не трогаются, сама панель недоступна обычно меньше минуты. Процедуры отката в документации нет, перед обновлением советуют сделать бэкап и сохранить `APP_KEY` ([Upgrade](https://coolify.io/docs/get-started/upgrade)).
- **Маркетплейс Beget**: готовый образ Coolify есть, в каталоге указана версия **4.4.7**, что старше текущей 4.7.13 ([каталог](https://beget.com/en/cloud/marketplace), [страница Coolify](https://beget.com/ru/cloud/marketplace/coolify)). Версия Ubuntu в образе, способ первого входа и обновления на странице не указаны.

### Dokploy

- В документации протестированы Ubuntu 24.04/23.10/22.04/20.04/18.04, Debian 10–12, Fedora 40, CentOS 8/9 ([Installation](https://docs.dokploy.com/docs/core/installation)). Про 26.04 там ничего.
- На 26.04 была проблема: установщик требовал Docker 28.5.0, которого нет в репозитории Docker для 26.04 (там только 29.x), и падал на `docker swarm init` ([dokploy#5471](https://github.com/Dokploy/dokploy/issues/5471), закрыт). В текущем `install.sh` есть обход: если закреплённой 28.5.0 нет, ставится последняя версия, и пакеты Docker фиксируются через `apt-mark hold`.
- Установка: `curl -sSL https://dokploy.com/install.sh | sh`. Порты 80, 443 и 3000 должны быть свободны, иначе установка падает.
- Обновление: из панели (Web Server → Updates → Check for updates) или командой `install.sh | sh -s update`. Автоматически панель только **проверяет** наличие обновлений, причём настройка хранится в браузере. Автоустановки обновлений в документации нет ([Web Server](https://docs.dokploy.com/docs/core/web-server)).
- В маркетплейсе Beget Dokploy **нет**, ставится на чистую Ubuntu.

## 7. Безопасность доступа к панели

### Гонка за первого админа (касается обоих)

- Coolify: «Anyone who reaches the registration page first can become the instance admin and gain root access to your server». Защита: задать `ROOT_USER_EMAIL` и `ROOT_USER_PASSWORD` при установке, тогда регистрация закрыта с самого начала ([Installation](https://coolify.io/docs/get-started/installation), переменные в `install.sh`).
- Dokploy: в открытом [dokploy#5156](https://github.com/Dokploy/dokploy/issues/5156) есть отчёты, что свежие установки (в том числе v0.31.2 на Ubuntu 24.04, ноябрь 2026) захватывались ботами через порт 3000 до того, как владелец успевал зарегистрироваться, вплоть до root на хосте. Предустановки админа в `install.sh` нет. Значит, порт 3000 нужно закрыть файрволом провайдера до установки и открыть только для себя.

### 2FA, домен панели, порты

- Coolify: 2FA и passkeys в профиле, владелец команды может сделать 2FA обязательным ([2FA](https://coolify.io/docs/core/security/authentication/2fa)). Панель можно повесить на домен через прокси, после чего закрыть 8000/6001/6002. Привязку порта меняют через custom compose override (`127.0.0.1:8000:8080` или `ports: !override []`), потому что базовые compose-файлы перезаписываются при обновлении ([Firewall](https://coolify.io/docs/knowledge-base/server/firewall), [Custom Compose Overrides](https://coolify.io/docs/knowledge-base/custom-compose-overrides)).
- Dokploy: 2FA и passkeys у каждого пользователя. Домен панели и кнопка **Disable Port 3000** в Web Server, которая доступна, только если панель уже открыта по своему домену. Ручная команда: `docker service update --publish-rm "published=3000,target=3000,mode=host" dokploy` ([Production Hardening](https://docs.dokploy.com/docs/core/guides/production-hardening), [Web Server](https://docs.dokploy.com/docs/core/web-server)).
- Обе документации предупреждают, что опубликованные Docker-порты **обходят UFW**, и советуют файрвол провайдера ([Coolify Firewall](https://coolify.io/docs/knowledge-base/server/firewall), [Dokploy Tailscale guide](https://docs.dokploy.com/docs/core/guides/tailscale)).

## 8. Зрелость и лицензия

| | Coolify | Dokploy |
|---|---|---|
| Лицензия | Apache-2.0 | Apache-2.0, кроме каталога `/proprietary` (отдельная проприетарная лицензия), см. [LICENSE.MD](https://github.com/Dokploy/dokploy/blob/canary/LICENSE.MD) |
| Звёзды GitHub | ~68,5 тыс. | ~39 тыс. |
| Открытых issues + PR | 27 | 716 |
| Ритм релизов | несколько стабильных в неделю (4.7.11 → 4.7.13 за 5 дней) | несколько в неделю (0.31.9 → 0.31.13 за 10 дней) |
| Версия | 4.x стабильная, готовится 4.8 | 0.x (до 1.0) |
| Опубликованные security advisories | 79 | 100+ (лимит выдачи API) |

Данные по звёздам, issues и релизам взяты из GitHub API 2026-12-21.

Про уязвимости:

- У обоих продуктов много advisories в 2026 году, в том числе critical и high с RCE на хосте. Большинство требуют авторизованного пользователя или касаются разделения команд и организаций. При одном владельце это менее актуально, но обновлять панель всё равно нужно.
- Coolify: например, [CVE-2026-41896](https://github.com/coollabsio/coolify/security/advisories) «Unauthenticated Deployment Trigger via Webhook HMAC Bypass with Null Secret» и серия authenticated RCE (июнь–июль 2026).
- Dokploy: среди прочего CVE-2026-129315, где `install.sh` делал `/etc/dokploy` доступным на запись всем (0777), это локальное повышение до root (ноябрь 2026) ([advisories](https://github.com/Dokploy/dokploy/security/advisories)).

Потеря данных: в issues найдены неисправные бэкапы Dokploy (исправлены в v0.31.13, раздел 3) и разрастание Redis в Coolify (раздел 1). Массовых отчётов о потере данных приложений в найденном нет. Поиск не исчерпывающий.

## 9. Коротко о Portainer и CapRover

- **Portainer** (2.45.6, лицензия Zlib) есть в маркетплейсе Beget (там указана версия 2.39.2). Это интерфейс управления контейнерами, а не PaaS: в нём нет встроенного выпуска HTTPS для приложений и бэкапов баз по расписанию, прокси и бэкапы настраиваются отдельно ([portainer/portainer](https://github.com/portainer/portainer)).
- **CapRover** (v1.17.0, 2026-12-12) живой, работает на Docker Swarm и nginx. В маркетплейсе Beget его нет ([caprover/caprover](https://github.com/caprover/caprover)). Явной причины рассматривать его вместо двух основных кандидатов в рамках вопроса не найдено.

## Сравнение

| Вопрос | Coolify 4.7 | Dokploy 0.31 |
|---|---|---|
| Состав панели | Laravel + Postgres 15 + Redis + Traefik/Caddy | Node + Postgres 16 + Traefik, Docker Swarm |
| ОЗУ панели в простое | ≈ 0,6 ГиБ (замер пользователя) | ~0,2 ГБ процесс `dokploy` (замер мейнтейнера после v0.31.9) + Postgres + Traefik |
| Диск по документации | 10 ГБ (установщик предупреждает при < 30 ГБ) | 30 ГБ |
| Ubuntu 26.04 | не в списке документации, мейнтейнер подтверждает работу | не в списке, установщик обходит проблему с Docker 28 |
| Образ в маркетплейсе Beget | есть (4.4.7) | нет |
| Деплой образа GHCR из Actions | Deploy webhook + Bearer-токен | `POST /api/application.deploy` + `x-api-key` |
| Выключить автодеплой по пушу | Auto deploy → Manual deployments only | Тумблер Auto Deploy |
| Бэкап Postgres: куда | локально и/или S3/SFTP/FTPS/WebDAV | только S3 |
| Restore Postgres в интерфейсе | да, из файла, с сервера или из S3 | да, из S3 |
| Бэкап тома `media` | named volume и bind mount; restore вручную | только named volume; restore в интерфейсе |
| www-редирект | настройка у домена | пресет в Redirects |
| Лимит тела по умолчанию | нет | нет (Traefik `0` = unlimited) |
| Защита первого входа | предустановка админа через env | нет, только файрвол |
| 2FA | да, можно сделать обязательной | да, у каждого пользователя |
| Обновление панели | автообновление по расписанию или вручную | вручную из интерфейса или командой |
| Лицензия | Apache-2.0 | Apache-2.0 + проприетарный каталог |

## Открытые вопросы для обсуждения с владельцем

1. Есть ли у Beget S3-совместимое хранилище, и готов ли владелец за него платить? Для Dokploy без S3 бэкапов из панели нет. Для Coolify без S3 бэкапы остаются на том же сервере.
2. Есть ли у Beget VPS сетевой файрвол на уровне провайдера? Docker-порты обходят UFW, а для Dokploy закрыть 3000 нужно ещё до установки.
3. Брать ли образ Coolify из маркетплейса Beget (4.4.7, версия ОС неизвестна) или ставить панель самому на чистую Ubuntu 26.04?
4. Где будет жить Postgres 17 сайта: ресурсом панели (тогда работают её бэкапы и restore) или в своём compose рядом с приложением?
5. Named volume или каталог хоста для `media/`? От этого зависит, какие бэкапы панели работают (у Dokploy только named volume) и как выставить права для uid 1001.
6. Устраивает ли ручное восстановление `media/` из архива (Coolify) или нужен restore кнопкой (Dokploy, только с S3)?
7. Включать ли автообновление панели (есть только у Coolify), учитывая частые security-релизы у обоих и отсутствие официального отката?
8. Отдельный поддомен для панели (например, `panel.<домен>`) с 2FA и закрытыми прямыми портами? Учесть, что API панели должен быть доступен раннерам GitHub для вебхука, иначе нужен деплой по SSH.
9. Достаточно ли нам ~0,2 ГБ против ~0,6 ГиБ разницы в ОЗУ панели, если сборка вынесена в CI? Цифры Dokploy пока известны только от мейнтейнера.
10. Нужен ли swap на случай аварийной сборки на сервере (`next build` ≈ 2,27 ГиБ)?
