from datetime import datetime

from pydantic import BaseModel


class UploadMetricsResponse(BaseModel):
    session_id: str


class UploadDependenciesResponse(BaseModel):
    session_id: str
    message: str = "Dependencies uploaded successfully."


class ApiWorkloadResponse(BaseModel):
    name: str
    total: int
    internal: int
    external: int
    classification: str
    parents: list[str]
    children: list[str]


class WlmSummaryResponse(BaseModel):
    total_apis: int
    entry_api_count: int
    internal_api_count: int
    mixed_api_count: int
    total_observed_requests: int
    total_internal_workload: int
    total_external_workload: int
    workload_amplification: float


class WlmResultResponse(BaseModel):
    status: str
    session_id: str
    generated_at: datetime
    summary: WlmSummaryResponse
    apis: list[ApiWorkloadResponse]


class WlmSessionListItemResponse(BaseModel):
    session_id: str
    status: str
    generated_at: datetime
    summary: WlmSummaryResponse


class WlmSessionListResponse(BaseModel):
    sessions: list[WlmSessionListItemResponse]


class HealthResponse(BaseModel):
    status: str = "healthy"


class WlmErrorResponse(BaseModel):
    status: str = "REJECTED"
    error_type: str
    message: str
    api: str | None = None
    total: int | None = None
    internal: int | None = None
    external: int | None = None
    expected: str | None = None
    actual: str | None = None


class GeneralErrorResponse(BaseModel):
    error: dict[str, str]
