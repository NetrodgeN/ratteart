# Развёртывание и эксплуатация

Единственный источник правды о сервере: установка с нуля, релиз, откат, бэкапы, восстановление, чек-листы.
Термины («панель», «админка», «релиз», «откат», «бэкап», «снапшот») — из `GLOSSARY.md`.

Репозиторий публичный: IP сервера, поддомен панели, ключи и данные оператора сюда не пишутся. В командах вместо них
`<IP>`, `<панель>`, `<бакет>`.

Команды и названия в панели сверены с документацией и исходниками Coolify 4.7.13, restic 0.18.1 (версия в Ubuntu
26.04), Docker, Ubuntu и Healthchecks.io. Что проверить не удалось, помечено **[не проверено]**. На настоящем
сервере инструкция ещё не прогонялась.

## Что где работает

VPS Beget в Москве (2 vCPU, 4 ГБ ОЗУ, 40 ГБ NVMe), Ubuntu 26.04 LTS. На нём Coolify (панель и прокси Traefik) и два
отдельных ресурса: приложение из образа GHCR и PostgreSQL 17. Только production, без staging. Образ собирает CI, на
сервере сборки нет. Канонический адрес — `https://ratteart.ru`.

| Что | Где | Бэкап |
| --- | --- | --- |
| База | ресурс PostgreSQL в Coolify | Coolify → S3 Beget, ежедневно |
| Загрузки | том Coolify в `/app/media` | restic с хоста → тот же бакет, ежедневно |
| Настройки и секреты | переменные ресурса в Coolify | менеджер паролей разработчика |

В менеджере паролей (вне сервера) должны лежать: пароль root в панели Beget, вход и recovery-коды Coolify, `APP_KEY`
Coolify, `PAYLOAD_SECRET`, пароль репозитория restic, ключи S3, вход в Healthchecks.io и UptimeRobot.

### Два правила

1. **Ресурс приложения не удалять и не пересоздавать.** Имя тома начинается с UUID ресурса: новый ресурс получит
   новый пустой том. Настройки меняются в существующем ресурсе. Storage Name тома тоже не менять.
2. **Тома не удаляются автоочисткой.** В Servers → сервер → Docker Cleanup → Advanced cleanup остаётся
   **Keep unused volumes**. Вручную — никаких `docker volume prune` и `docker system prune --volumes`.

## 1. Сервер

Заходим по SSH как `root` (ключ добавляется в панели Beget при создании сервера). Coolify управляет этим же сервером
по SSH под root, поэтому вход root по ключу должен остаться.

- [ ] Обновления, пакеты, часовой пояс (по нему работают cron и расписания):

  ```bash
  apt update && apt full-upgrade -y
  apt install -y cron curl restic unattended-upgrades ufw openssh-server
  timedatectl set-timezone Europe/Moscow
  systemctl restart cron
  ```

- [ ] SSH только по ключу. Сначала убедиться, что ключ лежит в `/root/.ssh/authorized_keys`, и не закрывать текущую
      сессию, пока вход не проверен во второй. Имя файла начинается с `00-`: в sshd выигрывает первое значение.

  ```bash
  printf 'PubkeyAuthentication yes\nPasswordAuthentication no\nPermitRootLogin prohibit-password\n' \
    > /etc/ssh/sshd_config.d/00-chehole.conf
  sshd -t && systemctl restart ssh
  sshd -T | grep -E '^(passwordauthentication|permitrootlogin)'
  ```

- [ ] Файрвол. У Beget нет файрвола на уровне провайдера, поэтому только UFW:

  ```bash
  ufw allow OpenSSH
  ufw allow 80/tcp
  ufw allow 443
  ufw enable
  ```

  **UFW не закрывает порты, опубликованные Docker.** Поэтому лишние порты убираются в настройках Coolify (шаг 4) и
  проверяются снаружи (шаг 12).

- [ ] Swap 2 ГБ — страховка на случай нехватки ОЗУ (если `swapon --show` пуст):

  ```bash
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  ```

## 2. Журналы: не дольше 30 дней

Политика конфиденциальности обещает хранить журналы сервера 30 дней. Coolify по умолчанию ставит Docker-драйвер
`json-file` с `max-size`/`max-file` — это ограничивает только размер: на тихом сайте записи с IP жили бы годами.
Поэтому все контейнеры пишут в journald, а срок задаётся ему.

**Делать до установки Coolify и Docker.** Уже созданные контейнеры сохраняют старый драйвер, пока их не пересоздать.

- [ ] journald: файл журнала меняется раз в сутки, файлы старше 29 дней удаляются — запись живёт не больше 30 дней.
      `SystemMaxUse` ограничивает размер. Пересылка в syslog выключается: у Ubuntu она включена, и копия легла бы в
      `/var/log` мимо этого срока.

  ```bash
  mkdir -p /etc/systemd/journald.conf.d
  cat > /etc/systemd/journald.conf.d/zz-chehole.conf <<'EOF'
  [Journal]
  Storage=persistent
  MaxRetentionSec=29day
  MaxFileSec=1day
  SystemMaxUse=1G
  ForwardToSyslog=no
  EOF
  systemctl restart systemd-journald
  ```

