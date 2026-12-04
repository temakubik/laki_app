# Лапка — Веб-приложение

Клиентская часть проекта **«Лапка»** на React, TypeScript и Vite. Подробное описание возможностей и общую архитектуру смотрите в [корневом README.md](../README.md) и спецификации данных [shared/schema.md](../shared/schema.md).

## Команды разработки

```bash
# Установка зависимостей
npm install

# Запуск локального dev-сервера
npm run dev

# Запуск тестов (Vitest)
npm test

# Проверка типов и сборка в dist/
npm run build

# Проверка линтером (Oxlint)
npm run lint

# Сборка автономного однофайлового HTML (dist-standalone/lapka.html)
npm run build && python3 scripts/build_standalone.py
```
