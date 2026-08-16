from app.core.config import settings
from app.infrastructure.providers.files.excel.metrics_reader import ExcelMetricsReader
from app.infrastructure.providers.files.excel.report_generator import ExcelReportGenerator
from app.infrastructure.providers.files.json.dependency_reader import DependencyJsonReader
from app.infrastructure.session.session_store import SessionStore
from app.services.wlm.orchestrator import WlmOrchestrator

# Process-lifetime singleton — consistent with the TDD's single-user, in-memory session model.
_session_store = SessionStore(settings.session_store_dir)
_report_generator = ExcelReportGenerator()
_excel_reader = ExcelMetricsReader()
_json_reader = DependencyJsonReader()


def get_session_store() -> SessionStore:
    return _session_store


def get_orchestrator() -> WlmOrchestrator:
    return WlmOrchestrator(
        session_store=_session_store,
        report_generator=_report_generator,
    )


def get_excel_metrics_reader() -> ExcelMetricsReader:
    return _excel_reader


def get_dependency_json_reader() -> DependencyJsonReader:
    return _json_reader