- [ ] Если стоит rsyslog (`systemctl list-unit-files rsyslog.service`), убрать его и накопленные им файлы: сообщения
      ядра (в том числе блокировки UFW) он читает сам, мимо journald.

  ```bash
  systemctl disable --now syslog.socket rsyslog
  rm -f /var/log/syslog* /var/log/auth.log* /var/log/kern.log* /var/log/ufw.log*
  ```

- [ ] Docker. `default-address-pools` — значения Coolify по умолчанию; когда они уже заданы, установщик Coolify не
      переписывает `daemon.json` (иначе вернул бы `json-file`). `log-opts` не добавлять: `max-size` — настройка
      `json-file`.

  ```bash
  mkdir -p /etc/docker
  cat > /etc/docker/daemon.json <<'EOF'
  {
    "log-driver": "journald",
    "default-address-pools": [{ "base": "10.0.0.0/8", "size": 24 }]
  }
  EOF
  ```

- [ ] В панели **не включать** Traffic Analytics (Servers → сервер → Analytics) и Log Drains: первое пишет access-лог
      Traefik с IP в файл `/data/coolify/proxy/`, мимо journald, второе меняет драйвер логов.

### Проверка (после шага 9 и ещё раз через 31 день)

```bash
docker info --format '{{.LoggingDriver}}'                                       # journald
docker ps -aq | xargs docker inspect -f '{{.Name}} {{.HostConfig.LogConfig.Type}}'   # все journald
systemd-analyze cat-config systemd/journald.conf | grep -E '^(MaxRetentionSec|MaxFileSec|ForwardToSyslog)'
journalctl -o short-iso | head -n 2          # дата самой старой записи: не старше 30 дней
find /var/log -type f -mtime +30 -name '*log*'
ls /data/coolify/proxy/access.log 2>/dev/null                                   # файла быть не должно
```

`docker logs` и логи в панели с journald работают как раньше. Логи удалённых контейнеров остаются:
`journalctl CONTAINER_NAME=<имя>`.

`find` может показать старые служебные файлы, которые перестали пополняться (отчёты установки). Если в таком файле
есть IP посетителей, его удалить и найти, кто его пишет.

## 3. Coolify

- [ ] Установить скриптом с сайта, с заранее заданным админом: тогда регистрация в браузере закрыта с первой минуты.
      Образ из маркетплейса Beget не использовать. Пароль — из менеджера паролей: от 8 символов, с заглавной,
      строчной, цифрой и спецсимволом, без `'`. Пробел в начале строки не даёт ей попасть в историю bash.

  ```bash
   env ROOT_USER_EMAIL='<email>' ROOT_USER_PASSWORD='<пароль>' \
    bash -c 'curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash'
  ```

  Установщик сам поставит Docker. Строка «Using the existing network pool» в выводе означает, что `daemon.json` не
  тронут.

## 4. Порты панели — только на `127.0.0.1`

- [ ] Файл `/data/coolify/source/docker-compose.custom.yml` (обновления Coolify его не затирают):

  ```yaml
  services:
    coolify:
      ports: !override
        - "127.0.0.1:${APP_PORT:-8000}:8080"
        - "127.0.0.1:${SOKETI_PORT:-6001}:6001"
        - "127.0.0.1:6002:6002"
  ```

  ```bash
  cd /data/coolify/source
  docker compose --env-file .env -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.custom.yml up -d
  ```

- [ ] Пока у панели нет домена, заходить через SSH-туннель со своей машины и открывать `http://localhost:8000`:

  ```bash
  ssh -L 8000:127.0.0.1:8000 -L 6001:127.0.0.1:6001 -L 6002:127.0.0.1:6002 root@<IP>
  ```

- [ ] Прокси Coolify по умолчанию публикует ещё и порт `8080`. Servers → сервер → Proxy → Configuration: удалить
      строку `'8080:8080'` из `ports`, сохранить, перезапустить прокси (если он ещё не запущен — Start Proxy).

## 5. DNS у Beget

- [ ] `A @` и `A www` → `<IP>`; `A <панель>` → `<IP>` (имя поддомена придумать самому и никуда в репозиторий не
      писать).
- [ ] `CAA 0 issue "letsencrypt.org"` — сразу, до первого сертификата. Поддерживает ли редактор DNS Beget записи CAA,
      **[не проверено]**; если нет — написать в поддержку.
- [ ] `AAAA` не заводить, пока IPv6 на сервере не настроен и не проверен.
- TXT для Яндекс Вебмастера позже добавит Соня.

## 6. Панель: домен, доступ, алерты, S3

