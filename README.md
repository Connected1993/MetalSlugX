# Metal Slug X Online

Проект переведен на online-мультиплеер с авторитетным Node.js WebSocket-сервером.
Клиент на Phaser только собирает ввод игрока, показывает снапшоты сервера и рисует интерфейс.

## Что есть сейчас

- Только online-режим.
- Матч рассчитан на двух игроков.
- Сервер управляет движением, врагами, оружием, снарядами, уроном и завершением уровня.
- Клиент не создает игровые сущности сам, а отображает состояние сервера.
- Новый игрок, враг, оружие, спрайт или уровень добавляется через definitions и manifests.

## Структура проекта

```text
src/
  client/        # ввод, WebSocket-клиент, интерполяция, Phaser-рендер, HUD
  config/        # runtime-настройки, сеть, управление, HUD, рендер
  data/          # gameplay definitions, visual manifest, уровни
  scenes/        # BootScene, LobbyScene, MainScene
  server/        # GameServer, RoomManager, GameRoom
  shared/
    domain/      # контракты, константы, registry, factory
    protocol/    # типы сообщений и валидация протокола
    simulation/  # чистая серверная симуляция без Phaser
tests/           # unit, integration, e2e тесты
scripts/         # проверки проекта
```

## Установка

Нужен Node.js и npm.

```powershell
npm install
```

## Локальный запуск для разработки

Открой первый терминал и запусти WebSocket-сервер:

```powershell
npm run server
```

По умолчанию сервер слушает:

```text
ws://127.0.0.1:8100
```

Открой второй терминал и запусти Vite:

```powershell
npm run dev
```

Открой адрес, который покажет Vite, например:

```text
http://127.0.0.1:5173/
```

## Как запустить кооператив

1. Запусти `npm run server`.
2. Запусти `npm run dev`.
3. Открой игру в первом браузере или вкладке.
4. Нажми создание комнаты.
5. Скопируй код комнаты.
6. Открой игру во втором браузере, вкладке или на другом компьютере.
7. Введи код комнаты и подключись.
8. Матч стартует автоматически, когда в комнате будет два игрока.

Каждый браузер управляет только своим игроком.

## Как запустить одному

Отдельного offline solo-режима сейчас нет.
После рефакторинга игра запускается через online-комнату.

Для теста одному человеку:

1. Запусти сервер и Vite.
2. Открой две вкладки или два разных браузера.
3. В первой вкладке создай комнату.
4. Во второй вкладке подключись по коду комнаты.
5. Играй за первого игрока в одной вкладке и за второго игрока в другой.

Если нужен настоящий solo-режим, его нужно добавить отдельной доработкой:

- разрешить старт комнаты с одним игроком;
- не создавать второго активного игрока на уровне;
- адаптировать завершение уровня под одного игрока;
- проверить AI, камеру и HUD для одного участника.

## Управление

| Клавиша | Действие |
| --- | --- |
| `A` / `D` | Движение влево и вправо |
| `W` | Прыжок |
| `S` | Присесть |
| `Shift` | Бег |
| `Space` | Стрельба |
| `R` | Перезарядка |

## Настройка на сервере

### 1. Подготовь проект

На сервере должны быть установлены Node.js и npm.

```bash
git clone <repo-url>
cd <project-folder>
npm install
```

Если проект переносится архивом, просто распакуй его и выполни `npm install` в папке проекта.

### 2. Выбери адрес WebSocket

Клиент должен знать публичный WebSocket-адрес сервера.

Для обычного HTTP:

```text
ws://your-domain.com:8100
```

Для HTTPS нужен защищенный WebSocket:

```text
wss://your-domain.com/ws
```

Важно: если сайт открыт через `https://`, браузер обычно блокирует подключение к `ws://`.
В таком случае нужен `wss://` через reverse proxy.

### 3. Собери клиент под адрес сервера

Перед сборкой укажи `VITE_WS_URL`.

PowerShell:

```powershell
$env:VITE_WS_URL='wss://your-domain.com/ws'
npm run build
```

Bash:

```bash
VITE_WS_URL='wss://your-domain.com/ws' npm run build
```

Готовая статика появится в папке:

```text
dist/
```

### 4. Запусти WebSocket-сервер

По умолчанию используется порт `8100`.

PowerShell:

```powershell
npm run server
```

Bash:

```bash
npm run server
```

Чтобы указать другой порт:

PowerShell:

```powershell
$env:PORT='8100'
npm run server
```

Bash:

```bash
PORT=8100 npm run server
```

### 5. Раздай статические файлы

Папку `dist/` можно отдавать через nginx, Apache, Caddy или любой static hosting.

Пример минимальной схемы:

```text
браузер -> HTTPS сайт -> dist/
браузер -> WSS /ws -> Node.js WebSocket server
```

## Пример nginx для HTTPS и WSS

Пример показывает идею настройки. Пути, домен и сертификаты нужно заменить на свои.

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    root /var/www/metal-slug-x/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /ws {
        proxy_pass http://127.0.0.1:8100;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

При такой схеме клиент нужно собирать так:

```bash
VITE_WS_URL='wss://your-domain.com/ws' npm run build
```

## Что менять для контента

Gameplay-данные находятся здесь:

```text
src/data/gameDefinitions.js
```

Там добавляются:

- игроки;
- враги;
- оружие;
- снаряды;
- AI-профили.

Визуальные профили и ассеты находятся здесь:

```text
src/data/visualManifest.js
```

Там меняются:

- текстуры;
- spritesheet-настройки;
- анимации;
- соответствие игровых состояний анимациям.

Уровни находятся здесь:

```text
src/data/levels/
```

После добавления нового уровня зарегистрируй его в:

```text
src/shared/domain/createGameRegistry.js
```

## Где менять количество игроков

Основная настройка находится в:

```text
src/config/runtimeConfig.js
```

```js
MAX_PLAYERS_PER_ROOM: 2
```

Сейчас проект рассчитан на значение `2`.
Простая замена на `1` не является полноценным solo-режимом, потому что уровень и логика прогресса тоже рассчитаны на двух online-игроков.

## Проверки перед отправкой изменений

Запусти:

```powershell
npm run lint
npm run check:docs
npm run test
npm run test:integration
npm run build
```

Полная проверка без e2e:

```powershell
npm run check
```

E2E-проверка:

```powershell
npm run test:e2e
```

## Что делать дальше

Рекомендуемый порядок доработок:

1. Довести настоящий solo-режим, если он нужен.
2. Добавить экран выбора персонажа перед подключением к комнате.
3. Добавить reconnect после краткого разрыва соединения.
4. Добавить список публичных комнат или matchmaking.
5. Добавить новые уровни через `src/data/levels/`.
6. Вынести баланс оружия, врагов и уровней в отдельные JSON-файлы, если нужен удобный редактор.
7. Настроить production-запуск через PM2, systemd или Docker.
8. Подключить CI с командами `lint`, `check:docs`, `test`, `test:integration`, `build`.

## Важные ограничения

- Local co-op на одной клавиатуре удален.
- Сервер закрывает комнату при отключении игрока.
- Client prediction и rollback пока не реализованы.
- Phaser нельзя импортировать в `src/shared/simulation` и `src/server`.
- Настраиваемые числа нужно хранить в config или definitions, а не писать прямо в игровой логике.
