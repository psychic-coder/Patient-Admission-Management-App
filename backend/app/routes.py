from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Optional, Union

from bson import ObjectId
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse, Response
from pymongo import ReturnDocument

from app.db import get_db
from app.models import PatientCreate, PatientResponse
from app.options import DEPARTMENTS_DOCTORS, GENDERS, STATUSES, WARDS

router = APIRouter(prefix="/api")


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def patient_not_found() -> JSONResponse:
    return JSONResponse(status_code=404, content={"message": "Patient not found"})


def get_object_id(patient_id: str) -> Optional[ObjectId]:
    if not ObjectId.is_valid(patient_id):
        return None
    return ObjectId(patient_id)


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/options")
async def options() -> dict[str, Any]:
    return {
        "genders": GENDERS,
        "wards": WARDS,
        "departments": DEPARTMENTS_DOCTORS,
        "statuses": STATUSES,
    }


@router.get("/patients", response_model=list[PatientResponse])
async def list_patients(
    search: Optional[str] = None,
    ward: Optional[str] = None,
    department: Optional[str] = None,
    doctor: Optional[str] = None,
    db: Any = Depends(get_db),
) -> list[PatientResponse]:
    filters: list[dict[str, Any]] = []

    if search is not None and search.strip():
        filters.append({"name": {"$regex": re.escape(search.strip()), "$options": "i"}})
    if ward is not None:
        filters.append({"ward": ward})
    if department is not None:
        filters.append({"department": department})
    if doctor is not None:
        filters.append({"doctor": doctor})

    query = {"$and": filters} if filters else {}
    patients = await db["patients"].find(query).sort("createdAt", -1).to_list()
    return [PatientResponse.model_validate(patient) for patient in patients]


@router.post("/patients", response_model=PatientResponse, status_code=201)
async def create_patient(
    patient: PatientCreate,
    db: Any = Depends(get_db),
) -> PatientResponse:
    now = utc_now()
    document = patient.model_dump()
    document["createdAt"] = now
    document["updatedAt"] = now

    result = await db["patients"].insert_one(document)
    document["_id"] = result.inserted_id
    return PatientResponse.model_validate(document)


@router.get("/patients/{id}", response_model=None)
async def get_patient(
    id: str,
    db: Any = Depends(get_db),
) -> Union[PatientResponse, JSONResponse]:
    object_id = get_object_id(id)
    if object_id is None:
        return patient_not_found()

    patient = await db["patients"].find_one({"_id": object_id})
    if patient is None:
        return patient_not_found()
    return PatientResponse.model_validate(patient)


@router.put("/patients/{id}", response_model=None)
async def update_patient(
    id: str,
    patient: PatientCreate,
    db: Any = Depends(get_db),
) -> Union[PatientResponse, JSONResponse]:
    object_id = get_object_id(id)
    if object_id is None:
        return patient_not_found()

    existing = await db["patients"].find_one({"_id": object_id})
    if existing is None:
        return patient_not_found()

    updated = await db["patients"].find_one_and_update(
        {"_id": object_id},
        {"$set": {**patient.model_dump(), "updatedAt": utc_now()}},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        return patient_not_found()
    return PatientResponse.model_validate(updated)


@router.patch("/patients/{id}/discharge", response_model=None)
async def discharge_patient(
    id: str,
    db: Any = Depends(get_db),
) -> Union[PatientResponse, JSONResponse]:
    object_id = get_object_id(id)
    if object_id is None:
        return patient_not_found()

    updated = await db["patients"].find_one_and_update(
        {"_id": object_id, "status": {"$ne": "Discharged"}},
        {"$set": {"status": "Discharged", "updatedAt": utc_now()}},
        return_document=ReturnDocument.AFTER,
    )
    if updated is not None:
        return PatientResponse.model_validate(updated)

    existing = await db["patients"].find_one({"_id": object_id})
    if existing is None:
        return patient_not_found()
    return JSONResponse(
        status_code=409,
        content={"message": "Patient is already discharged"},
    )


@router.delete("/patients/{id}", response_model=None, status_code=204)
async def delete_patient(
    id: str,
    db: Any = Depends(get_db),
) -> Union[Response, JSONResponse]:
    object_id = get_object_id(id)
    if object_id is None:
        return patient_not_found()

    result = await db["patients"].delete_one({"_id": object_id})
    if result.deleted_count == 0:
        return patient_not_found()
    return Response(status_code=204)
