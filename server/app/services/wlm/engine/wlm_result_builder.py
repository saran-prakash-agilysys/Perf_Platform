from datetime import UTC, datetime

from app.domain.wlm.models import ApiWorkload, WlmResult, WlmStatus, WlmSummary


class WlmResultBuilder:
    @staticmethod
    def build(workloads: list[ApiWorkload], summary: WlmSummary) -> WlmResult:
        return WlmResult(
            apis=workloads,
            summary=summary,
            generated_at=datetime.now(tz=UTC),
            status=WlmStatus.VALID,
            validation_errors=[],
        )
