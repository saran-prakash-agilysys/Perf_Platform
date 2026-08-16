from app.domain.wlm.exceptions import WorkloadOverflowError
from app.domain.wlm.models import ApiMetric, ApiWorkload, DependencyGraph


class TrafficCalculationEngine:
    @staticmethod
    def calculate(
        metrics: list[ApiMetric],
        graph: DependencyGraph,
        entry_apis: set[str],
    ) -> list[ApiWorkload]:
        metric_map: dict[str, int] = {m.name: m.total_count for m in metrics}
        workloads: list[ApiWorkload] = []

        for api_name in sorted(graph.all_apis):
            total = metric_map[api_name]
            parents = graph.parents_of(api_name)
            children = graph.children_of(api_name)

            if api_name in entry_apis:
                # Entry APIs receive no traffic from other modeled APIs.
                internal = 0
                external = total
            else:
                # Each parent's observed total contributes fully to this API's internal traffic
                # (one-to-one call ratio assumed; see TDD Section 6.2).
                candidate_internal = sum(metric_map[p] for p in parents)
                if candidate_internal > total:
                    raise WorkloadOverflowError(api_name, total, candidate_internal)
                internal = candidate_internal
                external = total - internal

            workloads.append(
                ApiWorkload(
                    name=api_name,
                    total=total,
                    internal=internal,
                    external=external,
                    parents=parents,
                    children=children,
                )
            )

        return workloads
