from fastapi import FastAPI
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str
    service_token: str


settings = Settings()

app = FastAPI()


@app.get("/health")
def health():
    return {"status": "ok"}
