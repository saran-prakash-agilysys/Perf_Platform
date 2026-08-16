from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum


class ApiClassification(StrEnum):
    ENTRY = "ENTRY"
    INTERNAL = "INTERNAL"
    MIXED = "MIXED"


class WlmStatus(StrEnum):
    VALID = "VALID"
    REJECTED = "REJECTED"


@dataclass(frozen=True)
class ApiMetric:
    name: str
    total_count: int


@dataclass
class DependencyGraph:
    edges: dict[str, list[str]]  # parent -> children
    all_apis: set[str]

    def children_of(self, api: str) -> list[str]:
        return self.edges.get(api, [])

    def parents_of(self, api: str) -> list[str]:
        return [parent for parent, children in self.edges.items() if api in children]


@dataclass
class ApiWorkload:
    name: str
    total: int
    internal: int
    external: int
    parents: list[str]
    children: list[str]
    classification: ApiClassification | None = None


@dataclass
class WlmSummary:
    total_apis: int
    entry_api_count: int
    internal_api_count: int
    mixed_api_count: int
    total_observed_requests: int
    total_internal_workload: int
    total_external_workload: int
    workload_amplification: float


@dataclass
class WlmValidationError:
    error_type: str
    message: str
    api: str | None = None
    total: int | None = None
    internal: int | None = None
    external: int | None = None
    expected: str | None = None
    actual: str | None = None


@dataclass
class WlmResult:
    apis: list[ApiWorkload]
    summary: WlmSummary
    generated_at: datetime
    status: WlmStatus
    validation_errors: list[WlmValidationError] = field(default_factory=list)
