# Модель данных PostgreSQL

> Словарь данных хранилища опубликованного расписания: таблицы, колонки, ограничения и ключи по миграции `0001_init.sql`.
> Связано: [Архитектура системы](system.md); [Контракт обмена](../../api/backend.yaml); [Модель хранения данных 1С](1c-data-model.md)

## Назначение и границы

PostgreSQL хранит принятые от 1С публикации расписания: занятия, связанные справочные данные, ID и номер публикации, время формирования и период. Доступ к базе имеет только бэкенд; браузер и 1С работают через API. Рабочие данные 1С здесь не хранятся: опубликованная копия - подмножество рабочих данных, её состав описан в [архитектуре системы](system.md).

Схема задана миграцией `backend/migrations/0001_init.sql` и применяется на пустую базу по порядку имён файлов. Семантика полей снимка и правила приёма зафиксированы в [контракте обмена](../../api/backend.yaml); этот документ описывает физическую схему, а не контракт.

## Общие принципы

- Каждая принятая публикация хранится целостным набором строк: запись публикации, справочные записи, занятия и связи занятий с группами. Набор пишется одной транзакцией.
- Все таблицы, кроме `publications`, содержат `publication_id`: строки принадлежат конкретной публикации, справочные записи и занятия разных публикаций не пересекаются.
- Идентификаторы (`uuid`) создаются в 1С и передаются в снимке; бэкенд их не генерирует.
- Схема не ограничивает число хранимых публикаций: прежние версии остаются в базе, API просмотра отдаёт последнюю по наибольшему номеру.

## Таблицы

### publications

Запись публикации.

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| id | uuid | PRIMARY KEY | Постоянный ID публикации из 1С |
| number | integer | NOT NULL, UNIQUE, number >= 1 | Возрастающий номер публикации |
| generated_at | timestamptz | NOT NULL | Время формирования снимка |
| date_from | date | NOT NULL | Начало периода включительно |
| date_to | date | NOT NULL | Конец периода включительно; date_from <= date_to |
| content_hash | text | NOT NULL | SHA-256 канонического JSON принятого снимка; вычисляет бэкенд, используется для распознавания повтора той же публикации |

### subjects, teachers, auditoriums, study_groups

Справочные записи, используемые занятиями публикации: дисциплины, преподаватели, аудитории, группы. Структура таблиц одинакова.

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| publication_id | uuid | NOT NULL, REFERENCES publications (id), часть PRIMARY KEY | Публикация, которой принадлежит запись |
| id | uuid | NOT NULL, часть PRIMARY KEY | ID справочной записи из 1С |
| name | text | NOT NULL | Название |

PRIMARY KEY (publication_id, id).

### lessons

Занятия публикации.

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| publication_id | uuid | NOT NULL, часть PRIMARY KEY | Публикация, которой принадлежит занятие |
| id | uuid | NOT NULL, часть PRIMARY KEY | ID занятия из 1С |
| date | date | NOT NULL | Дата занятия |
| time_start | time | NOT NULL | Время начала |
| time_end | time | NOT NULL | Время окончания; time_start < time_end |
| subject_id | uuid | NOT NULL, FOREIGN KEY (publication_id, subject_id) REFERENCES subjects | Дисциплина |
| teacher_id | uuid | NOT NULL, FOREIGN KEY (publication_id, teacher_id) REFERENCES teachers | Преподаватель |
| audience_id | uuid | NOT NULL, FOREIGN KEY (publication_id, audience_id) REFERENCES auditoriums | Аудитория |

PRIMARY KEY (publication_id, id). Справочник аудиторий называется `auditoriums`, колонка занятия - `audience_id`; имя соответствует полю контракта.

### lesson_groups

Связи занятий с группами: занятие может объединять несколько групп в поток.

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| publication_id | uuid | NOT NULL, часть PRIMARY KEY | Публикация |
| lesson_id | uuid | NOT NULL, часть PRIMARY KEY, FOREIGN KEY (publication_id, lesson_id) REFERENCES lessons | Занятие |
| group_id | uuid | NOT NULL, часть PRIMARY KEY, FOREIGN KEY (publication_id, group_id) REFERENCES study_groups | Группа |

PRIMARY KEY (publication_id, lesson_id, group_id).

## Ключи и индексы

- Первичные ключи всех таблиц, кроме `publications`, составные и начинаются с `publication_id`: выборки по публикации используют префикс ключа.
- `publications.number` ограничен UNIQUE; индекс создаётся автоматически и используется при проверке версии и выборе последней публикации.
- Внешние ключи составные и включают `publication_id`: занятие может ссылаться только на справочные записи своей публикации.
- Дополнительных индексов миграция не создаёт.
