from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo import AsyncMongoClient

from app.config import settings
from app.routes import router as api_router


def validation_message(error: dict[str, Any]) -> str:
    error_type = error.get("type")
    location = error.get("loc") or ("request",)
    field = location[-1]

    if error_type == "missing":
        return f"{field} is required."
    if error_type in {"int_type", "int_parsing"}:
        return f"{field} must be an integer."
    if error_type == "string_type":
        return f"{field} must be a string."
    if error_type == "greater_than_equal" or error_type == "less_than_equal":
        return "Age must be between 0 and 120."
    if error_type == "extra_forbidden":
        return "Unexpected field."

    context = error.get("ctx", {})
    cause = context.get("error")
    if cause is not None:
        return str(cause)
    return f"{field} is invalid."


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not settings.mongodb_uri:
        raise RuntimeError("MONGODB_URI must be set before starting the application.")

    client = AsyncMongoClient(settings.mongodb_uri)
    app.state.mongo_client = client
    try:
        await client.admin.command("ping")
        yield
    finally:
        await client.close()


app = FastAPI(lifespan=lifespan)
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def handle_request_validation_error(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    errors: dict[str, str] = {}
    for error in exc.errors():
        location = error.get("loc", ())
        field = str(location[-1]) if location else "request"
        errors.setdefault(field, validation_message(error))

    return JSONResponse(
        status_code=422,
        content={"message": "Validation failed", "errors": errors},
    )
