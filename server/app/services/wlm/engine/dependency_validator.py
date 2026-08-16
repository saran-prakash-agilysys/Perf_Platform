from app.domain.wlm.exceptions import MetricsValidationError, UnknownApiError
from app.domain.wlm.models import ApiMetric


class DependencyValidator:
    @staticmethod
    def validate(
        metrics: list[ApiMetric],
        dependency_map: dict[str, list[str]],
    ) -> None:
        known_apis: set[str] = {m.name for m in metrics}
        for parent, children in dependency_map.items():
            if parent not in known_apis:
                raise UnknownApiError(parent)
            for child in children:
                if child not in known_apis:
                    raise UnknownApiError(child)
                if child == parent:  # BR-08: self-reference is an invalid relationship
                    raise MetricsValidationError(
                        f"API '{parent}' declares a dependency on itself. "
                        "An API cannot call itself."
                    )
