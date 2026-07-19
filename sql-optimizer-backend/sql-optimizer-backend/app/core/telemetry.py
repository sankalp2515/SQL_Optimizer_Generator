from __future__ import annotations

from opentelemetry import trace
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)


def setup_telemetry() -> None:
    settings = get_settings()
    if not settings.enable_telemetry:
        logger.info("telemetry_disabled")
        return

    try:
        from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import (
            OTLPSpanExporter,
        )
        from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
        from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor

        resource = Resource.create(
            {
                "service.name": "sql-optimizer-backend",
                "service.version": settings.app_version,
                "deployment.environment": settings.environment,
            }
        )

        provider = TracerProvider(resource=resource)
        exporter = OTLPSpanExporter(endpoint=settings.otlp_endpoint, insecure=True)
        provider.add_span_processor(BatchSpanProcessor(exporter))
        trace.set_tracer_provider(provider)

        FastAPIInstrumentor().instrument()
        SQLAlchemyInstrumentor().instrument()

        logger.info("telemetry_initialized", endpoint=settings.otlp_endpoint)
    except Exception as exc:
        logger.warning("telemetry_setup_failed", error=str(exc))
