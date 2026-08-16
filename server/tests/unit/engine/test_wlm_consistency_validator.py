import pytest

from app.domain.wlm.exceptions import WlmConsistencyError
from app.domain.wlm.models import ApiWorkload
from app.services.wlm.engine.wlm_consistency_validator import WlmConsistencyValidator


def _make(total: int, internal: int, external: int) -> ApiWorkload:
    return ApiWorkload(
        name="Test API",
        total=total,
        internal=internal,
        external=external,
        parents=[],
        children=[],
    )


def test_valid_workload_passes() -> None:
    workloads = [_make(500, 300, 200), _make(1000, 0, 1000)]
    WlmConsistencyValidator.validate(workloads)  # must not raise


def test_total_mismatch_raises() -> None:
    """Total != Internal + External must raise (BR-06)."""
    with pytest.raises(WlmConsistencyError) as exc_info:
        WlmConsistencyValidator.validate([_make(500, 300, 100)])
    assert exc_info.value.total == 500
    assert exc_info.value.internal == 300
    assert exc_info.value.external == 100


def test_negative_internal_raises() -> None:
    """Internal < 0 must raise (BR-02)."""
    with pytest.raises(WlmConsistencyError):
        WlmConsistencyValidator.validate([_make(500, -1, 501)])


def test_negative_external_raises() -> None:
    """External < 0 must raise (BR-03)."""
    with pytest.raises(WlmConsistencyError):
        WlmConsistencyValidator.validate([_make(500, 501, -1)])


def test_internal_exceeds_total_raises() -> None:
    """Internal > Total must raise (BR-04)."""
    with pytest.raises(WlmConsistencyError):
        WlmConsistencyValidator.validate([_make(500, 600, -100)])


def test_zero_total_zero_split_passes() -> None:
    """total=0, internal=0, external=0 is valid."""
    WlmConsistencyValidator.validate([_make(0, 0, 0)])
