from datetime import date
from uuid import UUID

from psycopg import Connection, connect, sql
from psycopg.rows import DictRow, dict_row


def read_directory(connection: Connection[DictRow], table: str, publication_id: UUID) -> dict[UUID, dict[str, str]]:
    rows = connection.execute(
        sql.SQL("SELECT id, name FROM {} WHERE publication_id = %s ORDER BY name, id").format(sql.Identifier(table)),
        (publication_id,),
    ).fetchall()
    return {row["id"]: {"id": str(row["id"]), "name": row["name"]} for row in rows}


def read_schedule(
    database_url: str,
    date_from: date,
    date_to: date,
    *,
    group_id: UUID | None = None,
    teacher_id: UUID | None = None,
    audience_id: UUID | None = None,
) -> dict[str, object]:
    with connect(database_url, row_factory=dict_row) as connection:
        connection.read_only = True
        publication = connection.execute(
            """
            SELECT id, number, generated_at, date_from, date_to
            FROM publications
            ORDER BY number DESC
            LIMIT 1
            """
        ).fetchone()
        if publication is None:
            return {
                "publication": None,
                "filters": {"groups": [], "teachers": [], "auditoriums": []},
                "lessons": [],
            }

        publication_id = publication["id"]
        groups = read_directory(connection, "study_groups", publication_id)
        teachers = read_directory(connection, "teachers", publication_id)
        auditoriums = read_directory(connection, "auditoriums", publication_id)
        subjects = read_directory(connection, "subjects", publication_id)

        lessons = connection.execute(
            """
            SELECT lesson.id, lesson.date, lesson.time_start, lesson.time_end,
                   lesson.subject_id, lesson.teacher_id, lesson.audience_id,
                   ARRAY(
                       SELECT link.group_id
                       FROM lesson_groups AS link
                       WHERE link.publication_id = lesson.publication_id AND link.lesson_id = lesson.id
                       ORDER BY link.group_id
                   ) AS group_ids
            FROM lessons AS lesson
            WHERE lesson.publication_id = %(publication_id)s
              AND lesson.date BETWEEN %(date_from)s AND %(date_to)s
              AND (%(teacher_id)s::uuid IS NULL OR lesson.teacher_id = %(teacher_id)s)
              AND (%(audience_id)s::uuid IS NULL OR lesson.audience_id = %(audience_id)s)
              AND (
                  %(group_id)s::uuid IS NULL OR EXISTS (
                      SELECT 1
                      FROM lesson_groups AS link
                      WHERE link.publication_id = lesson.publication_id
                        AND link.lesson_id = lesson.id
                        AND link.group_id = %(group_id)s
                  )
              )
            ORDER BY lesson.date, lesson.time_start, lesson.id
            """,
            {
                "publication_id": publication_id,
                "date_from": date_from,
                "date_to": date_to,
                "group_id": group_id,
                "teacher_id": teacher_id,
                "audience_id": audience_id,
            },
        ).fetchall()

    return {
        "publication": {
            "id": str(publication_id),
            "number": publication["number"],
            "generated_at": publication["generated_at"].isoformat(),
            "period": {
                "date_from": publication["date_from"].isoformat(),
                "date_to": publication["date_to"].isoformat(),
            },
        },
        "filters": {
            "groups": list(groups.values()),
            "teachers": list(teachers.values()),
            "auditoriums": list(auditoriums.values()),
        },
        "lessons": [
            {
                "id": str(lesson["id"]),
                "date": lesson["date"].isoformat(),
                "time_start": lesson["time_start"].isoformat(timespec="minutes"),
                "time_end": lesson["time_end"].isoformat(timespec="minutes"),
                "subject": subjects[lesson["subject_id"]],
                "teacher": teachers[lesson["teacher_id"]],
                "audience": auditoriums[lesson["audience_id"]],
                "groups": [groups[lesson_group_id] for lesson_group_id in lesson["group_ids"]],
            }
            for lesson in lessons
        ],
    }