- [ ] Settings → General → URL: `https://<панель>.ratteart.ru`. Открыть панель по домену; после этого туннель не
      нужен. Там же Instance timezone — `Europe/Moscow`; Servers → сервер → General → Server timezone — тоже.
- [ ] Profile → Two-factor Authentication → Configure 2FA; recovery-коды — в менеджер паролей. Для команды включить
      обязательную 2FA.
- [ ] Settings → Advanced: Registration disabled; API Access включён (нужен вебхуку деплоя).
- [ ] Servers → сервер → Advanced → Disk usage → Notification threshold: `80`.
- [ ] Servers → сервер → Docker Cleanup: по диску, Disk threshold `80`, удаление томов и сетей выключено.
- [ ] **Автообновление Coolify выключить** (Settings → Updates → Automatic updates). Оно не умеет ставить только
      патчи: поставит и новую минорную версию. Обновления — вручную, см. «Изменения системы».
- [ ] Алерты (только разработчику). Бота создать у `@BotFather`, chat id взять из
      `https://api.telegram.org/bot<токен>/getUpdates` после сообщения боту. Notifications → Telegram: Bot API token,
      Chat ID, Save changes, Enable, Send test. События:

  | Включить | Выключить |
  | --- | --- |
  | Deployment failure | Deployment success |
  | Resource status changes, Restart limit reached | Server reachable, Server unreachable |
  | Backup failure | Backup success |
  | Disk usage warning, Server patching | Docker cleanup success, Scheduled task success |
  | Docker cleanup failure | |

  Токен и chat id хранятся только в Coolify.

- [ ] S3 Beget: в панели Beget создать бакет в Санкт-Петербурге **без публичного доступа**. Ключи — в разделе
      «Реквизиты доступа» бакета. Версионирование должно быть выключено, иначе удалённые копии останутся в бакете
      дольше 30 дней (в документации Beget о нём ничего нет, **[не проверено]**).
- [ ] Coolify → Storage → New storage → S3: endpoint `https://s3.ru1.storage.beget.cloud`, Region `ru1`, Bucket, ключи.
      **[не проверено]**: endpoint и регион сверить с «Реквизитами доступа» бакета. Validate Connection.
- [ ] Settings → Backup: настроить бэкап самой панели (с копией в S3), а `APP_KEY` сохранить отдельно — без него
      бэкап панели бесполезен: `grep '^APP_KEY=' /data/coolify/source/.env`.

## 7. База

- [ ] Project → Environment `production` → New Resource → PostgreSQL. Образ выбрать **PostgreSQL 17**
      (по умолчанию предлагается 18). Initial database: `chehole`. Пароль сгенерирован панелью.
- [ ] Порты не публиковать, Public access не включать. Start.
- [ ] Скопировать **Postgres URL (internal)** — это `DATABASE_URL` приложения.

## 8. Приложение

Образ — `ghcr.io/netrodgen/ratteart`, его публикует job `deploy` при слиянии в `master` (см. «Релиз»). Поэтому
первый релиз идёт раньше этого шага: пока секреты Environment `production` не заданы, его прогон краснеет на шаге
«Вебхук деплоя», а образ к этому времени уже опубликован. Ресурс после создания разворачивается кнопкой Deploy;
вебхук и токен для следующих релизов берутся из него же.

- [ ] После первой публикации сделать пакет в GitHub публичным (Package settings → Change visibility): иначе сервер
      его не скачает.
- [ ] New Resource → Docker Image: имя `ghcr.io/netrodgen/ratteart`, тег `latest`. General → Ports Exposes: `3000`.
      Port mappings и своё имя контейнера не задавать — с ними нет обновления без простоя. Автодеплой по пушу у такого
      ресурса отсутствует.
- [ ] Persistent Storage → Add → Volume Mount: Name `media`, Destination Path `/app/media`. Каталог хоста не
      использовать. Процесс в образе работает под пользователем `node` (uid 1000), новый том получает его владельцем.
- [ ] Environment Variables (только эти; «Available at Buildtime» не нужен):

  | Переменная | Значение |
  | --- | --- |
  | `DATABASE_URL` | Postgres URL (internal) |
  | `PAYLOAD_SECRET` | `openssl rand -hex 32`, копия — в менеджер паролей |
  | `SITE_URL` | `https://ratteart.ru` |
  | `INITIAL_ADMIN_EMAIL` | email первого администратора — **только на первый запуск** |
  | `INITIAL_ADMIN_PASSWORD` | его временный пароль без `$` и кавычек — тоже |

  Без `DATABASE_URL`, `PAYLOAD_SECRET`, `SITE_URL`, а на пустой базе и без двух `INITIAL_ADMIN_*`, приложение не
  стартует и пишет в лог, чего не хватает. Не задавать: `GIT_SHA` (его задаёт образ, по нему CI проверяет версию),
  `PUBLIC_URL`, `DB_PUSH`, `TEST_ADMIN_*`, `NEXT_PUBLIC_YM_ID` (вшивается при сборке, здесь не действует).

