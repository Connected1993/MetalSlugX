# Гайд: развёртывание online-режима на сервере без домена

IP сервера:

```text
78.17.198.14
```

Рекомендуемая схема без домена:

```text
Браузер -> http://78.17.198.14 -> nginx -> dist/
Браузер -> ws://78.17.198.14/ws -> nginx -> Node.js WebSocket server на 127.0.0.1:8100
```

Без домена нормальный бесплатный HTTPS через Let's Encrypt обычно не настроить.
Поэтому для IP используем `http://` и `ws://`.

## 1. Подключись к серверу

На своём компьютере:

```bash
ssh root@78.17.198.14
```

Если вход не под `root`, используй своего пользователя:

```bash
ssh user@78.17.198.14
```

Дальше команды написаны для Ubuntu/Debian.

## 2. Установи системные пакеты

```bash
sudo apt update
sudo apt install -y curl git nginx
```

Установи Node.js. Для Vite 7 нужен свежий Node.js, лучше Node.js 22:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Проверь версии:

```bash
node -v
npm -v
```

## 3. Залей проект на сервер

### Вариант через git

```bash
sudo mkdir -p /var/www/metal-slug-x
sudo chown -R $USER:$USER /var/www/metal-slug-x
git clone <repo-url> /var/www/metal-slug-x
cd /var/www/metal-slug-x
```

### Вариант без git

На своём компьютере из папки проекта:

```bash
scp -r . user@78.17.198.14:/var/www/metal-slug-x
```

Потом на сервере:

```bash
cd /var/www/metal-slug-x
```

Не копируй `node_modules`, `dist`, `.git` и временные файлы, если переносишь проект вручную.

## 4. Установи зависимости проекта

На сервере в папке проекта:

```bash
cd /var/www/metal-slug-x
npm install
```

Если на сервере уже есть `package-lock.json`, можно использовать:

```bash
npm ci
```

## 5. Собери клиент под IP сервера

Так как nginx будет проксировать WebSocket через `/ws`, клиент нужно собрать с таким адресом:

```bash
VITE_WS_URL='ws://78.17.198.14/ws' npm run build
```

После сборки должна появиться папка:

```text
/var/www/metal-slug-x/dist
```

## 6. Настрой nginx

Создай конфиг:

```bash
sudo nano /etc/nginx/sites-available/metal-slug-x
```

Вставь:

```nginx
server {
    listen 80;
    server_name 78.17.198.14;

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
        proxy_read_timeout 60s;
        proxy_send_timeout 60s;
    }
}
```

Включи сайт:

```bash
sudo ln -s /etc/nginx/sites-available/metal-slug-x /etc/nginx/sites-enabled/metal-slug-x
```

Если включён дефолтный сайт nginx, отключи его:

```bash
sudo rm -f /etc/nginx/sites-enabled/default
```

Проверь конфиг:

```bash
sudo nginx -t
```

Перезапусти nginx:

```bash
sudo systemctl reload nginx
```

## 7. Проверь firewall

Если используется `ufw`, открой HTTP:

```bash
sudo ufw allow 80/tcp
sudo ufw status
```

Порт `8100` наружу открывать не нужно, если WebSocket идёт через nginx `/ws`.
Node.js сервер будет доступен только локально через `127.0.0.1:8100`.

Если у хостинга есть отдельная панель firewall, там тоже должен быть открыт порт `80`.

## 8. Запусти WebSocket-сервер вручную для проверки

```bash
cd /var/www/metal-slug-x
PORT=8100 npm run server
```

Открой в браузере:

```text
http://78.17.198.14
```

Проверь online-режим:

1. Открой `http://78.17.198.14` в первом браузере.
2. Создай комнату.
3. Открой `http://78.17.198.14` во втором браузере или на другом компьютере.
4. Введи код комнаты.
5. Матч должен стартовать после подключения второго игрока.

Если всё работает, останови ручной сервер через `Ctrl+C` и настрой постоянный запуск.

## 9. Настрой постоянный запуск через PM2

Установи PM2:

```bash
sudo npm install -g pm2
```

Запусти сервер:

```bash
cd /var/www/metal-slug-x
PORT=8100 pm2 start src/server/server.js --name metal-slug-x-server
```

Сохрани список процессов:

```bash
pm2 save
```

Включи автозапуск после перезагрузки:

```bash
pm2 startup
```

PM2 покажет команду, которую нужно скопировать и выполнить с `sudo`.
После этого ещё раз выполни:

```bash
pm2 save
```

Полезные команды:

```bash
pm2 status
pm2 logs metal-slug-x-server
pm2 restart metal-slug-x-server
pm2 stop metal-slug-x-server
```

## 10. Как обновлять проект на сервере

Если проект установлен через git:

```bash
cd /var/www/metal-slug-x
git pull
npm install
VITE_WS_URL='ws://78.17.198.14/ws' npm run build
pm2 restart metal-slug-x-server
sudo systemctl reload nginx
```

Если переносишь файлы вручную:

1. Залей новые файлы в `/var/www/metal-slug-x`.
2. Выполни `npm install`.
3. Выполни сборку с `VITE_WS_URL`.
4. Перезапусти PM2.
5. Перезагрузи nginx.

## Быстрый тест без nginx

Этот вариант подходит только для проверки, не для нормального production-запуска.

На сервере:

```bash
cd /var/www/metal-slug-x
npm install
VITE_WS_URL='ws://78.17.198.14:8100' npm run build
PORT=8100 npm run server
```

Во втором терминале:

```bash
cd /var/www/metal-slug-x
npm run preview -- --host 0.0.0.0 --port 4173
```

Открой:

```text
http://78.17.198.14:4173
```

Для этого варианта должны быть открыты порты:

```text
4173/tcp
8100/tcp
```

## Частые проблемы

### Страница открывается, но комната не создаётся

Проверь, что WebSocket-сервер запущен:

```bash
pm2 status
pm2 logs metal-slug-x-server
```

Проверь nginx:

```bash
sudo nginx -t
sudo systemctl status nginx
```

### В браузере ошибка WebSocket

Проверь, что клиент собран именно так:

```bash
VITE_WS_URL='ws://78.17.198.14/ws' npm run build
```

Если клиент собран со старым адресом, нужно пересобрать `dist/`.

### Не открывается сайт по IP

Проверь nginx:

```bash
sudo systemctl status nginx
```

Проверь firewall:

```bash
sudo ufw status
```

Проверь, открыт ли порт `80` в панели хостинга.

### После перезагрузки сервера игра не работает

Проверь PM2:

```bash
pm2 status
```

Если процесса нет:

```bash
cd /var/www/metal-slug-x
PORT=8100 pm2 start src/server/server.js --name metal-slug-x-server
pm2 save
```

## Итоговые адреса

Игру открывать здесь:

```text
http://78.17.198.14
```

WebSocket для клиента:

```text
ws://78.17.198.14/ws
```

Внутренний порт Node.js сервера:

```text
127.0.0.1:8100
```
