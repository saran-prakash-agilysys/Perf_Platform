from app.domain.wlm.models import ApiClassification, ApiWorkload
from app.services.wlm.engine.api_classifier import ApiClassifier


def _make(name: str, internal: int, external: int) -> ApiWorkload:
    return ApiWorkload(
        name=name, total=internal + external,
        internal=internal, external=external, parents=[], children=[],
    )


def test_entry_api_classified_as_entry() -> None:
    workloads = [_make("Entry API", 0, 1000)]
    ApiClassifier.classify(workloads, {"Entry API"})
    assert workloads[0].classification == ApiClassification.ENTRY


def test_external_zero_classified_as_internal() -> None:
    """External == 0 and not entry → INTERNAL (BRD Section 19)."""
    workloads = [_make("Internal API", 300, 0)]
    ApiClassifier.classify(workloads, set())
    assert workloads[0].classification == ApiClassification.INTERNAL


def test_both_nonzero_classified_as_mixed() -> None:
    """Internal > 0 and External > 0 → MIXED (BRD Section 19)."""
    workloads = [_make("Mixed API", 50, 30)]
    ApiClassifier.classify(workloads, set())
    assert workloads[0].classification == ApiClassification.MIXED


def test_entry_classification_takes_precedence() -> None:
    """An API in entry_apis is always ENTRY even if external could be 0."""
    workloads = [_make("A", 0, 500)]
    ApiClassifier.classify(workloads, {"A"})
    assert workloads[0].classification == ApiClassification.ENTRY


def test_mixed_set_of_apis() -> None:
    apis = [_make("E", 0, 1000), _make("I", 200, 0), _make("M", 50, 30)]
    ApiClassifier.classify(apis, {"E"})
    assert apis[0].classification == ApiClassification.ENTRY
    assert apis[1].classification == ApiClassification.INTERNAL
    assert apis[2].classification == ApiClassification.MIXED
