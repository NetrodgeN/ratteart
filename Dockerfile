# Production-образ: docker build --build-arg GIT_SHA=$(git rev-parse HEAD) -t chehole .
# Проверяет его scripts/smoke.js. Картинки в public/ лежат в Git LFS: перед сборкой нужен git lfs pull.
# Секреты и настройки в образ не входят: DATABASE_URL, PAYLOAD_SECRET, SITE_URL задаются при запуске.
# Версия Node — из .node-version (расхождение ловит smoke-тест)
ARG NODE_VERSION=24.22.1

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
RUN corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1
# Зависимости отдельным слоем: правка кода не переустанавливает их
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Номер счётчика Метрики (публичный) зашивается в клиентский код при сборке. Без --build-arg
# в образе нет ни счётчика, ни баннера согласия на аналитику
ARG NEXT_PUBLIC_YM_ID
# База сборке не нужна: страницы читают её на каждый запрос
RUN pnpm build

FROM node:${NODE_VERSION}-alpine
# Связывает образ с репозиторием: без метки GHCR отклоняет публикацию токеном CI (denied)
LABEL org.opencontainers.image.source=https://github.com/NetrodgeN/ratteart
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Процесс пишет только в кэш Next и в загрузки; новый том получает владельца каталога из образа
RUN mkdir -p media .next/cache && chown node:node media .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s \
  CMD wget -qO /dev/null "http://127.0.0.1:$PORT/api/health" || exit 1
# Последним: новый коммит не сбрасывает кэш слоёв выше
ARG GIT_SHA
ENV GIT_SHA=$GIT_SHA
CMD ["node", "server.js"]
