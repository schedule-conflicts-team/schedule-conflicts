# Общий стенд на сервере

Корневой `docker-compose.yml` поднимает весь серверный контур: 1С, PostgreSQL, FastAPI, сайт и граничный прокси Caddy с HTTPS. Прокси публикует два домена: публичный сайт и веб-клиент 1С для сотрудников. Проверенный стенд: сайт `schedule-conflicts.duckdns.org`, веб-клиент 1С `schedule-1c.duckdns.org` (VPS, Ubuntu 24.04). Схема запуска: `docker compose up -d` из корня репозитория.

## Предварительные условия

- Linux x86-64 с Docker, Compose и доступом в интернет (Let's Encrypt, Docker Hub).
- Образ 1С `schedule-1c-local:<версия>` собран по рецепту [`1c/docker/`](../1c/docker/README.md); лицензия активирована, конфигурация загружена.
- Тома 1С `schedule-1c-local_data`, `schedule-1c-local_licenses`, `schedule-1c-local_profile` существуют. Корневой Compose подключает их как external: если томов нет, он не создаст их и завершится ошибкой — это защита от пустой базы без лицензии.
- Два домена (например, поддомены DuckDNS) A-записями указывают на сервер: публичный сайт и веб-клиент 1С; в UFW открыты `22/tcp`, `80/tcp`, `443/tcp`.

## Развёртывание

```bash
git clone https://github.com/schedule-conflicts-team/schedule-conflicts.git
cd schedule-conflicts
cp .env.example .env
```

Заполните `.env`: домены сайта и 1С, пароль PostgreSQL и служебный токен. Значения не передавайте в Git и в чат; файл уже исключён из Git. Сгенерировать случайные значения: `openssl rand -hex 24`.

Настройки доставки для 1С положите в `secrets/1c-publications/publications.json` (каталог исключён из Git). Файл читает сервер 1С из `/tmp/schedule-conflicts-private/`, куда он примонтирован только на чтение. Владелец файла — uid `10001` (пользователь `onec` контейнера), права `0600`:

```json
{
  "host": "schedule-conflicts.duckdns.org",
  "port": 443,
  "token": "значение SERVICE_TOKEN из .env"
}
```

Если 1С уже запущена отдельным проектом `1c/docker/`, остановите её **без удаления томов**:

```bash
sudo docker compose -f /opt/schedule-1c-pilot/compose.yaml down
```

Запуск стенда:

```bash
sudo docker compose up -d --build
sudo docker compose ps
```

При первом запуске PostgreSQL применяет `backend/migrations/0001_init.sql` к пустой базе, а Caddy получает сертификат Let's Encrypt для домена из `.env`. Миграции к уже существующей базе применяйте вручную по [`backend/README.md`](../backend/README.md).

## Проверка

```bash
curl https://<домен>/health                          # {"status":"ok"}
curl 'https://<домен>/api/schedule?date_from=2026-12-14&date_to=2026-12-20'
```

Приём публикаций (тестовый снимок по контракту `api/backend.yaml`):

```bash
curl -X POST https://<домен>/api/internal/publications \
  -H "Authorization: Bearer <SERVICE_TOKEN>" \
  -H 'Content-Type: application/json' \
  --data @snapshot.json
```

Ожидаемый ответ — `{"result":"accepted",...}`; повтор того же снимка — `{"result":"duplicate",...}`. Сайт открывается по `https://<домен>/` и показывает принятую публикацию. Веб-клиент 1С — рабочее место учебного отдела и администратора расписания — открывается по `https://<домен 1С>/` с редиректом на `/schedule/ru/`. Страница входа публичная: учётные записи должны иметь стойкие пароли. Запасной вход в 1С — SSH-туннель:

```bash
ssh -N -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:18314:127.0.0.1:8314 user@vps
# браузер: http://127.0.0.1:18314/schedule/ru/
```

## Обновление и остановка

```bash
git pull --ff-only
sudo docker compose up -d --build
```

Так обновляются сайт и бэкенд. Конфигурация 1С этим способом **не обновляется** — она хранится внутри базы; процедура ниже, в разделе «Обновление конфигурации 1С».

`docker compose down` останавливает стенд и сохраняет все тома. **`down -v` удаляет базу 1С, лицензию и PostgreSQL — не использовать.** Если остановка `ibsrv` занимает все 30 секунд и Docker завершает процесс с кодом `137`, это известное ограничение проверенного запуска 1С; данные сохраняются.

## Обновление конфигурации 1С

Образ 1С содержит только платформу; конфигурация живёт в базе внутри тома `data`. Поэтому изменения конфигурации из `main` загружаются в базу отдельно от обновления контейнеров.

1. Выгрузите конфигурацию из EDT в `.cf` либо экспортируйте проект в каталог XML. `.cf` — артефакт сборки: в Git он не добавляется (правило в [`1c/docker/README.md`](../1c/docker/README.md)), на сервер передаётся отдельно, например `scp`.
2. На сервере обновите репозиторий и остановите 1С — файловая база не допускает двух процессов:

   ```bash
   git pull --ff-only
   sudo docker compose stop onec
   ```

3. Для базы с данными предварительно подготовьте резервную копию. Загрузите конфигурацию с сохранением данных, подставив абсолютный путь к `.cf`:

   ```bash
   sudo docker compose run --rm --no-deps -T --entrypoint sh \
     --volume "/абсолютный/путь/schedule.cf:/input/schedule.cf:ro" onec -ec '
       ibcmd infobase config load --db-path=/data/infobase --data=/data/server /input/schedule.cf
       ibcmd infobase config apply --force --db-path=/data/infobase --data=/data/server
     '
   sudo docker compose up -d
   ```

   Для XML-выгрузки примонтируйте каталог вместо файла и используйте `ibcmd infobase config import` с путём к каталогу вместо `config load`.
4. Проверьте вход в веб-клиент и открытие разделов «Расписания» и «Справочники».

На стенд переносится только конфигурация: `.dt` рабочей базы с её тестовыми данными не использовать, данные стенда — контрольные наборы. Если остановка `ibsrv` занимает все 30 секунд и Docker завершает процесс с кодом `137`, это известное ограничение проверенного запуска; данные сохраняются.

## Диагностика

```bash
sudo docker compose logs backend proxy db   # логи компонентов
sudo docker compose logs onec               # лог 1С
sudo docker exec schedule-conflicts-backend-1 python -c 'import urllib.request; print(urllib.request.urlopen("http://localhost:8000/health").read())'
```

Если доставка из 1С сообщает `publication_settings_error`, проверьте наличие и права `secrets/1c-publications/publications.json` и совпадение `token` с `SERVICE_TOKEN`. Если `no_response` — проверьте, что домен резолвится из контейнера 1С и порт 443 открыт:

```bash
sudo docker exec schedule-conflicts-onec-1 getent hosts <домен>
```
