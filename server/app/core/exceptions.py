from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.domain.wlm.exceptions import (
    InputParsingError,
    MetricsValidationError,
    SessionNotFoundError,
    SessionStateError,
    UnknownApiError,
    WlmConsistencyError,
    WorkloadOverflowError,
)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(UnknownApiError)
    async def _handle_unknown_api(request: Request, exc: UnknownApiError) -> JSONResponse:
        return JSONResponse(
            status_code=400,
            content={
                "status": "REJECTED",
                "error_type": "UNKNOWN_API_ERROR",
                "message": (
                    f"Dependency mapping references '{exc.api_name}'. "
                    "The API does not exist in the provided production metrics."
                ),
                "api": exc.api_name,
            },
        )

    @app.exception_handler(WorkloadOverflowError)
    async def _handle_workload_overflow(
        request: Request, exc: WorkloadOverflowError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={
                "status": "REJECTED",
                "error_type": "WLM_VALIDATION_FAILED",
                "message": (
                    "Internal workload cannot exceed the observed total workload. "
                    f"Calculated internal ({exc.candidate_internal})"
                    f" > observed total ({exc.total})."
                ),
                "api": exc.api,
                "total": exc.total,
                "internal": exc.candidate_internal,
            },
        )

    @app.exception_handler(WlmConsistencyError)
    async def _handle_consistency(
        request: Request, exc: WlmConsistencyError
    ) -> JSONResponse:
        actual_sum = exc.internal + exc.external
        return JSONResponse(
            status_code=422,
            content={
                "status": "REJECTED",
                "error_type": "WLM_VALIDATION_FAILED",
                "message": "Internal + External does not equal observed Total.",
                "api": exc.api,
                "total": exc.total,
                "internal": exc.internal,
                "external": exc.external,
                "expected": f"{exc.total} = {exc.internal} + {exc.external}",
                "actual": f"{exc.total} != {actual_sum}",
            },
        )

    @app.exception_handler(MetricsValidationError)
    async def _handle_metrics_validation(
        request: Request, exc: MetricsValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=400,
            content={"error": {"code": "METRICS_VALIDATION_ERROR", "message": exc.message}},
        )

    @app.exception_handler(InputParsingError)
    async def _handle_input_parsing(
        request: Request, exc: InputParsingError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=400,
            content={"error": {"code": "INPUT_PARSING_ERROR", "message": exc.message}},
        )

    @app.exception_handler(SessionNotFoundError)
    async def _handle_session_not_found(
        request: Request, exc: SessionNotFoundError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=404,
            content={
                "error": {
                    "code": "SESSION_NOT_FOUND",
                    "message": str(exc),
                }
            },
        )

    @app.exception_handler(SessionStateError)
    async def _handle_session_state(
        request: Request, exc: SessionStateError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={"error": {"code": "SESSION_STATE_ERROR", "message": exc.message}},
        )
