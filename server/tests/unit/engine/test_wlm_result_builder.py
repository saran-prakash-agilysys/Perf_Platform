from datetime import UTC

from app.domain.wlm.models import ApiClassification, ApiWorkload, WlmStatus
from app.services.wlm.engine.metrics_aggregator import MetricsAggregator
from app.services.wlm.engine.wlm_result_builder import WlmResultBuilder


def test_result_status_is_valid() -> None:
    workloads = [
        ApiWorkload("Entry", 500, 0, 500, [], [], ApiClassification.ENTRY),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    result = WlmResultBuilder.build(workloads, summary)
    assert result.status == WlmStatus.VALID


def test_result_has_utc_timestamp() -> None:
    workloads = [
        ApiWorkload("Entry", 500, 0, 500, [], [], ApiClassification.ENTRY),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    result = WlmResultBuilder.build(workloads, summary)
    assert result.generated_at.tzinfo == UTC


def test_result_validation_errors_is_empty() -> None:
    workloads = [
        ApiWorkload("Entry", 500, 0, 500, [], [], ApiClassification.ENTRY),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    result = WlmResultBuilder.build(workloads, summary)
    assert result.validation_errors == []
