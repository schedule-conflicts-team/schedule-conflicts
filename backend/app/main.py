import json
from hmac import compare_digest
from typing import Annotated, NoReturn

from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import ValidationError
from pydantic_settings import BaseSettings

from .publication import PublicationSnapshot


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


def save_publication(snapshot: PublicationSnapshot) -> JSONResponse:
    return problem(
        503,
        "storage_unavailable",
        "Хранилище временно недоступно",
        "Сохранение публикаций в PostgreSQL пока недоступно.",
    )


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

    return save_publication(snapshot)
