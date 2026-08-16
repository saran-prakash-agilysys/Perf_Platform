class WlmDomainError(Exception):
    pass


class InputParsingError(WlmDomainError):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class MetricsValidationError(WlmDomainError):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class UnknownApiError(WlmDomainError):
    def __init__(self, api_name: str) -> None:
        super().__init__(
            f"Dependency mapping references '{api_name}' "
            "which does not exist in production metrics."
        )
        self.api_name = api_name


class WorkloadOverflowError(WlmDomainError):
    def __init__(self, api: str, total: int, candidate_internal: int) -> None:
        super().__init__(
            f"Calculated internal traffic ({candidate_internal}) exceeds observed "
            f"total ({total}) for API '{api}'."
        )
        self.api = api
        self.total = total
        self.candidate_internal = candidate_internal


class WlmConsistencyError(WlmDomainError):
    def __init__(self, api: str, total: int, internal: int, external: int) -> None:
        super().__init__(
            f"Total != Internal + External for API '{api}': "
            f"{total} != {internal} + {external}"
        )
        self.api = api
        self.total = total
        self.internal = internal
        self.external = external


class SessionNotFoundError(WlmDomainError):
    def __init__(self, session_id: str) -> None:
        super().__init__(f"Session '{session_id}' not found.")
        self.session_id = session_id


class SessionStateError(WlmDomainError):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message
