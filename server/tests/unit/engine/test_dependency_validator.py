import pytest

from app.domain.wlm.exceptions import MetricsValidationError, UnknownApiError
from app.domain.wlm.models import ApiMetric
from app.services.wlm.engine.dependency_validator import DependencyValidator

_METRICS = [
    ApiMetric("API A", 1000),
    ApiMetric("API B", 500),
    ApiMetric("API C", 300),
]


def test_valid_dependencies_passes() -> None:
    dep_map = {"API A": ["API B", "API C"]}
    DependencyValidator.validate(_METRICS, dep_map)  # must not raise


def test_empty_dependency_map_passes() -> None:
    DependencyValidator.validate(_METRICS, {})


def test_unknown_parent_raises() -> None:
    dep_map = {"UNKNOWN": ["API B"]}
    with pytest.raises(UnknownApiError) as exc_info:
        DependencyValidator.validate(_METRICS, dep_map)
    assert exc_info.value.api_name == "UNKNOWN"


def test_unknown_child_raises() -> None:
    dep_map = {"API A": ["API B", "UNKNOWN_CHILD"]}
    with pytest.raises(UnknownApiError) as exc_info:
        DependencyValidator.validate(_METRICS, dep_map)
    assert exc_info.value.api_name == "UNKNOWN_CHILD"


def test_self_referencing_api_raises() -> None:
    dep_map = {"API A": ["API A"]}  # BR-08: invalid dependency relationship
    with pytest.raises(MetricsValidationError, match="cannot call itself"):
        DependencyValidator.validate(_METRICS, dep_map)
