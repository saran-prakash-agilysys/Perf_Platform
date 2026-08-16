from app.domain.wlm.exceptions import MetricsValidationError
from app.domain.wlm.models import ApiMetric


class MetricsValidator:
    @staticmethod
    def validate(metrics: list[ApiMetric]) -> None:
        if not metrics:
            raise MetricsValidationError("Production metrics file contains no API data.")
        seen: set[str] = set()
        for metric in metrics:
            if not metric.name:
                raise MetricsValidationError("API name cannot be empty.")
            if metric.total_count < 0:
                raise MetricsValidationError(
                    f"API '{metric.name}' has a negative total count ({metric.total_count}). "
                    "Total count must be zero or greater."
                )
            if metric.name in seen:
                raise MetricsValidationError(
                    f"Duplicate API name '{metric.name}' found in production metrics."
                )
            seen.add(metric.name)
