from app.domain.wlm.exceptions import WlmConsistencyError
from app.domain.wlm.models import ApiWorkload


class WlmConsistencyValidator:
    @staticmethod
    def validate(workloads: list[ApiWorkload]) -> None:
        for w in workloads:
            if w.internal < 0:  # BR-02
                raise WlmConsistencyError(w.name, w.total, w.internal, w.external)
            if w.external < 0:  # BR-03
                raise WlmConsistencyError(w.name, w.total, w.internal, w.external)
            if w.internal > w.total:  # BR-04
                raise WlmConsistencyError(w.name, w.total, w.internal, w.external)
            if w.external > w.total:  # BR-05
                raise WlmConsistencyError(w.name, w.total, w.internal, w.external)
            if w.total != w.internal + w.external:  # BR-06
                raise WlmConsistencyError(w.name, w.total, w.internal, w.external)