- [ ] Healthcheck (вкладка Healthcheck → заполнить, Save changes, Enable). Он нужен: без него Coolify снимает старый
      контейнер, не дожидаясь готовности нового (для ресурса Docker Image `HEALTHCHECK` из образа деплой не ждёт).

  | Поле | Значение |
  | --- | --- |
  | Check type | HTTP, `GET`, `http` |
  | Host | `127.0.0.1` (не `localhost`: приложение слушает только IPv4) |
  | Port / Path | `3000` / `/api/health` |
  | Expected code | `200` |
  | Interval / Timeout / Retries / Start period | `10` / `5` / `6` / `60` секунд |

- [ ] Advanced → Max restart count оставить `10`: после десяти падений подряд Coolify останавливает контейнер и шлёт
      «Restart limit reached».
- [ ] Deploy. Для первой проверки можно открыть служебный домен `sslip.io`, который выдаст Coolify.

## 9. Домен и редиректы

- [ ] Domains → Add domain: `https` + `ratteart.ru`, порт `3000`. Служебный домен `sslip.io` удалить. Redeploy.
- [ ] Domains → Redirects: Redirect HTTP to HTTPS — включено, Redirect type — **Permanent**.
- [ ] `www` отдельным доменом в ресурс **не** добавлять. Встроенный «Redirect to non-www» ведёт `http://www.` в два
      шага (сначала на `https://www.`), а нужен один. Вместо него: Servers → сервер → Proxy → Dynamic Configurations →
      Add, файл `www-redirect`:

  ```yaml
  http:
    middlewares:
      www-to-apex:
        redirectRegex:
          regex: "^https?://www\\.ratteart\\.ru(:\\d+)?/(.*)"
          replacement: "https://ratteart.ru/${2}"
          permanent: true
    routers:
      www-http:
        rule: "Host(`www.ratteart.ru`)"
        entryPoints: [http]
        middlewares: [www-to-apex]
        service: noop@internal
        priority: 1000
      www-https:
        rule: "Host(`www.ratteart.ru`)"
        entryPoints: [https]
        middlewares: [www-to-apex]
        service: noop@internal
        priority: 1000
        tls:
          certResolver: letsencrypt
  ```

  Файл проверен на Traefik 3.8 локально (без выпуска сертификата).

- [ ] Проверить четыре адреса. Команда делает GET; `curl -I` (HEAD) покажет 308 вместо 301.

  ```bash
  for u in http://ratteart.ru http://www.ratteart.ru https://www.ratteart.ru https://ratteart.ru; do
    echo "== $u"; curl -sS -D - -o /dev/null "$u/faq?x=1" | grep -iE '^(HTTP|location)'
  done
  ```

  Первые три: один `301` на `https://ratteart.ru/faq?x=1`; последний — `200`.

## 10. Бэкап базы

- [ ] Ресурс PostgreSQL → Backups → + Add, расписание `0 3 * * *` (Timezone должен показывать `Europe/Moscow`).
      База — `chehole`.
- [ ] S3 storage: выбрать хранилище, Enable S3. Local copy оставить (не «Delete after S3 upload»).
- [ ] Retention. Локально: **Backups to keep** `3`, остальное `0`. S3: **Days to keep** `29`, остальное `0`. Дни
      считаются от самой новой копии, поэтому удалённые данные исчезают из S3 не позже чем через 30 дней.
- [ ] Back up now → в Executions: Success, размер больше нуля, загрузка в S3 успешна.

## 11. Бэкап загрузок

Coolify бэкапит только базу. Загрузки копирует `scripts/backup-media.sh`: `restic backup`, удаление копий старше
30 дней (`forget --prune`), первого числа — `restic check`. Успех и сбой он отправляет в Healthchecks.io; пустой или
отсутствующий каталог — тоже сбой.

- [ ] Healthchecks.io → новая проверка «backup-media»: Cron Expression `30 3 * * *`, Server's Time Zone
      `Europe/Moscow`, Grace Time 1 час. Интеграции: Telegram (подключается на странице Integrations,
      **[не проверено]**).
- [ ] Загрузить хотя бы одну картинку в админке (иначе скрипт откажется: каталог пуст).
- [ ] Скопировать скрипт со своей машины (из корня репозитория):

  ```bash
  scp scripts/backup-media.sh root@<IP>:/usr/local/sbin/chehole-backup-media
  ssh root@<IP> chmod 755 /usr/local/sbin/chehole-backup-media
  ```

