import re
from datetime import date
from typing import Annotated, Self
from uuid import UUID

from pydantic import (
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    Field,
    StrictInt,
    field_validator,
    model_validator,
)
from pydantic_core import PydanticCustomError


def require_format(pattern: str, message: str) -> BeforeValidator:
    def validate(value: object) -> str:
        if not isinstance(value, str) or re.fullmatch(pattern, value) is None:
            raise ValueError(message)
        return value

    return BeforeValidator(validate)


Identifier = Annotated[
    UUID,
    require_format(
        r"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}",
        "Ожидается UUID.",
    ),
]
CalendarDate = Annotated[
    date,
    require_format(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", "Ожидается дата в формате YYYY-MM-DD."),
]
GeneratedAt = Annotated[
    AwareDatetime,
    require_format(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}"
        r"(?:\.[0-9]+)?(?:[Zz]|[+-][0-9]{2}:[0-9]{2})",
        "Ожидается дата и время RFC 3339 с часовым поясом.",
    ),
]
LessonTime = Annotated[str, Field(pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$")]


class Period(BaseModel):
    date_from: CalendarDate
    date_to: CalendarDate


class PublicationMeta(BaseModel):
    id: Identifier
    number: Annotated[StrictInt, Field(ge=1)]
    generated_at: GeneratedAt
    period: Period


class ReferenceItem(BaseModel):
    id: Identifier
    name: Annotated[str, Field(min_length=1)]


class SnapshotLesson(BaseModel):
    id: Identifier
    date: CalendarDate
    time_start: LessonTime
    time_end: LessonTime
    subject_id: Identifier
    teacher_id: Identifier
    audience_id: Identifier
    group_ids: Annotated[list[Identifier], Field(min_length=1)]

    @model_validator(mode="after")
    def check_time_and_groups(self) -> Self:
        if self.time_start >= self.time_end:
            raise ValueError("Начало занятия должно быть раньше окончания.")
        if len(set(self.group_ids)) != len(self.group_ids):
            raise ValueError("Группы одного занятия не должны повторяться.")
        return self


class SnapshotDirectories(BaseModel):
    subjects: list[ReferenceItem]
    teachers: list[ReferenceItem]
    auditoriums: list[ReferenceItem]
    groups: list[ReferenceItem]


def unique_ids(items: list[ReferenceItem] | list[SnapshotLesson], name: str) -> set[UUID]:
    ids: set[UUID] = set()
    for item in items:
        if item.id in ids:
            raise ValueError(f"{name}: ID {item.id} встречается несколько раз.")
        ids.add(item.id)
    return ids


class PublicationSnapshot(BaseModel):
    schema_version: StrictInt
    publication: PublicationMeta
    lessons: Annotated[list[SnapshotLesson], Field(min_length=1)]
    directories: SnapshotDirectories

    @field_validator("schema_version")
    @classmethod
    def check_schema_version(cls, version: int) -> int:
        if version != 1:
            raise PydanticCustomError("unsupported_schema_version", "Поддерживается только schema_version 1.")
        return version

    @model_validator(mode="after")
    def check_integrity(self) -> Self:
        unique_ids(self.lessons, "lessons")
        directories = self.directories
        directory_ids = {
            "subjects": unique_ids(directories.subjects, "subjects"),
            "teachers": unique_ids(directories.teachers, "teachers"),
            "auditoriums": unique_ids(directories.auditoriums, "auditoriums"),
            "groups": unique_ids(directories.groups, "groups"),
        }

        for lesson in self.lessons:
            references = {
                "subjects": {lesson.subject_id},
                "teachers": {lesson.teacher_id},
                "auditoriums": {lesson.audience_id},
                "groups": set(lesson.group_ids),
            }
            for directory, ids in references.items():
                missing = ids - directory_ids[directory]
                if missing:
                    raise ValueError(f"Занятие {lesson.id}: ID {min(missing)} отсутствует в {directory}.")

        period = self.publication.period
        dates = [lesson.date for lesson in self.lessons]
        if period.date_from != min(dates) or period.date_to != max(dates):
            raise ValueError("Период публикации должен совпадать с границами дат занятий.")
        return self
