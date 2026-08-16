from datetime import UTC, datetime
from pathlib import Path

from app.domain.wlm.models import (
    ApiClassification,
    ApiMetric,
    ApiWorkload,
    WlmResult,
    WlmStatus,
    WlmSummary,
)
from app.infrastructure.session.session_store import SessionStore


def _sample_result() -> WlmResult:
    summary = WlmSummary(
        total_apis=1,
        entry_api_count=1,
        internal_api_count=0,
        mixed_api_count=0,
        total_observed_requests=100,
        total_internal_workload=0,
        total_external_workload=100,
        workload_amplification=0.0,
    )
    apis = [
        ApiWorkload(
            name="A",
            total=100,
            internal=0,
            external=100,
            parents=[],
            children=[],
            classification=ApiClassification.ENTRY,
        )
    ]
    return WlmResult(
        apis=apis,
        summary=summary,
        generated_at=datetime.now(tz=UTC),
        status=WlmStatus.VALID,
        validation_errors=[],
    )


def test_session_store_persists_and_reloads_generated_sessions(tmp_path: Path) -> None:
    store_dir = tmp_path / "reports"
    store = SessionStore(str(store_dir))

    sid = store.create_session()
    store.set_metrics(sid, [ApiMetric(name="A", total_count=100)])
    store.set_dependency_map(sid, {"A": []})
    store.set_result(sid, _sample_result(), b"excel-bytes")

    assert (store_dir / f"{sid}.json").exists()

    reloaded = SessionStore(str(store_dir))
    sessions = reloaded.list_generated_sessions()

    assert len(sessions) == 1
    assert sessions[0].session_id == sid
    assert sessions[0].wlm_result is not None
    assert sessions[0].excel_bytes == b"excel-bytes"


def test_session_store_ignores_corrupt_json(tmp_path: Path) -> None:
    store_dir = tmp_path / "corrupt_reports"
    store_dir.mkdir()
    (store_dir / "bad.json").write_text("{ not valid json", encoding="utf-8")

    store = SessionStore(str(store_dir))
    assert store.list_generated_sessions() == []
