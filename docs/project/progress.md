# Журнал прогресса

> Записи о ходе проекта по вехам M1-M3 со ссылками на запросы на слияние.
> Связано: [План разработки](development-plan.md); [Пакеты работ](work-packages.md); [Реестр изменений](change-requests.md); [Приёмочные сценарии](../testing/acceptance-scenarios.md)

Вехи проекта: M1 - анализ и требования, M2 - архитектура и прототипы (практики 5-6), M3 - минимальная рабочая версия (MVP). Календарь MVP - три окна с контрольными датами 07.12 и 12.12, план привязан к вехе M3 ([план разработки](development-plan.md)).

Записи фиксируют публикацию результатов в `main`. Слияние PR не подтверждает работоспособность: фактические результаты проверок ведутся в [приёмочных сценариях](../testing/acceptance-scenarios.md).

## M1. Анализ и требования (октябрь 2026)

Анализ кейса, карточка проекта, роли, требования, акторы, Use Case и C4 Context подготовлены в октябре; Практика №1 и контрольная сданы 20.10.2026. В репозитории результаты опубликованы в начале ноября.

| Дата | Результат | PR |
|---|---|---|
| 02.11 | Дорожная карта | [#2](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/2) |
| 02.11 | Требования и MoSCoW | [#4](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/4) |
| 03.11 | Роли и матрица RACI | [#14](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/14) |
| 03.11 | Акторы системы | [#15](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/15) |
| 03.11 | Реестр рисков | [#16](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/16) |
| 07.11 | Карточка проекта | [#22](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/22) |
| 08.11 | Диаграммы Use Case | [#28](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/28) |
| 08.11 | Границы системы | [#29](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/29) |
| 08.11 | C4 Context | [#30](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/30) |
| 09.11 | Анализ аналогов и инсайты | [#26](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/26) |
| 09.11 | Видение продукта | [#27](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/27) |

## M2. Архитектура и прототипы (ноябрь 2026)

Практики 5-6: контейнеры оформлены как пакеты работ, компоненты разложены на задачи, определён критический путь, заполнена трассируемость Must. Прототип календаря 1С проверен локально и в репозиторий не передавался.

| Дата | Результат | PR |
|---|---|---|
| 07.11 | Начальный проект 1С в EDT | [#23](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/23) |
| 07.11 | Справочник «Аудитории» - первый объект конфигурации | [#25](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/25) |
| 10.11 | Правила работы с репозиторием | [#32](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/32) |
| 11.11 | Работа через 1С:EDT в CONTRIBUTING | [#34](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/34) |
| 13.11 | Архитектура 1С и ADR-0001 | [#36](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/36) |
| 14.11 | Архитектура системы | [#39](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/39) |
| 16.11 | Пакеты работ | [#42](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/42) |
| 16.11 | RACI для разработки и приёмки | [#44](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/44) |
| 16.11 | C4 Container | [#45](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/45) |
| 17.11 | C4 Component 1С | [#46](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/46) |
| 17.11 | План разработки MVP | [#50](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/50) |
| 17.11 | Требования расширенного MVP | [#52](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/52) |
| 19.11 | Реестр запросов на изменение | [#55](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/55) |
| 19.11 | Трассируемость Must и приёмочные сценарии | [#57](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/57) |
| 21.11 | Журнал поручений и протокол встречи 14.11 | [#60](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/60) |
| 23.11 | Модель хранения данных 1С | [#63](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/63) |
| 26.11 | Описание развёртывания через Docker Compose | [#76](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/76) |
| 27.11 | Стандарт ведения документации | [#82](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/82) |
| 29.11 | Актуализация акторов, модели 1С, архитектуры 1С, ADR-0001 и RACI | [#103](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/103)-[#107](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/107) |

## M3. Минимальная рабочая версия (декабрь 2026)

План перестроен под защиту 15.12.2026: три окна (01-07.12, 08-12.12, 13-14.12) и контрольные даты 07.12 и 12.12 ([#113](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/113), CR-009). Записи сгруппированы по направлениям; даты - фактические даты слияния.

### Приложение 1С

| Дата | Результат | PR |
|---|---|---|
| 01.12 | Справочники расписания | [#108](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/108) |
| 01.12 | Создание черновика расписания | [#117](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/117) |
| 10.12 | Импорт справочников из CSV | [#129](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/129) |
| 12.12 | Недельный календарь черновика | [#155](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/155) |
| 13.12 | Защита используемых записей справочников от удаления | [#156](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/156) |
| 13.12 | Серверная проверка занятия | [#157](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/157) |
| 13.12 | Поиск конфликтов | [#158](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/158) |
| 13.12 | Сохранение результатов проверки | [#159](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/159) |
| 13.12 | Вход и роли УО и администратора расписания | [#160](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/160) |
| 13.12 | Передача расписания на согласование | [#161](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/161) |
| 13.12 | Подготовка публикации из одобренного снимка | [#162](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/162) |
| 13.12 | Ручное редактирование занятий черновика | [#165](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/165) |
| 13.12 | Рассмотрение расписания администратором | [#170](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/170) |
| 13.12 | Доставка публикации и повтор отправки | [#171](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/171) |
| 14.12 | Импорт занятий | [#174](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/174) |
| 14.12 | Список конфликтов с переходом к занятиям | [#177](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/177) |
| 14.12 | Отчёт о конфликтах | [#186](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/186) |
| 15.12 | Воспроизводимый запуск 1С в Docker с веб-клиентом | [#210](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/210) |

### Бэкенд и хранилище

| Дата | Результат | PR |
|---|---|---|
| 11.12 | Контракт обмена `api/backend.yaml` | [#139](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/139) |
| 14.12 | Схема PostgreSQL и начальная миграция | [#175](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/175) |
| 14.12 | Каркас FastAPI и запуск в Docker | [#176](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/176) |
| 14.12 | Проверка снимка расписания из 1С | [#179](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/179) |
| 14.12 | Сохранение снимка одной транзакцией | [#180](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/180) |
| 14.12 | Защита от повторов и устаревших версий | [#181](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/181) |
| 14.12 | Сохранение публикаций и ответы для 1С | [#182](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/182) |
| 14.12 | Чтение расписания и фильтров из PostgreSQL | [#183](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/183) |
| 14.12 | Публичное API расписания | [#184](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/184) |

### Публичный сайт

| Дата | Результат | PR |
|---|---|---|
| 05.12 | Стек сайта HTML/CSS/JS закреплён в документах | [#119](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/119) |
| 13.12 | Адаптивная вёрстка страницы расписания | [#167](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/167) |
| 13.12 | Навигация и фильтры | [#168](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/168) |
| 13.12 | Подключение к API бэкенда | [#169](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/169) |
| 14.12 | Docker-образ с nginx | [#187](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/187) |

### Данные и документы

| Дата | Результат | PR |
|---|---|---|
| 06.12 | Актуализация Use Cases, C4 и реестра требований | [#120](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/120), [#121](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/121) |
| 10.12 | Актуализация рисков, границ, видения, дорожной карты и приёмочных сценариев | [#124](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/124)-[#128](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/128) |
| 13.12 | Матрица трассируемости Must | [#140](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/140) |
| 13.12 | Согласованность C4, связи требований с архитектурой, ERD | [#163](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/163), [#164](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/164), [#166](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/166) |
| 14.12 | Таблицы C4, сценарий импорта, аналитическая записка | [#172](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/172), [#173](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/173), [#185](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/185) |
| 14.12 | Контрольные наборы расписания | [#190](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/190) |
| 15.12 | DoR/DoD, план коммуникаций, исключение стандарта для записки | [#200](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/200)-[#202](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/202) |
| 15.12 | ADR-0002-0004, версии стека, словарь PostgreSQL, связь рисков с решениями | [#205](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/205), [#207](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/207), [#209](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/209), [#212](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/212), [#214](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/214), [#216](https://github.com/schedule-conflicts-team/schedule-conflicts/pull/216) |

## Протоколы встреч

| № | Дата | Запись |
|---|---|---|
| 1 | 14.11.2026 | [Публикация расписания полным снимком](meetings/2026-11-14-schedule-publication.md) |
| 2 | 14.12.2026 | [Проверка проекта и подготовка к защите](meetings/2026-12-14-defense-preparation.md) |
