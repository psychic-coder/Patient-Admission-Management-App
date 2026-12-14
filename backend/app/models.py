import re
from datetime import date, datetime
from typing import Any
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator, model_validator

from app.options import DEPARTMENTS_DOCTORS, GENDERS, STATUSES, WARDS


class PatientCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    age: StrictInt = Field(ge=0, le=120)
    gender: str
    ward: str
    department: str
    doctor: str
    admissionDate: str
    status: str = "Admitted"

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: Any) -> Any:
        if not isinstance(value, str):
            return value

        value = value.strip()
        if len(value) > 100:
            raise ValueError("Name must be at most 100 characters.")
        if re.fullmatch(r"[A-Za-z]+( [A-Za-z]+)*", value) is None:
            raise ValueError("Name can contain letters and single spaces only.")
        return value

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, value: str) -> str:
        if value not in GENDERS:
            raise ValueError("Select a valid gender.")
        return value

    @field_validator("ward")
    @classmethod
    def validate_ward(cls, value: str) -> str:
        if value not in WARDS:
            raise ValueError("Select a valid ward.")
        return value

    @field_validator("department")
    @classmethod
    def validate_department(cls, value: str) -> str:
        if value not in DEPARTMENTS_DOCTORS:
            raise ValueError("Select a valid department.")
        return value

    @field_validator("doctor")
    @classmethod
    def validate_doctor(cls, value: str, info: Any) -> str:
        department = info.data.get("department")
        if department in DEPARTMENTS_DOCTORS and value not in DEPARTMENTS_DOCTORS[department]:
            raise ValueError("Doctor must belong to the selected department.")
        return value

    @field_validator("admissionDate")
    @classmethod
    def validate_admission_date(cls, value: str) -> str:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value) is None:
            raise ValueError("Admission date must use YYYY-MM-DD format.")

        try:
            admission_date = date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("Admission date must be a valid calendar date.") from exc

        today = datetime.now(ZoneInfo("Asia/Kolkata")).date()
        if admission_date > today:
            raise ValueError("Admission date cannot be in the future.")
        return value

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        if value not in STATUSES:
            raise ValueError("Select a valid status.")
        return value


class PatientResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    age: StrictInt
    gender: str
    ward: str
    department: str
    doctor: str
    admissionDate: str
    status: str
    createdAt: datetime
    updatedAt: datetime

    @model_validator(mode="before")
    @classmethod
    def map_mongo_id(cls, value: Any) -> Any:
        if isinstance(value, dict) and "_id" in value:
            value = value.copy()
            value["id"] = str(value.pop("_id"))
        return value
