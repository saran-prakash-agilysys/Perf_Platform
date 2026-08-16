import pytest

from app.domain.wlm.exceptions import WorkloadOverflowError
from app.domain.wlm.models import ApiMetric
from app.services.wlm.engine.dependency_graph_builder import DependencyGraphBuilder
from app.services.wlm.engine.entry_api_identifier import EntryApiIdentifier
from app.services.wlm.engine.traffic_calculation_engine import TrafficCalculationEngine


def _build(metrics: list[ApiMetric], dep_map: dict[str, list[str]]) -> list:
    graph = DependencyGraphBuilder.build(metrics, dep_map)
    entry_apis = EntryApiIdentifier.identify(graph)
    return TrafficCalculationEngine.calculate(metrics, graph, entry_apis)


def test_entry_api_has_zero_internal() -> None:
    """Entry API: internal=0, external=total (BRD Section 18, FR-05)."""
    # A(500) is entry; C(1000) is child — parent total(500) <= child total(1000) → no overflow.
    metrics = [ApiMetric("A", 500), ApiMetric("C", 1000)]
    dep_map = {"A": ["C"]}
    workloads = _build(metrics, dep_map)
    a = next(w for w in workloads if w.name == "A")
    assert a.internal == 0
    assert a.external == 500


def test_non_entry_api_internal_equals_sum_of_parent_totals() -> None:
    """Non-entry internal = Σ total(parents) (TDD Section 6.2, Step 2)."""
    metrics = [ApiMetric("A", 1000), ApiMetric("B", 200), ApiMetric("C", 1500)]
    dep_map = {"A": ["C"], "B": ["C"]}
    workloads = _build(metrics, dep_map)
    c = next(w for w in workloads if w.name == "C")
    # C's parents: A(1000) + B(200) = 1200; total=1500 → internal=1200, external=300
    assert c.internal == 1200
    assert c.external == 300
    assert c.total == c.internal + c.external  # BR-06


def test_total_always_equals_internal_plus_external() -> None:
    """TOTAL = INTERNAL + EXTERNAL must hold for every API (BRD Section 11)."""
    metrics = [ApiMetric("Entry", 500), ApiMetric("Child", 600)]
    dep_map = {"Entry": ["Child"]}
    workloads = _build(metrics, dep_map)
    for w in workloads:
        assert w.total == w.internal + w.external


def test_workload_overflow_raises_when_candidate_exceeds_total() -> None:
    """candidate_internal > total must raise WorkloadOverflowError (TDD 6.2, Step 4)."""
    metrics = [ApiMetric("Parent", 1000), ApiMetric("Child", 500)]
    dep_map = {"Parent": ["Child"]}
    with pytest.raises(WorkloadOverflowError) as exc_info:
        _build(metrics, dep_map)
    assert exc_info.value.api == "Child"
    assert exc_info.value.total == 500
    assert exc_info.value.candidate_internal == 1000


def test_no_dependencies_all_external() -> None:
    """APIs with no dependencies at all are entry APIs with internal=0."""
    metrics = [ApiMetric("A", 300), ApiMetric("B", 700)]
    workloads = _build(metrics, {})
    for w in workloads:
        assert w.internal == 0
        assert w.external == w.total


def test_parents_and_children_are_populated_correctly() -> None:
    metrics = [ApiMetric("P", 100), ApiMetric("C", 200)]
    dep_map = {"P": ["C"]}
    workloads = _build(metrics, dep_map)
    p = next(w for w in workloads if w.name == "P")
    c = next(w for w in workloads if w.name == "C")
    assert p.parents == []
    assert "C" in p.children
    assert "P" in c.parents
    assert c.children == []
