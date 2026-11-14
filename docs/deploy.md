# Развёртывание на VPS

Схема: Ubuntu 24.04 → Caddy (HTTPS, прокси) → Next.js + Payload (systemd, порт 8443 на localhost) → PostgreSQL 17 (Docker, только localhost).

Минимум: 2 vCPU, 2 ГБ ОЗУ + swap 2 ГБ, 20 ГБ диска.

## Блокеры: что сломает продакшен (исправить до первого выката)

- [ ] **Нет миграций БД.** В репозитории нет папки миграций, а Payload создаёт таблицы автоматически (`push`) только в dev. В production база останется пустой, сайт и админка упадут. Что сделать: локально `pnpm payload migrate:create initial`, проверить SQL, закоммитить `src/migrations`. При желании подключить их в `postgresAdapter` через `prodMigrations`, чтобы они применялись при старте. Дальше при каждом изменении схемы: `migrate:create` → коммит → `pnpm payload migrate` на сервере.
- [ ] **Rate limit берёт IP из `x-real-ip`** (`src/app/(site)/order/actions.ts:39`). Caddy этот заголовок сам не ставит, поэтому у всех посетителей будет общий ключ `unknown`: пять заказов за 10 минут от разных людей, и форма закрыта для всех. Что сделать: в Caddyfile добавить `header_up X-Real-IP {remote_host}` (см. шаг 7). Либо читать IP из `x-forwarded-for` в коде.
- [ ] **Загрузки лежат в `media/` и `media/orders/`, папка в `.gitignore`.** При деплое её нельзя затирать (`git clean`, пересоздание каталога), иначе пропадут картинки заказов и портфолио. Что сделать: включить `media/` в бэкап вместе с `pg_dump` (шаг 9).
- [ ] **Лимит тела запроса в прокси ниже лимита Server Actions.** Server Actions принимают до 8 МБ (`next.config.ts`), а у Caddy по умолчанию такого ограничения нет, но если его задать меньше (или поставить Nginx с `client_max_body_size 1m`), большие заказы обрежутся. Что сделать: `request_body { max_size 10MB }` в Caddyfile.
- [ ] **`PUBLIC_URL` (basePath) зашивается при сборке.** Если сайт будет в корне домена, переменную не задавать. При смене значения нужна пересборка, одного рестарта мало.
- [ ] **Секреты и тестовый админ.** `PAYLOAD_SECRET` на сервере своя (`openssl rand -base64 48`), не `dev-secret-change-me` из `.env.example`. Переменные `TEST_ADMIN_*` на сервере не задавать.

## 1. Сервер и безопасность

- [ ] Создать VPS (Ubuntu 24.04), добавить SSH-ключ.
- [ ] Обновить систему: `apt update && apt upgrade -y`.
- [ ] Создать пользователя: `adduser deploy && usermod -aG sudo deploy`, скопировать ему `authorized_keys`.
- [ ] В `/etc/ssh/sshd_config`: `PermitRootLogin no`, `PasswordAuthentication no`; `systemctl restart ssh`.
- [ ] Файрвол: `ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable`. Порты 5433 и 8443 наружу не открывать.
- [ ] `apt install fail2ban unattended-upgrades`.
- [ ] Swap: `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`, строка в `/etc/fstab`.
- [ ] Часовой пояс: `timedatectl set-timezone Europe/Moscow`.

## 2. Домен и DNS

- [ ] A-запись домена (и `www`) на IP сервера. Подождать распространения DNS.

## 3. Окружение

- [ ] Docker: `curl -fsSL https://get.docker.com | sh && usermod -aG docker deploy`.
- [ ] Node через fnm (версия из `.node-version`, сейчас 24.22.1; нужна `>=24.22.1`): `fnm install 24.22.1 && fnm default 24.22.1`.
- [ ] pnpm: `corepack enable` (версия в `packageManager`).
- [ ] `apt install git caddy`.

## 4. База данных

- [ ] Создать `/opt/chehole/docker-compose.prod.yml`:

