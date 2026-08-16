from app.domain.wlm.models import ApiClassification, ApiWorkload, WlmSummary


class MetricsAggregator:
    @staticmethod
    def aggregate(workloads: list[ApiWorkload]) -> WlmSummary:
        total_internal = sum(w.internal for w in workloads)
        total_external = sum(w.external for w in workloads)
        # Amplification = internal / external; 0.0 when no external traffic exists.
        amplification = total_internal / total_external if total_external > 0 else 0.0

        return WlmSummary(
            total_apis=len(workloads),
            entry_api_count=sum(
                1 for w in workloads if w.classification == ApiClassification.ENTRY
            ),
            internal_api_count=sum(
                1 for w in workloads if w.classification == ApiClassification.INTERNAL
            ),
            mixed_api_count=sum(
                1 for w in workloads if w.classification == ApiClassification.MIXED
            ),
            total_observed_requests=sum(w.total for w in workloads),
            total_internal_workload=total_internal,
            total_external_workload=total_external,
            workload_amplification=amplification,
        )
