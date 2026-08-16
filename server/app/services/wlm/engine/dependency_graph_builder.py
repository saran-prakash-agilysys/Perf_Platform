from app.domain.wlm.models import ApiMetric, DependencyGraph


class DependencyGraphBuilder:
    @staticmethod
    def build(
        metrics: list[ApiMetric],
        dependency_map: dict[str, list[str]],
    ) -> DependencyGraph:
        all_apis: set[str] = {m.name for m in metrics}
        return DependencyGraph(edges=dict(dependency_map), all_apis=all_apis)
