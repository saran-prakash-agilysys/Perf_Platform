from app.domain.wlm.models import ApiClassification, ApiWorkload
from app.services.wlm.engine.metrics_aggregator import MetricsAggregator


def _make(
    name: str, internal: int, external: int, classification: ApiClassification
) -> ApiWorkload:
    return ApiWorkload(
        name=name, total=internal + external,
        internal=internal, external=external,
        parents=[], children=[], classification=classification,
    )


def test_counts_are_correct() -> None:
    workloads = [
        _make("E1", 0, 1000, ApiClassification.ENTRY),
        _make("E2", 0, 500, ApiClassification.ENTRY),
        _make("I1", 200, 0, ApiClassification.INTERNAL),
        _make("M1", 50, 30, ApiClassification.MIXED),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    assert summary.total_apis == 4
    assert summary.entry_api_count == 2
    assert summary.internal_api_count == 1
    assert summary.mixed_api_count == 1


def test_totals_are_summed_correctly() -> None:
    workloads = [
        _make("E", 0, 1000, ApiClassification.ENTRY),
        _make("M", 200, 300, ApiClassification.MIXED),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    assert summary.total_observed_requests == 1500
    assert summary.total_internal_workload == 200
    assert summary.total_external_workload == 1300


def test_workload_amplification_is_internal_over_external() -> None:
    workloads = [
        _make("E", 0, 1000, ApiClassification.ENTRY),
        _make("M", 200, 300, ApiClassification.MIXED),
    ]
    summary = MetricsAggregator.aggregate(workloads)
    # 200 / 1300 ≈ 0.1538...
    assert abs(summary.workload_amplification - 200 / 1300) < 0.0001


def test_amplification_is_zero_when_no_external_traffic() -> None:
    """When total_external_workload == 0, amplification must be 0.0 (confirmed)."""
    workloads = [_make("I", 500, 0, ApiClassification.INTERNAL)]
    summary = MetricsAggregator.aggregate(workloads)
    assert summary.workload_amplification == 0.0
