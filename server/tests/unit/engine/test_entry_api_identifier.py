import pytest

from app.domain.wlm.exceptions import MetricsValidationError
from app.domain.wlm.models import ApiMetric
from app.services.wlm.engine.dependency_graph_builder import DependencyGraphBuilder
from app.services.wlm.engine.entry_api_identifier import EntryApiIdentifier

# Dependency map from BRD Section 10 (structure only, numbers not used here).
_METRICS = [
    ApiMetric("Search Reservation", 1000),
    ApiMetric("Get Guest Details", 500),
    ApiMetric("Check Room Availability", 300),
    ApiMetric("Check-In", 200),
    ApiMetric("Assign Room", 150),
    ApiMetric("Generate Invoice", 100),
    ApiMetric("Update Reservation", 80),
    ApiMetric("Cancel Reservation", 50),
]
_DEP_MAP = {
    "Search Reservation": ["Get Guest Details", "Check Room Availability"],
    "Check-In": ["Assign Room", "Generate Invoice", "Get Guest Details"],
    "Update Reservation": ["Get Guest Details", "Check Room Availability"],
    "Cancel Reservation": ["Get Guest Details", "Update Reservation"],
}


def test_entry_apis_not_in_any_child_list() -> None:
    graph = DependencyGraphBuilder.build(_METRICS, _DEP_MAP)
    entry_apis = EntryApiIdentifier.identify(graph)
    # BRD Section 18: Search Reservation, Check-In, Cancel Reservation are entry APIs.
    assert "Search Reservation" in entry_apis
    assert "Check-In" in entry_apis
    assert "Cancel Reservation" in entry_apis


def test_called_apis_are_not_entry() -> None:
    graph = DependencyGraphBuilder.build(_METRICS, _DEP_MAP)
    entry_apis = EntryApiIdentifier.identify(graph)
    # These APIs appear in child lists.
    assert "Get Guest Details" not in entry_apis
    assert "Assign Room" not in entry_apis
    assert "Generate Invoice" not in entry_apis
    assert "Check Room Availability" not in entry_apis
    # Update Reservation appears as child of Cancel Reservation.
    assert "Update Reservation" not in entry_apis


def test_all_apis_are_entry_when_no_dependencies() -> None:
    metrics = [ApiMetric("A", 100), ApiMetric("B", 200)]
    graph = DependencyGraphBuilder.build(metrics, {})
    entry_apis = EntryApiIdentifier.identify(graph)
    assert entry_apis == {"A", "B"}


def test_circular_dependencies_raises() -> None:
    """A->B, B->A produces no entry APIs — must be rejected."""
    metrics = [ApiMetric("A", 100), ApiMetric("B", 200)]
    graph = DependencyGraphBuilder.build(metrics, {"A": ["B"], "B": ["A"]})
    with pytest.raises(MetricsValidationError, match="circular"):
        EntryApiIdentifier.identify(graph)


def test_graph_all_apis_matches_metrics() -> None:
    graph = DependencyGraphBuilder.build(_METRICS, _DEP_MAP)
    metric_names = {m.name for m in _METRICS}
    assert graph.all_apis == metric_names
