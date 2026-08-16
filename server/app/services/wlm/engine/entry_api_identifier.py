from app.domain.wlm.exceptions import MetricsValidationError
from app.domain.wlm.models import DependencyGraph


class EntryApiIdentifier:
    @staticmethod
    def identify(graph: DependencyGraph) -> set[str]:
        # Collect every API that appears as a child in any dependency relationship.
        child_apis: set[str] = set()
        for children in graph.edges.values():
            child_apis.update(children)
        entry_apis = set(graph.all_apis) - child_apis
        # Zero entry APIs means circular references make the WLM impossible to build.
        if not entry_apis and graph.all_apis:
            raise MetricsValidationError(
                "No entry APIs could be identified. The dependency mapping contains "
                "circular references — every API appears as a dependency of another. "
                "At least one API must have no incoming dependencies."
            )
        return entry_apis
