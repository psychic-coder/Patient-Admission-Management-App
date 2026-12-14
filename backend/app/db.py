from collections.abc import AsyncIterator
from typing import Any

from fastapi import Request
from pymongo import AsyncMongoClient

from app.config import settings


async def get_db(request: Request) -> AsyncIterator[Any]:
    client: AsyncMongoClient = request.app.state.mongo_client
    yield client[settings.db_name]