- [ ] На сервере найти путь тома и записать настройки:

  ```bash
  docker volume ls | grep media
  docker volume inspect -f '{{.Mountpoint}}' <имя тома>
  mkdir -p /etc/chehole && touch /etc/chehole/backup.env && chmod 600 /etc/chehole/backup.env
  nano /etc/chehole/backup.env
  ```

  ```bash
  MEDIA_DIR=/var/lib/docker/volumes/<имя тома>/_data
  RESTIC_REPOSITORY=s3:https://s3.ru1.storage.beget.cloud/<бакет>/restic
  RESTIC_PASSWORD='<openssl rand -hex 32, копия — в менеджере паролей>'
  AWS_ACCESS_KEY_ID='<ключ>'
  AWS_SECRET_ACCESS_KEY='<секрет>'
  AWS_DEFAULT_REGION=ru1
  HEALTHCHECKS_URL=https://hc-ping.com/<uuid>
  ```

  **Без пароля restic копии не расшифровать.**

- [ ] Создать репозиторий, сделать первую копию с проверкой и убедиться, что в Healthchecks пришла отметка.
      С Beget S3 restic ещё не проверялся, **[не проверено]**.

  ```bash
  set -a; . /etc/chehole/backup.env; set +a
  restic init
  RESTIC_CHECK=1 chehole-backup-media
  restic snapshots
  ```

- [ ] Cron:

  ```bash
  cat > /etc/cron.d/chehole-backup <<'EOF'
  30 3 * * * root set -a && . /etc/chehole/backup.env && set +a && /usr/local/sbin/chehole-backup-media 2>&1 | logger -t chehole-backup
  EOF
  ```

  Вывод: `journalctl -t chehole-backup`.

## 12. Мониторинг и проверка портов

- [ ] Пульс: сервер раз в 5 минут проверяет свой сайт и отмечается. Healthchecks.io → проверка «pulse»: Period
      5 минут, Grace Time 10 минут, Telegram.

  ```bash
  cat > /etc/cron.d/chehole-pulse <<'EOF'
  */5 * * * * root { curl -fsS -m 10 -o /dev/null https://ratteart.ru/api/health && curl -fsS -m 10 --retry 5 -o /dev/null https://hc-ping.com/<uuid>; } 2>&1 | logger -t chehole-pulse
  EOF
  chmod 600 /etc/cron.d/chehole-pulse
  ```

  Ping URL — секрет и лежит только в этом файле.

- [ ] Внешний сторож: UptimeRobot (Free), монитор HTTP(s) на `https://ratteart.ru/api/health`, интервал 5 минут, алерт
      на email разработчика. Названия кнопок **[не проверено]**.
- [ ] Порты снаружи, **с другой машины**:

  ```bash
  nmap -Pn -p- <IP>
  ```

  Открыты только `22`, `80`, `443`. Всё остальное (`8000`, `6001`, `6002`, `8080`, `5432`) — ошибка настройки. Если у
  сервера есть IPv6, проверить и его (`nmap -6`).

## Уведомления о заказах в Telegram

Для заказов нужен отдельный бот. Боты панели и бэкапов продолжают работать независимо.

