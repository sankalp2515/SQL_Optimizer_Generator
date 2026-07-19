from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_schema_service
from app.core.database import get_db
from app.schemas.models import (
    SchemaIntrospectRequest,
    SchemaMetadata,
    SchemaUploadRequest,
    SchemaValidateRequest,
)
from app.services.introspection import introspect_database
from app.services.schema import SchemaService

router = APIRouter(prefix="/schema", tags=["schema"])


@router.post("/upload", response_model=SchemaMetadata)
async def upload_schema(
    body: SchemaUploadRequest,
    session: AsyncSession = Depends(get_db),
    svc: SchemaService = Depends(get_schema_service),
) -> SchemaMetadata:
    return await svc.upload(session, body.schema_json, body.dialect, body.name)


@router.post("/introspect", response_model=SchemaMetadata)
async def introspect_schema(
    body: SchemaIntrospectRequest,
    session: AsyncSession = Depends(get_db),
    svc: SchemaService = Depends(get_schema_service),
) -> SchemaMetadata:
    """Connect to a live database, import its structure, then discard the
    connection. The connection string is never stored."""
    tables, dialect = await introspect_database(body.connection_string)
    name = body.name or "Introspected database"
    return await svc.register(session, tables, dialect, name)


@router.post("/validate", response_model=SchemaMetadata)
async def validate_schema(
    body: SchemaValidateRequest,
    session: AsyncSession = Depends(get_db),
    svc: SchemaService = Depends(get_schema_service),
) -> SchemaMetadata:
    return await svc.validate(session, body.schema_id)


@router.get("/sample", response_model=SchemaMetadata)
async def get_sample_schema(
    svc: SchemaService = Depends(get_schema_service),
) -> SchemaMetadata:
    return svc.get_sample()
