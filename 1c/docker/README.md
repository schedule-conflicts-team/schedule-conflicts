# Веб-клиент 1С в Docker

Контейнер запускает автономный сервер `ibsrv` с файловой базой. Базовый Compose публикует веб-клиент только на `127.0.0.1:8314`. Инструкция рассчитана на Linux x86-64 с Docker, Buildx, Compose и `unzip`.

## Сборка и запуск

Скачайте официальный ZIP платформы 1С:Предприятие из ветки **8.3.27** для Linux x86-64. На VPS проверена сборка **8.3.27.2342**. Для другой сборки укажите полный номер в `ONEC_VERSION`: он должен совпадать с номером внутри имени установщика `setup-full-<версия>-x86_64.run`. Из каталога `1c/docker/` соберите образ, подставив путь к архиву:

```bash
export ONEC_VERSION=8.3.27.2342
archive=/абсолютный/путь/server64_8_3_27_2342.zip
(
  set -eu
  installer=$(mktemp -d)
  trap 'rm -rf -- "$installer"' EXIT
  run="setup-full-${ONEC_VERSION}-x86_64.run"
  unzip -p "$archive" "$run" > "$installer/$run"
  if [ "$ONEC_VERSION" = 8.3.27.2342 ]; then
    printf '%s  %s\n' \
      d1daf669a8171c4c112dd53826755e9fd1ecdc02546a5177dbdf86ec2cf42f4e \
      "$installer/$run" | sha256sum -c
  fi
  chmod 0700 "$installer/$run"
  docker buildx build --platform linux/amd64 --build-context "installer=$installer" \
    --build-arg "ONEC_VERSION=$ONEC_VERSION" \
    --tag "schedule-1c-local:$ONEC_VERSION" --load .
)
docker compose up -d
docker compose logs onec
```

При следующих вызовах Compose с другой сборкой задавайте тот же `ONEC_VERSION`. Если переменная не задана, Compose выбирает `8.3.27.2342`.

При первом запуске `start-1c` создаёт пустую базу. В томе `data` остаётся база, в `licenses` и `profile` — лицензия и профиль пользователя `onec`. `docker compose down` сохраняет эти тома; `docker compose down -v` удаляет их.

## Первая активация на сервере

Запустите дополнительную конфигурацию Compose и Конфигуратор:

```bash
docker compose -f compose.yaml -f compose.activation.yaml up -d
docker compose -f compose.yaml -f compose.activation.yaml exec onec activation-session
```

Оставьте терминал открытым. Скрипт напечатает одноразовый пароль VNC. На рабочем компьютере откройте туннель, заменив `user@vps` адресом своего сервера:

```bash
ssh -N -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:15901:127.0.0.1:15901 \
  -L 127.0.0.1:18314:127.0.0.1:8314 user@vps
```

Подключитесь VNC-клиентом к `127.0.0.1:15901` (TigerVNC: `vncviewer 127.0.0.1::15901`), введите одноразовый пароль и активируйте лицензию через штатный мастер 1С. Закройте Конфигуратор и откройте `http://127.0.0.1:18314/schedule/ru/`. После входа пересоздайте контейнер без VNC командой `docker compose up -d` и проверьте вход повторно. Ответ HTTP 200 сам по себе подтверждает только доступность страницы, а не вход в базу.

## Загрузка конфигурации расписания

Исходники находятся в [`1c/schedule-conflicts/`](../schedule-conflicts/). Выгрузите конфигурацию в `.cf` либо экспортируйте проект EDT в каталог XML. Для XML используйте команду с отдельной рабочей областью EDT и абсолютными путями:

```bash
1cedtcli -data /путь/к/рабочей-области -command export \
  --project /путь/к/репозиторию/1c/schedule-conflicts \
  --configuration-files /путь/к/xml
```

Следующий пример предназначен для **новой пустой тестовой базы**. Для существующей базы с данными сначала подготовьте резервную копию. Подставьте абсолютный путь к `.cf`, доступному на чтение пользователю контейнера:

```bash
configuration=/абсолютный/путь/schedule.cf
docker compose stop onec
docker compose run --rm --no-deps -T --entrypoint sh \
  --volume "$configuration:/input/schedule.cf:ro" onec -ec '
    ibcmd infobase config load --db-path=/data/infobase --data=/data/server /input/schedule.cf
    ibcmd infobase config apply --force --db-path=/data/infobase --data=/data/server
  ' &&
docker compose up -d
```

Для выгрузки XML примонтируйте каталог вместо файла и используйте `ibcmd infobase config import` с путём к каталогу вместо `config load`. После запуска в веб-клиенте должны появиться разделы «Расписания» и «Справочники». Для проверки импорта и расчёта конфликтов используйте [контрольные наборы](../../data/sample/README.md).

Не добавляйте в Git дистрибутив, лицензии, `.cf` и файлы базы. Если остановка `ibsrv` после веб-сеанса занимает все 30 секунд и Docker завершает процесс с кодом `137`, это известное ограничение проверенного запуска.
