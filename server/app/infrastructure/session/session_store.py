import base64
import json
import logging
import uuid
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from app.domain.wlm.exceptions import SessionNotFoundError
from app.domain.wlm.models import (
    ApiClassification,
    ApiMetric,
    ApiWorkload,
    WlmResult,
    WlmStatus,
    WlmSummary,
)

_logger = logging.getLogger(__name__)


@dataclass
class SessionData:
    session_id: str
    metrics: list[ApiMetric] | None = None
    dependency_map: dict[str, list[str]] | None = None
    wlm_result: WlmResult | None = None
    excel_bytes: bytes | None = None


class SessionStore:
    def __init__(self, storage_dir: str) -> None:
        self._storage_dir = Path(storage_dir)
        self._sessions: dict[str, SessionData] = {}
        self._load_from_disk()

    def _load_from_disk(self) -> None:
        if not self._storage_dir.exists():
            return
        for path in sorted(self._storage_dir.glob("*.json")):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    session = self._session_data_from_dict(data)
                    self._sessions[session.session_id] = session
            except (json.JSONDecodeError, OSError, ValueError):
                _logger.warning("Skipping corrupt session file: %s", path.name)

    def _persist_session(self, session_id: str) -> None:
        # persistence failures must never crash the API
        try:
            self._storage_dir.mkdir(parents=True, exist_ok=True)
            session = self._sessions.get(session_id)
            if session is None:
                return
            file_path = self._storage_dir / f"{session_id}.json"
            tmp_path = file_path.with_suffix(".json.tmp")
            payload_text = json.dumps(self._session_data_to_dict(session), indent=2)
            tmp_path.write_text(payload_text, encoding="utf-8")
            try:
                tmp_path.replace(file_path)
            except OSError:
                file_path.write_text(payload_text, encoding="utf-8")
                tmp_path.unlink(missing_ok=True)
        except Exception:
            _logger.exception(
                "Session persistence failed for %s; data remains in memory only.",
                session_id,
            )

    @staticmethod
    def _session_data_to_dict(session: SessionData) -> dict[str, object]:
        result: dict[str, object] = {
            "session_id": session.session_id,
            "metrics": [
                {"name": m.name, "total_count": m.total_count}
                for m in (session.metrics or [])
            ],
            "dependency_map": session.dependency_map or {},
            "excel_bytes_base64": (
                base64.b64encode(session.excel_bytes).decode("utf-8")
                if session.excel_bytes
                else None
            ),
            "wlm_result": None,
        }
        if session.wlm_result is not None:
            result["wlm_result"] = {
                "status": session.wlm_result.status.value,
                "generated_at": session.wlm_result.generated_at.isoformat(),
                "summary": {
                    "total_apis": session.wlm_result.summary.total_apis,
                    "entry_api_count": session.wlm_result.summary.entry_api_count,
                    "internal_api_count": session.wlm_result.summary.internal_api_count,
                    "mixed_api_count": session.wlm_result.summary.mixed_api_count,
                    "total_observed_requests": (
                        session.wlm_result.summary.total_observed_requests
                    ),
                    "total_internal_workload": (
                        session.wlm_result.summary.total_internal_workload
                    ),
                    "total_external_workload": (
                        session.wlm_result.summary.total_external_workload
                    ),
                    "workload_amplification": (
                        session.wlm_result.summary.workload_amplification
                    ),
                },
                "apis": [
                    {
                        "name": api.name,
                        "total": api.total,
                        "internal": api.internal,
                        "external": api.external,
                        "parents": api.parents,
                        "children": api.children,
                        "classification": (
                            api.classification.value if api.classification else None
                        ),
                    }
                    for api in session.wlm_result.apis
                ],
            }
        return result

    @staticmethod
    def _session_data_from_dict(data: dict[str, object]) -> SessionData:
        sid = str(data.get("session_id", ""))
        metrics_raw = data.get("metrics", [])
        metrics = [
            ApiMetric(name=str(m["name"]), total_count=int(m["total_count"]))
            for m in metrics_raw
            if isinstance(m, dict) and "name" in m and "total_count" in m
        ]
        dep_raw = data.get("dependency_map", {})
        dependency_map = (
            {
                str(parent): [str(child) for child in children]
                for parent, children in dep_raw.items()
                if isinstance(children, list)
            }
            if isinstance(dep_raw, dict)
            else {}
        )
        excel_b64 = data.get("excel_bytes_base64")
        excel_bytes = (
            base64.b64decode(excel_b64)
            if isinstance(excel_b64, str) and excel_b64
            else None
        )

        wlm_result: WlmResult | None = None
        result_raw = data.get("wlm_result")
        if isinstance(result_raw, dict):
            summary_raw = result_raw.get("summary", {})
            apis_raw = result_raw.get("apis", [])
            if isinstance(summary_raw, dict) and isinstance(apis_raw, list):
                summary = WlmSummary(
                    total_apis=int(summary_raw.get("total_apis", 0)),
                    entry_api_count=int(summary_raw.get("entry_api_count", 0)),
                    internal_api_count=int(summary_raw.get("internal_api_count", 0)),
                    mixed_api_count=int(summary_raw.get("mixed_api_count", 0)),
                    total_observed_requests=int(
                        summary_raw.get("total_observed_requests", 0)
                    ),
                    total_internal_workload=int(
                        summary_raw.get("total_internal_workload", 0)
                    ),
                    total_external_workload=int(
                        summary_raw.get("total_external_workload", 0)
                    ),
                    workload_amplification=float(
                        summary_raw.get("workload_amplification", 0.0)
                    ),
                )
                apis = [
                    ApiWorkload(
                        name=str(a.get("name", "")),
                        total=int(a.get("total", 0)),
                        internal=int(a.get("internal", 0)),
                        external=int(a.get("external", 0)),
                        parents=[str(p) for p in a.get("parents", [])],
                        children=[str(c) for c in a.get("children", [])],
                        classification=(
                            ApiClassification(str(a.get("classification")))
                            if a.get("classification")
                            else None
                        ),
                    )
                    for a in apis_raw
                    if isinstance(a, dict)
                ]
                generated_at_raw = str(result_raw.get("generated_at", ""))
                status_raw = str(result_raw.get("status", WlmStatus.VALID.value))
                wlm_result = WlmResult(
                    apis=apis,
                    summary=summary,
                    generated_at=datetime.fromisoformat(generated_at_raw),
                    status=WlmStatus(status_raw),
                    validation_errors=[],
                )

        return SessionData(
            session_id=sid,
            metrics=metrics or None,
            dependency_map=dependency_map or None,
            wlm_result=wlm_result,
            excel_bytes=excel_bytes,
        )

    def create_session(self) -> str:
        session_id = str(uuid.uuid4())
        self._sessions[session_id] = SessionData(session_id=session_id)
        self._persist_session(session_id)
        return session_id

    def get(self, session_id: str) -> SessionData:
        session = self._sessions.get(session_id)
        if session is None:
            raise SessionNotFoundError(session_id)
        return session

    def set_metrics(self, session_id: str, metrics: list[ApiMetric]) -> None:
        self.get(session_id).metrics = metrics
        self._persist_session(session_id)

    def set_dependency_map(
        self, session_id: str, dependency_map: dict[str, list[str]]
    ) -> None:
        self.get(session_id).dependency_map = dependency_map
        self._persist_session(session_id)

    def set_result(
        self, session_id: str, result: WlmResult, excel_bytes: bytes
    ) -> None:
        session = self.get(session_id)
        session.wlm_result = result
        session.excel_bytes = excel_bytes
        self._persist_session(session_id)

    def list_generated_sessions(self) -> list[SessionData]:
        generated = [s for s in self._sessions.values() if s.wlm_result is not None]
        return sorted(
            generated,
            key=lambda s: s.wlm_result.generated_at if s.wlm_result else datetime.min,
            reverse=True,
        )
