import json
from datetime import time
from enum import StrEnum
from hashlib import sha256

from psycopg import Connection, IsolationLevel, connect, sql

from .publication import PublicationSnapshot


class PublicationResult(StrEnum):
    ACCEPTED = "accepted"
    DUPLICATE = "duplicate"
    PUBLICATION_ID_REUSED = "publication_id_reused"
    STALE_PUBLICATION = "stale_publication"
    PUBLICATION_NUMBER_REUSED = "publication_number_reused"


def apply_publication(
    database_url: str, snapshot: PublicationSnapshot, payload: dict[str, object]
) -> PublicationResult:
    publication = snapshot.publication
    canonical_json = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    content_hash = sha256(canonical_json.encode("utf-8")).hexdigest()

    with connect(database_url) as connection:
        connection.isolation_level = IsolationLevel.READ_COMMITTED
        connection.execute("LOCK TABLE publications IN SHARE ROW EXCLUSIVE MODE")

        previous = connection.execute(
            "SELECT number, content_hash FROM publications WHERE id = %s",
            (publication.id,),
        ).fetchone()
        if previous is not None:
            if previous == (publication.number, content_hash):
                return PublicationResult.DUPLICATE
            return PublicationResult.PUBLICATION_ID_REUSED

        current = connection.execute("SELECT number FROM publications ORDER BY number DESC LIMIT 1").fetchone()
        if current is not None:
            current_number = current[0]
            if publication.number < current_number:
                return PublicationResult.STALE_PUBLICATION
            if publication.number == current_number:
                return PublicationResult.PUBLICATION_NUMBER_REUSED

        store_publication(connection, snapshot, content_hash)

    return PublicationResult.ACCEPTED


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
