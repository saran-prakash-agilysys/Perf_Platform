from app.domain.wlm.models import ApiClassification, ApiWorkload


class ApiClassifier:
    @staticmethod
    def classify(workloads: list[ApiWorkload], entry_apis: set[str]) -> list[ApiWorkload]:
        for w in workloads:
            if w.name in entry_apis:
                w.classification = ApiClassification.ENTRY
            elif w.external == 0:
                w.classification = ApiClassification.INTERNAL
            else:
                w.classification = ApiClassification.MIXED
        return workloads
