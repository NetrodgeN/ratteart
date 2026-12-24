#!/usr/bin/env bash
# Бэкап загрузок сайта (том /app/media) через restic. Запускается на сервере из cron раз в сутки:
# установка, переменные и восстановление — docs/deploy.md, «Бэкап загрузок».
# Настройки и секреты берутся только из окружения. Об успехе и сбое сообщает Healthchecks.io;
# если скрипт не запустился вовсе, там сработает тревога по молчанию.
set -euo pipefail

# Копии старше 29 дней от последней удаляются; до следующего запуска это не больше 30 дней
KEEP_WITHIN=29d

done_ok=
report_failure() {
  if [ -z "$done_ok" ]; then
    echo "Бэкап загрузок НЕ выполнен" >&2
    if [ -n "${HEALTHCHECKS_URL:-}" ]; then
      curl -fsS -m 10 --retry 5 -o /dev/null "$HEALTHCHECKS_URL/fail" || true
    fi
  fi
}
trap report_failure EXIT

require() {
  local name missing=()
  for name in "$@"; do
    [ -n "${!name:-}" ] || missing+=("$name")
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "Не заданы переменные окружения: ${missing[*]}" >&2
    exit 1
  fi
}

require MEDIA_DIR RESTIC_REPOSITORY HEALTHCHECKS_URL
[ -n "${RESTIC_PASSWORD_FILE:-}" ] || require RESTIC_PASSWORD
[[ $RESTIC_REPOSITORY != s3:* ]] || require AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY

# Пустой или чужой каталог дал бы «успешный» пустой бэкап, а срок хранения потом удалил бы настоящие копии
if [ ! -d "$MEDIA_DIR" ] || [ -z "$(find "$MEDIA_DIR" -type f -print -quit)" ]; then
  echo "В MEDIA_DIR нет файлов: $MEDIA_DIR" >&2
  exit 1
fi

# Снимает только брошенные блокировки (после перезагрузки или убитого процесса)
restic unlock
restic backup --host chehole --tag media "$MEDIA_DIR"
# Группировка без пути: при смене тома старые копии тоже уйдут по сроку.
# --max-unused 0: удалённые файлы не остаются в репозитории внутри наполовину пустых пакетов
restic forget --host chehole --tag media --group-by host,tags \
  --keep-within "$KEEP_WITHIN" --prune --max-unused 0

# Раз в месяц — проверка репозитория с чтением части данных; RESTIC_CHECK=1 запускает её вручную
if [ "$(date +%d)" = 01 ] || [ "${RESTIC_CHECK:-}" = 1 ]; then
  restic check --read-data-subset=10%
fi

curl -fsS -m 10 --retry 5 -o /dev/null "$HEALTHCHECKS_URL"
done_ok=1
echo "Бэкап загрузок выполнен"
