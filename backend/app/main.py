import json
import logging
from hmac import compare_digest
from typing import Annotated, NoReturn

from fastapi import Depends, FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg import OperationalError
from pydantic import ValidationError
from pydantic_settings import BaseSettings

from .publication import PublicationSnapshot
from .publication_storage import PublicationResult, apply_publication


logger = logging.getLogger(__name__)
PUBLICATION_CONFLICTS = {
    PublicationResult.PUBLICATION_ID_REUSED: (
        "Идентификатор публикации уже занят другим содержимым",
        "Публикация с этим ID уже принята с другим содержимым или номером.",
    ),
    PublicationResult.STALE_PUBLICATION: (
        "Устаревшая версия публикации",
        "Уже опубликовано расписание с более высоким номером.",
    ),
    PublicationResult.PUBLICATION_NUMBER_REUSED: (
        "Номер публикации уже занят другим расписанием",
        "Этот номер уже назначен публикации с другим ID.",
    ),
}


class Settings(BaseSettings):
    database_url: str
    service_token: str


settings = Settings()

app = FastAPI()
service_bearer = HTTPBearer(auto_error=False)


@app.get("/health")
def health():
    return {"status": "ok"}


def problem(
    status: int, code: str, title: str, detail: str, headers: dict[str, str] | None = None
) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        media_type="application/problem+json",
        headers=headers,
        content={
            "type": f"urn:schedule-conflicts:{code.replace('_', '-')}",
            "title": title,
            "status": status,
            "detail": detail,
            "code": code,
        },
    )


def reject_json_constant(value: str) -> NoReturn:
    raise ValueError(f"{value} не входит в синтаксис JSON.")


async def save_publication(snapshot: PublicationSnapshot, payload: dict[str, object]) -> JSONResponse:
    try:
        result = await run_in_threadpool(apply_publication, settings.database_url, snapshot, payload)
    except OperationalError:
        return problem(
            503,
            "storage_unavailable",
            "Хранилище временно недоступно",
            "PostgreSQL недоступен. Повторите отправку позже.",
        )
    except Exception:
        logger.exception("Не удалось сохранить публикацию %s", snapshot.publication.id)
        return problem(500, "internal_error", "Внутренняя ошибка сервера", "Не удалось сохранить публикацию.")

    if result in (PublicationResult.ACCEPTED, PublicationResult.DUPLICATE):
        return JSONResponse(
            content={
                "result": result.value,
                "publication_id": str(snapshot.publication.id),
                "number": snapshot.publication.number,
            },
        )

    title, detail = PUBLICATION_CONFLICTS[result]
    return problem(409, result.value, title, detail)


@app.post("/api/internal/publications")
async def submit_publication(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(service_bearer)],
) -> JSONResponse:
    if credentials is None or not compare_digest(
        credentials.credentials.lstrip(" ").encode(), settings.service_token.encode()
    ):
        return problem(
            401,
            "invalid_service_key",
            "Служебный ключ не предъявлен или неверен",
            "Требуется действующий служебный токен в Authorization: Bearer.",
            headers={"WWW-Authenticate": 'Bearer realm="publications"'},
        )

    try:
        data = json.loads(await request.body(), parse_constant=reject_json_constant)
    except ValueError:
        return problem(400, "malformed_json", "Некорректный JSON", "Тело запроса не может быть разобрано как JSON.")

    try:
        snapshot = PublicationSnapshot.model_validate(data)
    except ValidationError as exc:
        error = exc.errors(include_url=False, include_context=False, include_input=False)[0]
        if error["type"] == "unsupported_schema_version":
            return problem(422, error["type"], "Неподдерживаемая версия формата снимка", error["msg"])
        location = ".".join(map(str, error["loc"]))
        message = error["msg"].removeprefix("Value error, ")
        detail = f"{location}: {message}" if location else message
        return problem(422, "validation_failed", "Снимок не прошёл проверку", detail)

    return await save_publication(snapshot, data)
