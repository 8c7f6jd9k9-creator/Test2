# Развертывание

## Docker

1. Скопируйте `.env.example` в `.env`.
2. Замените все секреты.
3. Запустите `docker compose up --build`.

## VPS

Используйте Node.js 22, PostgreSQL, reverse proxy с TLS и secrets manager. Перед стартом выполните `npm run db:deploy`.

## Railway / Render

Подключите PostgreSQL, добавьте переменные окружения и используйте:

```text
Build: npm ci && npm run build
Start: npm run db:deploy && npm run start
```

## Vercel

Используйте внешнюю PostgreSQL-базу. Для нескольких инстансов замените in-memory rate limiting на Redis. GitHub Pages не подходит.
