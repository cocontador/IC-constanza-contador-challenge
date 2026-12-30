"""Forma de los datos que entran y salen de la API."""

from typing import Literal

from pydantic import BaseModel, Field

Status = Literal["pending", "approved", "rejected", "expired"]
DocumentType = Literal["F30", "F30-1", "employment_contract", "payslip", "mutual_certificate"]


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)


class UserOut(BaseModel):
    email: str
    name: str
    role: str


class SubcontractorOut(BaseModel):
    id: str
    name: str
    rut: str


class DocumentOut(BaseModel):
    folio: int
    type: str
    due_date: str
    status: Status
    subcontractor: SubcontractorOut


class DocumentPage(BaseModel):
    items: list[DocumentOut]
    total: int
    page: int
    pages: int


class StatusIn(BaseModel):
    status: Literal["approved", "rejected"]


class TopSubcontractor(SubcontractorOut):
    count: int


class SummaryOut(BaseModel):
    total: int
    pending: int
    by_status: dict[Status, int]
    top_subcontractors: list[TopSubcontractor]