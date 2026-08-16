import pytest

from app.domain.wlm.exceptions import MetricsValidationError
from app.domain.wlm.models import ApiMetric
from app.services.wlm.engine.metrics_validator import MetricsValidator


def test_valid_metrics_passes() -> None:
    metrics = [ApiMetric("Search Reservation", 1000), ApiMetric("Check-In", 200)]
    MetricsValidator.validate(metrics)  # must not raise


def test_empty_list_raises() -> None:
    with pytest.raises(MetricsValidationError):
        MetricsValidator.validate([])


def test_empty_name_raises() -> None:
    with pytest.raises(MetricsValidationError):
        MetricsValidator.validate([ApiMetric("", 100)])


def test_negative_count_raises() -> None:
    with pytest.raises(MetricsValidationError):
        MetricsValidator.validate([ApiMetric("API A", -1)])


def test_zero_count_passes() -> None:
    MetricsValidator.validate([ApiMetric("API A", 0)])


def test_duplicate_name_raises() -> None:
    metrics = [ApiMetric("API A", 100), ApiMetric("API A", 200)]
    with pytest.raises(MetricsValidationError, match="Duplicate"):
        MetricsValidator.validate(metrics)