```yaml
services:
  postgres:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: chehole
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: chehole
    ports:
      - "127.0.0.1:5433:5432"   # только localhost
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

- [ ] Рядом `.env` с `DB_PASSWORD=<длинный случайный пароль>` (`openssl rand -base64 24`).
- [ ] `docker compose -f docker-compose.prod.yml up -d`, проверить `docker ps`.

## 5. Приложение

- [ ] `git clone` репозитория в `/opt/chehole/app`, `git checkout master`.
- [ ] Создать `.env` (права `chmod 600`):

```
DATABASE_URL=postgres://chehole:<DB_PASSWORD>@127.0.0.1:5433/chehole
PAYLOAD_SECRET=<openssl rand -base64 48>
# PUBLIC_URL= (пусто для корня домена)
```

  Переменные `TEST_ADMIN_*` на сервере **не задавать**.
- [ ] `pnpm install --frozen-lockfile`
- [ ] Миграции: `pnpm payload migrate`
- [ ] Сборка: `pnpm build` (при нехватке ОЗУ собирать локально/в CI и заливать `.next`).
- [ ] Первичное наполнение (только один раз, на пустой базе): `pnpm seed`. Команда трогает только пустые коллекции.
- [ ] Папка для загрузок: `mkdir -p media/orders`, владелец `deploy`. Каталог `/media/` в `.gitignore`, при деплое его не затирать.

## 6. Запуск через systemd

- [ ] `/etc/systemd/system/chehole.service`:

```ini
[Unit]
Description=Che Hole (Next.js + Payload)
After=network.target docker.service

[Service]
User=deploy
WorkingDirectory=/opt/chehole/app
Environment=NODE_ENV=production
ExecStart=/home/deploy/.local/share/fnm/aliases/default/bin/node node_modules/next/dist/bin/next start -p 8443 -H 127.0.0.1
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

  Путь к `node` проверить: `fnm exec which node`.
- [ ] `systemctl daemon-reload && systemctl enable --now chehole`
- [ ] Логи: `journalctl -u chehole -f`

## 7. HTTPS и прокси (Caddy)

- [ ] `/etc/caddy/Caddyfile`:

```
example.ru, www.example.ru {
    encode zstd gzip
    request_body {
        max_size 10MB
    }
    reverse_proxy 127.0.0.1:8443 {
        header_up X-Real-IP {remote_host}
    }
}
```

  `max_size` выше лимита Server Actions (8 МБ, `next.config.ts`), иначе большие заказы обрежутся прокси.
- [ ] `systemctl reload caddy`. Сертификат Let's Encrypt выпустится сам.

## 8. Первый вход и проверка

- [ ] Открыть `https://<домен>/admin`, создать первого администратора (форма появится на пустой таблице `users`). Пароль сильный, уникальный.
- [ ] Страницы открываются: `/`, `/prices`, `/faq`, `/portfolio`, `/shop`, `/order`, `/constructor`.
- [ ] Отправить тестовый заказ с картинкой. Он появился в админке, файл лёг в `media/orders`. Тестовый заказ удалить.
- [ ] Повторить 6 заказов подряд: шестой должен упасть по rate limit (проверка, что `X-Real-IP` проходит).
- [ ] Проверить с телефона конструктор и форму заказа.

## 9. Бэкапы

- [ ] Скрипт `/opt/chehole/backup.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
D=/opt/chehole/backups; mkdir -p "$D"
docker exec chehole-postgres-1 pg_dump -U chehole chehole | gzip > "$D/db-$(date +%F).sql.gz"
tar czf "$D/media-$(date +%F).tar.gz" -C /opt/chehole/app media
find "$D" -type f -mtime +14 -delete
```

  Имя контейнера уточнить через `docker ps`.
- [ ] Cron: `0 3 * * * /opt/chehole/backup.sh`.
- [ ] Копировать бэкапы **за пределы сервера** (rsync/rclone в облако или на другой хост) и включить снапшоты диска у провайдера.
- [ ] Один раз проверить восстановление на чистой базе.

## 10. Обновление сайта (каждый релиз)

```bash
cd /opt/chehole/app
git pull                      # master
pnpm install --frozen-lockfile
pnpm payload migrate          # если менялась схема
pnpm build
sudo systemctl restart chehole
```

- [ ] Перед миграциями делать `pg_dump`.
- [ ] После рестарта посмотреть `journalctl -u chehole -n 50`.

## 11. Мониторинг

- [ ] Внешний пингер (UptimeRobot или аналог) на главную страницу.
- [ ] `df -h` раз в неделю: растут `media/` и бэкапы.
- [ ] Обновления Docker-образа Postgres: только в пределах мажорной версии 17, мажорный апдейт через dump/restore.
