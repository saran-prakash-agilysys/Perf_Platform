import io
import logging

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import StreamingResponse

from app.core.config import settings
from app.dependencies.services import (
    get_dependency_json_reader,
    get_excel_metrics_reader,
    get_orchestrator,
    get_session_store,
)
from app.domain.wlm.exceptions import InputParsingError, SessionStateError
from app.domain.wlm.models import WlmResult
from app.infrastructure.providers.files.excel.metrics_reader import ExcelMetricsReader
from app.infrastructure.providers.files.json.dependency_reader import DependencyJsonReader
from app.infrastructure.session.session_store import SessionStore
from app.schemas.wlm.responses import (
    ApiWorkloadResponse,
    HealthResponse,
    UploadDependenciesResponse,
    UploadMetricsResponse,
    WlmResultResponse,
    WlmSessionListItemResponse,
    WlmSessionListResponse,
    WlmSummaryResponse,
)
from app.services.wlm.orchestrator import WlmOrchestrator

router = APIRouter(prefix="/wlm", tags=["WLM"])
_logger = logging.getLogger(__name__)

_MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024


def _enforce_size_limit(content: bytes, filename: str) -> None:
    if len(content) > _MAX_BYTES:
        raise InputParsingError(
            f"File '{filename}' exceeds the maximum allowed upload size "
            f"of {settings.max_upload_size_mb} MB."
        )


def _to_result_response(result: WlmResult, session_id: str) -> WlmResultResponse:
    return WlmResultResponse(
        status=result.status.value,
        session_id=session_id,
        generated_at=result.generated_at,
        summary=WlmSummaryResponse(
            total_apis=result.summary.total_apis,
            entry_api_count=result.summary.entry_api_count,
            internal_api_count=result.summary.internal_api_count,
            mixed_api_count=result.summary.mixed_api_count,
            total_observed_requests=result.summary.total_observed_requests,
            total_internal_workload=result.summary.total_internal_workload,
            total_external_workload=result.summary.total_external_workload,
            workload_amplification=result.summary.workload_amplification,
        ),
        apis=[
            ApiWorkloadResponse(
                name=api.name,
                total=api.total,
                internal=api.internal,
                external=api.external,
                classification=api.classification.value if api.classification else "",
                parents=api.parents,
                children=api.children,
            )
            for api in result.apis
        ],
    )


def _to_session_item_response(result: WlmResult, session_id: str) -> WlmSessionListItemResponse:
    return WlmSessionListItemResponse(
        session_id=session_id,
        status=result.status.value,
        generated_at=result.generated_at,
        summary=WlmSummaryResponse(
            total_apis=result.summary.total_apis,
            entry_api_count=result.summary.entry_api_count,
            internal_api_count=result.summary.internal_api_count,
            mixed_api_count=result.summary.mixed_api_count,
            total_observed_requests=result.summary.total_observed_requests,
            total_internal_workload=result.summary.total_internal_workload,
            total_external_workload=result.summary.total_external_workload,
            workload_amplification=result.summary.workload_amplification,
        ),
    )


@router.post(
    "/upload/metrics",
    response_model=UploadMetricsResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload production metrics Excel file",
)
async def upload_metrics(
    file: UploadFile = File(..., description="Production metrics Excel (.xlsx) file"),
    session_store: SessionStore = Depends(get_session_store),
    reader: ExcelMetricsReader = Depends(get_excel_metrics_reader),
) -> UploadMetricsResponse:
    content = await file.read()
    _enforce_size_limit(content, file.filename or "metrics.xlsx")
    _logger.info(
        "Received metrics upload: filename='%s', size=%d bytes.",
        file.filename, len(content),
    )
    metrics = reader.read(content)
    session_id = session_store.create_session()
    session_store.set_metrics(session_id, metrics)
    _logger.info("Metrics stored for new session '%s' (%d APIs).", session_id, len(metrics))
    return UploadMetricsResponse(session_id=session_id)


@router.post(
    "/upload/dependencies/{session_id}",
    response_model=UploadDependenciesResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload API dependency mapping JSON file",
)
async def upload_dependencies(
    session_id: str,
    file: UploadFile = File(..., description="API dependency mapping JSON file"),
    session_store: SessionStore = Depends(get_session_store),
    reader: DependencyJsonReader = Depends(get_dependency_json_reader),
) -> UploadDependenciesResponse:
    content = await file.read()
    _enforce_size_limit(content, file.filename or "dependencies.json")
    _logger.info(
        "Received dependencies upload for session '%s': filename='%s', size=%d bytes.",
        session_id, file.filename, len(content),
    )
    dependency_map = reader.read(content)
    session_store.set_dependency_map(session_id, dependency_map)
    _logger.info(
        "Dependencies stored for session '%s' (%d parent APIs).",
        session_id, len(dependency_map),
    )
    return UploadDependenciesResponse(session_id=session_id)


@router.post(
    "/generate/{session_id}",
    response_model=WlmResultResponse,
    status_code=status.HTTP_200_OK,
    summary="Run WLM analysis and generate workload model",
)
async def generate_wlm(
    session_id: str,
    orchestrator: WlmOrchestrator = Depends(get_orchestrator),
) -> WlmResultResponse:
    result = orchestrator.generate(session_id)
    return _to_result_response(result, session_id)


@router.get(
    "/sessions",
    response_model=WlmSessionListResponse,
    status_code=status.HTTP_200_OK,
    summary="List generated WLM sessions",
)
async def list_sessions(
    session_store: SessionStore = Depends(get_session_store),
) -> WlmSessionListResponse:
    sessions = session_store.list_generated_sessions()
    return WlmSessionListResponse(
        sessions=[
            _to_session_item_response(s.wlm_result, s.session_id)
            for s in sessions
            if s.wlm_result is not None
        ]
    )


@router.get(
    "/result/{session_id}",
    response_model=WlmResultResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve the generated WLM JSON result",
)
async def get_result(
    session_id: str,
    session_store: SessionStore = Depends(get_session_store),
) -> WlmResultResponse:
    session = session_store.get(session_id)
    if session.wlm_result is None:
        raise SessionStateError(
            "WLM has not been generated for this session yet. "
            f"Trigger generation via POST /wlm/generate/{session_id}."
        )
    return _to_result_response(session.wlm_result, session_id)


@router.get(
    "/result/{session_id}/excel",
    status_code=status.HTTP_200_OK,
    summary="Download the generated WLM Excel report",
)
async def get_excel(
    session_id: str,
    session_store: SessionStore = Depends(get_session_store),
) -> StreamingResponse:
    session = session_store.get(session_id)
    if session.excel_bytes is None:
        raise SessionStateError(
            "Excel WLM report has not been generated for this session yet. "
            f"Trigger generation via POST /wlm/generate/{session_id}."
        )
    filename = f"wlm_report_{session_id}.xlsx"
    return StreamingResponse(
        io.BytesIO(session.excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Application liveness check",
)
async def health() -> HealthResponse:
    return HealthResponse()
