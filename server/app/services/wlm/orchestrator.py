import logging

from app.domain.wlm.exceptions import SessionStateError
from app.domain.wlm.models import WlmResult
from app.infrastructure.providers.files.excel.report_generator import ExcelReportGenerator
from app.infrastructure.session.session_store import SessionStore
from app.services.wlm.engine.api_classifier import ApiClassifier
from app.services.wlm.engine.dependency_graph_builder import DependencyGraphBuilder
from app.services.wlm.engine.dependency_validator import DependencyValidator
from app.services.wlm.engine.entry_api_identifier import EntryApiIdentifier
from app.services.wlm.engine.metrics_aggregator import MetricsAggregator
from app.services.wlm.engine.metrics_validator import MetricsValidator
from app.services.wlm.engine.traffic_calculation_engine import TrafficCalculationEngine
from app.services.wlm.engine.wlm_consistency_validator import WlmConsistencyValidator
from app.services.wlm.engine.wlm_result_builder import WlmResultBuilder

_logger = logging.getLogger(__name__)


class WlmOrchestrator:
    def __init__(
        self,
        session_store: SessionStore,
        report_generator: ExcelReportGenerator,
    ) -> None:
        self._session_store = session_store
        self._report_generator = report_generator

    def generate(self, session_id: str) -> WlmResult:
        session = self._session_store.get(session_id)

        if session.metrics is None:
            raise SessionStateError(
                "Production metrics have not been uploaded for this session. "
                "Upload metrics first via POST /wlm/upload/metrics."
            )
        if session.dependency_map is None:
            raise SessionStateError(
                "API dependencies have not been uploaded for this session. "
                f"Upload dependencies via POST /wlm/upload/dependencies/{session_id}."
            )

        metrics = session.metrics
        dependency_map = session.dependency_map

        _logger.info("Starting WLM generation for session '%s'.", session_id)

        # --- Validation ---
        MetricsValidator.validate(metrics)
        DependencyValidator.validate(metrics, dependency_map)

        # --- Graph analysis ---
        graph = DependencyGraphBuilder.build(metrics, dependency_map)
        entry_apis = EntryApiIdentifier.identify(graph)
        _logger.debug(
            "Session '%s': identified %d entry API(s).", session_id, len(entry_apis)
        )

        # --- Traffic calculation ---
        workloads = TrafficCalculationEngine.calculate(metrics, graph, entry_apis)

        # --- Consistency check (safety gate before classification) ---
        WlmConsistencyValidator.validate(workloads)

        # --- Classification and aggregation ---
        classified = ApiClassifier.classify(workloads, entry_apis)
        summary = MetricsAggregator.aggregate(classified)
        result = WlmResultBuilder.build(classified, summary)

        # --- Output generation ---
        excel_bytes = self._report_generator.generate(result)
        self._session_store.set_result(session_id, result, excel_bytes)

        _logger.info(
            "WLM generation complete for session '%s': %d APIs, status=%s.",
            session_id,
            summary.total_apis,
            result.status.value,
        )
        return result
