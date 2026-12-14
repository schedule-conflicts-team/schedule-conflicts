from datetime import time

from psycopg import Connection, sql

from .publication import PublicationSnapshot


def store_publication(connection: Connection, snapshot: PublicationSnapshot, content_hash: str) -> None:
    publication = snapshot.publication
    publication_id = publication.id
    directories = snapshot.directories

    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO publications (id, number, generated_at, date_from, date_to, content_hash)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                publication_id,
                publication.number,
                publication.generated_at,
                publication.period.date_from,
                publication.period.date_to,
                content_hash,
            ),
        )

        for table, items in (
            ("subjects", directories.subjects),
            ("teachers", directories.teachers),
            ("auditoriums", directories.auditoriums),
            ("study_groups", directories.groups),
        ):
            cursor.executemany(
                sql.SQL("INSERT INTO {} (publication_id, id, name) VALUES (%s, %s, %s)").format(
                    sql.Identifier(table)
                ),
                ((publication_id, item.id, item.name) for item in items),
            )

        cursor.executemany(
            """
            INSERT INTO lessons (
                publication_id, id, date, time_start, time_end, subject_id, teacher_id, audience_id
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                (
                    publication_id,
                    lesson.id,
                    lesson.date,
                    time.fromisoformat(lesson.time_start),
                    time.fromisoformat(lesson.time_end),
                    lesson.subject_id,
                    lesson.teacher_id,
                    lesson.audience_id,
                )
                for lesson in snapshot.lessons
            ),
        )

        cursor.executemany(
            "INSERT INTO lesson_groups (publication_id, lesson_id, group_id) VALUES (%s, %s, %s)",
            (
                (publication_id, lesson.id, group_id)
                for lesson in snapshot.lessons
                for group_id in lesson.group_ids
            ),
        )