1. В [BotFather](https://t.me/BotFather) отправь `/newbot`, укажи имя и свободное имя пользователя с окончанием `bot`. Сохрани токен в менеджере паролей. [Инструкция Telegram](https://core.telegram.org/bots/tutorial).
2. Соня открывает личный чат с новым ботом и нажимает «Запустить». Попроси её прислать боту условную фразу, чтобы отличить её чат от чужого.
3. В локальном PowerShell 7 выполни команду ниже. Введи токен в скрытом приглашении. По условной фразе найди нужное сообщение и скопируй только числовой идентификатор личного чата. Не публикуй результат, адрес запроса или ошибки. Если сообщений нет, попроси Соню написать ещё раз. [Описание getUpdates](https://core.telegram.org/bots/api#getupdates).

   ```powershell
   $token = Read-Host 'Токен бота' -MaskInput
   try {
     $updates = Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/getUpdates"
     $updates.result.message | Where-Object { $_.chat.type -eq 'private' } |
       Select-Object @{Name='ChatId';Expression={$_.chat.id}},text
   } catch { Write-Warning 'Проверь токен и доступность Telegram' }
   finally { Remove-Variable token,updates -ErrorAction SilentlyContinue }
   ```

### Локальная проверка

Используй отдельного тестового бота и свой личный чат. Выполни шаги 1–3 выше со своим аккаунтом. В локальном `.env` рядом с `package.json` задай переменные ниже, заменив значения в угловых скобках. Не добавляй `.env` в Git.

```dotenv
TELEGRAM_NOTIFICATIONS_ENABLED=true
TELEGRAM_BOT_TOKEN=<токен тестового бота>
TELEGRAM_CHAT_ID=<числовой идентификатор личного чата>
```

Убедись, что локальная база запущена. Перезапусти `pnpm dev`, войди в `/admin/globals/telegram` под администратором и нажми «Проверить Telegram». Для проверки настоящей заявки включи «Уведомления о новых заказах», сохрани и отправь заявку через `/order`. Заказ, созданный вручную в админке, уведомления не создаёт.

Тестовое сообщение приходит без кнопки. Ссылка в уведомлении о заказе строится из `SITE_URL`. Если адрес не задан, она ведёт на localhost текущего порта. На телефоне это сам телефон. Для проверки кнопки укажи в `SITE_URL` адрес тестового сайта, доступный с устройства, и перезапусти сервер. Перед Playwright останови локальный сервер с реальной отправкой, чтобы тесты запустили свой.

### Подключение на сервере

Выполни шаги 1–3 для рабочего бота и личного чата Сони.

1. В панели Coolify в переменных окружения приложения задай для запуска контейнера `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` и `TELEGRAM_NOTIFICATIONS_ENABLED=true`. Убери их из аргументов сборки. Примени изменения при следующем развёртывании. Для разработки используй другой бот и чат.
2. В админке открой «Настройки → Telegram». Разработчик нажимает «Проверить Telegram» и сверяет получение сообщения с Соней. Проверка работает и при выключенном переключателе в админке. Она не создаёт заказ. Отметка о наличии реквизитов сама по себе не подтверждает доставку.

Художник и разработчик могут изменить «Уведомления о новых заказах» и сохранить настройку без перезапуска. По умолчанию переключатель включён. Серверное разрешение по умолчанию выключено и имеет приоритет. При паузе новые задания не создаются, уже начатую отправку отозвать нельзя. После включения продолжается доставка только для новых заказов с заданием младше суток. Заказы за время паузы остаются в админке.

Если сообщение не пришло, проверь настройки и карточку заказа. При ошибке проверь доступность Telegram и реквизиты. После суток повторов появляется предупреждение в списке. Для заказа со статусом «Новый» нажми «Отправить повторно», чтобы сделать одну попытку. Если подтверждение потерялось, возможен дубль с тем же номером. При восстановлении из бэкапа сначала отключи отправку на сервере и проверь очередь. Перед откатом выключи интеграцию, новые таблицы оставь в базе.

## Релиз

Релиз — это слияние `dev` → `master`. Прогон CI на `master` после всех проверок сам публикует образ и вызывает деплой;
SSH из CI нет.

Настройки GitHub (один раз):

- [ ] Settings → Environments → `production`: Deployment branches and tags — только `master`, без ревьюеров.
- [ ] В нём секреты `COOLIFY_DEPLOY_WEBHOOK` (ресурс приложения → Webhooks → Deploy Webhook) и `COOLIFY_TOKEN`
      (Keys & Tokens → API Tokens, только право `deploy`).
- [ ] Там же переменная `SITE_URL` = `https://ratteart.ru`.

Счётчик Метрики вшивается в образ при сборке: `NEXT_PUBLIC_YM_ID` — переменная **репозитория** (Settings → Secrets and
variables → Actions → Variables), не Environment. Её получают только сборка и smoke-тест релиза; без неё образ выходит
без счётчика. Задавать только после проверки юридических текстов юристом и информационного письма в РКН; Метрика и
Вебмастер подключаются после наполнения сайта. Новое значение действует со следующего релиза.

В интерфейсе Метрики при заведении счётчика:

- включить Вебвизор (Настройки → Счётчик); что клиент ввёл или загрузил, код скрывает сам;
- завести цели типа «JavaScript-событие» с идентификаторами `order_start`, `order_submit`, `order_error`,
  `constructor_start`, `constructor_order`, `shop_buy`, `want_similar`, `telegram_click` — без этого цели не считаются.
  Параметры: `place` у `telegram_click` (`footer`, `home`, `faq`, `handoff`), `reason` у `order_error`.

Порядок релиза:

1. PR `dev` → `master`. Если он меняет `src/migrations` (CI предупредит) — **сначала** ресурс PostgreSQL → Backups →
   Back up now и дождаться Success.
2. Merge. CI: проверки → job `image` (сборка и smoke-тест) → job `deploy` публикует этот же образ с тегами
   `sha-<коммит>` и `latest` и вызывает вебхук.
3. Coolify поднимает новый контейнер рядом со старым, тот при старте применяет миграции; старый снимается только после
   зелёного healthcheck.
4. CI до ~3 минут ждёт свой SHA на `https://ratteart.ru/api/health`. Не дождался — прогон красный, приходит письмо.

Прогоны на `master` идут по очереди, новый push начатый прогон не прерывает. Ждать может только один: если слить
ещё раз, пока предыдущий ждёт, ожидающий отменится, а его изменения выйдут вместе с более новыми. Старые теги в GHCR
не чистить — они нужны для отката.

**Прогоны старых коммитов на `master` не перезапускать** («Re-run»): такой деплой вернёт на сайт старый код и сделает
его `latest`. Упавший `deploy` последнего прогона можно перезапустить («Re-run failed jobs») в течение суток: столько
хранится проверенный образ, потом — «Re-run all jobs».

## Откат

Откатывается только код: заказы и правки остаются. Миграции только вперёд, поэтому предыдущий образ обязан работать с
новой схемой, а удаление и переименование колонок делается в два релиза.

**Срочный** (без CI):

1. Ресурс приложения → General → Docker Image Tag or Hash: `sha-<прошлый коммит>` (полный SHA; из списка тегов GHCR или
   прошлого прогона CI). Save → Redeploy.
2. Проверить SHA: `curl https://ratteart.ru/api/health`.

**Штатный** (следом за срочным или вместо него): revert-PR в `dev`, затем `dev` → `master`. **Перед** этим слиянием
вернуть в панели тег `latest`, не нажимая Redeploy: деплой из CI разворачивает то, что указано в ресурсе, и с тегом
`sha-…` прогон будет красным.

## Упавшая миграция

Приложение применяет миграции при старте. Каждая — в своей транзакции: упавшая откатывается, процесс завершается с
ошибкой, новый контейнер не становится здоровым, Coolify оставляет старый, деплой красный. Миграции того же релиза,
прошедшие до упавшей, остаются в базе.

1. Сайт: `curl https://ratteart.ru/api/health` отвечает прошлым SHA. Если нет — срочный откат.
2. Причина: Deployments → лог деплоя, или `journalctl --since '1 hour ago' -g 'Сервер не запущен' -o cat` и строки
   рядом (`journalctl --since '1 hour ago' -u docker`).
3. Исправить миграцию в `dev` (упавшая не записана в `payload_migrations`, её можно править), выпустить релиз.
4. Бэкап восстанавливать, только если данные испорчены (см. «Восстановление»): заказы, пришедшие после копии,
   потеряются.
5. **Не** запускать против production-базы Payload без `NODE_ENV=production` (dev-сервер, `pnpm seed`, CLI): появится
   dev-запись миграций, и следующий старт зависнет на подтверждении.

## Изменения системы

**Перед** обновлением Coolify, апгрейдом Ubuntu, обновлением Docker или крупной правкой настроек сервера — снапшот в
панели Beget (раздел «Снапшоты» сервера; создаётся только вручную). На время снимка диск может не отвечать
**[не проверено]**. Снапшот — не бэкап. **Снапшоты старше 30 дней удалять**: в них журналы и уже удалённые данные
клиентов.

- Coolify (раз в неделю смотреть, есть ли новая версия): release notes → снапшот → Settings → Updates → Upgrade now.
  `install.sh` для обновления не запускать.
- Ubuntu: патчи безопасности ставит `unattended-upgrades`; остальное — по алерту «Server patching» (Servers → сервер →
  Security → Patching) или `apt`. Если нужна перезагрузка — после неё проверить сайт.
- После обновления Coolify или Docker: `docker info --format '{{.LoggingDriver}}'` всё ещё `journald`, `nmap` снаружи
  тот же.
- HSTS: через неделю стабильной работы HTTPS (сертификаты выпущены и видно, что продлеваются) поднять
  `max-age=86400` до `31536000` в `next.config.ts` и в `scripts/smoke.js`, без `preload` и `includeSubDomains`.

## Восстановление

### Проверка бэкапов (сразу после запуска и раз в квартал)

Поставить напоминание в календаре. Всё делается на своей машине, нужен Docker. Это настоящие данные клиентов: в
репозиторий их не класть, после проверки удалить. Команды для bash; в Git Bash перед ними `export MSYS_NO_PATHCONV=1`.
Целиком эта последовательность ещё не выполнялась, **[не проверено]**.

- [ ] Дамп — из S3, а не локальная копия панели (скачать из бакета; имя файла видно в Executions).
- [ ] База:

  ```bash
  docker network create restore
  docker run -d --name restore-db --network restore \
    -e POSTGRES_PASSWORD=restore -e POSTGRES_DB=chehole postgres:17-alpine
  # Базе нужно несколько секунд. -h: временный сервер инициализации по TCP не отвечает
  until docker exec restore-db pg_isready -h 127.0.0.1 -U postgres; do sleep 1; done
  docker cp <дамп> restore-db:/tmp/dump
  docker exec restore-db pg_restore -U postgres -d chehole --no-owner --no-acl --exit-on-error /tmp/dump
  ```

  (Дамп «All databases» — это gzip с SQL, для него `psql`, а не `pg_restore`.)

- [ ] Загрузки во временную папку. Переменные `RESTIC_REPOSITORY`, `RESTIC_PASSWORD`, `AWS_*` задать в своей сессии;
      путь тома — тот же `MEDIA_DIR`, что на сервере.

  ```bash
  docker run --rm -e RESTIC_REPOSITORY -e RESTIC_PASSWORD -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY \
    -e AWS_DEFAULT_REGION -v "$HOME/restore-media:/restore" restic/restic:0.18.1 \
    restore "latest:<MEDIA_DIR>" --host chehole --tag media --target /restore
  ```

- [ ] Сайт на этих данных — production-образом, который работает на сервере:

  ```bash
  docker run --rm --name restore-app --network restore -p 127.0.0.1:3000:3000 \
    -e DATABASE_URL=postgres://postgres:restore@restore-db:5432/chehole \
    -e PAYLOAD_SECRET=restore-check-only -e SITE_URL=http://localhost:3000 \
    -v "$HOME/restore-media:/app/media" ghcr.io/netrodgen/ratteart:sha-<коммит>
  ```

- [ ] `http://localhost:3000/admin` (вход с production-паролем): открыть несколько заказов — превью и референсы
      видны; страницы сайта показывают картинки; дата последнего заказа свежая.
- [ ] Убрать за собой: остановить `restore-app`, `docker rm -f -v restore-db`, `docker network rm restore`, удалить
      `~/restore-media` и дамп.

### Настоящее восстановление

Сначала снапшот (если сервер жив) и остановить приложение, чтобы оно не писало в базу. После восстановления
снова удалить заказы, удалённые после даты копии: это обещает п. 8.7 политики.

Если восстанавливаются и база, и загрузки, приложение запускать только после обоих: миграции при старте могут читать
сами файлы, пропускают отсутствующие и второй раз не выполняются.

- **База:** ресурс PostgreSQL → Backups → Import backup → Storage → путь файла в бакете → Check file → при непустой
  базе включить «Replace objects that already exist» → выполнить.
- **Загрузки:**

  ```bash
  set -a; . /etc/chehole/backup.env; set +a
  restic snapshots
  restic restore "latest:$MEDIA_DIR" --host chehole --tag media --target /root/restore-media
  cp -a /root/restore-media/. "$MEDIA_DIR"/
  chown -R 1000:1000 "$MEDIA_DIR"
  rm -rf /root/restore-media
  ```

- Запустить приложение.
- **Сервер потерян целиком:** шаги 1–8, но до первого деплоя приложения восстановить базу (пустую базу приложение
  само заполнило бы схемой и новым админом) и загрузки. Тома до деплоя ещё нет: создать его командой
  `docker volume create <имя>` с полным именем из Persistent Storage приложения **[не проверено]**. `PAYLOAD_SECRET` и
  настройки restic — из менеджера паролей; `MEDIA_DIR` у нового тома другой, а в репозитории копии лежат под старым
  путём (`restic snapshots` его покажет).

## Чек-лист после первого деплоя

- [ ] Первый админ вошёл в `/admin`; в Coolify удалены `INITIAL_ADMIN_EMAIL` и `INITIAL_ADMIN_PASSWORD`, Redeploy,
      пароль сменён в админке. Заведён пользователь для Сони.
- [ ] Страницы открываются на пустой базе: `/`, `/prices`, `/faq`, `/portfolio`, `/shop`, `/order`, `/constructor`,
      `/privacy`, `/consent`, `/cookies`.
- [ ] Четыре варианта адреса — один `301` на канонический (шаг 9).
- [ ] `curl -sSI https://ratteart.ru` показывает `strict-transport-security: max-age=86400`.
- [ ] Порты снаружи — только `22`, `80`, `443` (шаг 12).
- [ ] Заказ с крупными картинками (макет и 3 референса, всего около 10–12 МБ) проходит.
- [ ] Лимит заявок различает IP: шестой заказ за 10 минут с одного адреса отклонён, а с телефона по мобильной сети
      заказ в это же время проходит. Тестовые заказы удалить.
- [ ] Медиа переживает редеплой: загрузить картинку → Redeploy → картинка на месте.
- [ ] **Упавшая база не должна уводить приложение в перезапуски.** Остановить ресурс PostgreSQL на 5 минут и
      убедиться:
  - контейнер приложения помечен unhealthy, но его счётчик перезапусков не растёт:
    `docker inspect -f '{{.State.Health.Status}} {{.RestartCount}}' <контейнер>` — Docker перезапускает только
    завершившийся процесс, не «нездоровый»;
  - Coolify сам его не пересоздаёт и не останавливает;
  - **весь сайт, включая страницы без базы, отвечает `404`/«No available server»**: Traefik убирает нездоровый
    контейнер из маршрутов. Это известная цена healthcheck; алерты от UptimeRobot и Healthchecks пришли;
  - после старта базы сайт возвращается сам.

  Отдельно: если приложение **стартует** без базы, оно падает и перезапускается, а после 10 раз Coolify его
  останавливает — тогда запустить вручную (Deploy) после базы.
- [ ] Перезагрузить сервер (`reboot`) и убедиться, что сайт поднялся сам: приложение может стартовать раньше базы.
- [ ] Алерты доходят: Send test в Coolify; отметки «pulse» и «backup-media» в Healthchecks зелёные; монитор
      UptimeRobot зелёный.
- [ ] Бэкап базы в S3 и копия restic есть; пройдена «Проверка бэкапов».
- [ ] Журналы: проверка из шага 2.
- [ ] До открытия приёма заказов заполнен глобал «Оператор».
