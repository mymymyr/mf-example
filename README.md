# Module Federation 2.0 + rsbuild minimal example

Данный пример демонстрирует динамическую перезагрузку удалённого модуля через Module Federation 2.0 (manifest) с использованием опции `force: true`.

## Структура
- `apps/remote`: удалённое приложение, экспонирует `./Widget` и публикует `mf-manifest.json`.
- `apps/host`: хост-приложение, загружает `remote/Widget` по manifest и умеет принудительно перезагружать модуль.

## Скрипты
- `npm run dev:remote` — старт удалённого на `http://localhost:3001`.
- `npm run dev:host` — старт хоста на `http://localhost:3000`.

## Как воспроизвести «выкатили новый manifest и js»
1. Запустите в первом терминале: `npm run dev:remote`.
2. Запустите во втором терминале: `npm run dev:host`.
3. Откройте `http://localhost:3000` и нажмите «Load Widget» — виджет загрузится из удалённого.
4. Измените удалённый код (например, файл `apps/remote/src/Widget.js`) и сохраните — удалённый пересоберётся и сгенерирует новый `mf-manifest.json` и чанки.
5. Вернитесь в хост и нажмите «Force Reload Remote» — хост выполнит повторную загрузку remote с флагом `force: true`, проигнорирует кэш, заново скачает manifest и js и смонтирует новую версию виджета.

На карточке виджета отображаются время сборки (`__BUILD_TIME__`) и время фактической загрузки — это позволяет визуально увидеть, что загрузилась новая версия.

## Ключевые места
- Host runtime API: `apps/host/src/main.js` — используется `@module-federation/runtime` и `loadRemote('remote/Widget', { force: true })`.
- Manifest: конфиг удалённого `apps/remote/rsbuild.config.ts` содержит `manifest: { fileName: 'mf-manifest.json' }`.
- Подключение remote по manifest: хост `apps/host/rsbuild.config.ts` указывает `remote@http://localhost:3001/mf-manifest.json`.

## Установка зависимостей
В проекте используются `@rsbuild/core`, `@module-federation/enhanced` и `@module-federation/runtime`. Установите их пакетным менеджером (npm/pnpm/yarn) в корне и в воркспейсах, затем запустите скрипты `dev:*`.

