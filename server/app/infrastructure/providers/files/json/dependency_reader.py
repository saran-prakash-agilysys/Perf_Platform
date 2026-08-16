import json

from app.domain.wlm.exceptions import InputParsingError
from app.utils.normalizer import normalize_api_name


class DependencyJsonReader:
    def read(self, json_bytes: bytes) -> dict[str, list[str]]:
        if not json_bytes:
            raise InputParsingError("Dependency file is empty.")
        stripped = json_bytes.strip()
        if not stripped.startswith(b"{"):
            start = stripped[:30].decode("utf-8", errors="replace")
            raise InputParsingError(
                "Dependency file must be a JSON object like {\"API A\": [\"API B\"]}. "
                f"Received content starting with: '{start}'."
            )
        try:
            data: object = json.loads(json_bytes)
        except json.JSONDecodeError as exc:
            raise InputParsingError(f"Failed to parse dependency JSON: {exc}") from exc

        if not isinstance(data, dict):
            raise InputParsingError("Dependency JSON must be a top-level object (dict).")

        normalized: dict[str, list[str]] = {}
        for parent, children in data.items():
            if not isinstance(parent, str):
                raise InputParsingError("Dependency JSON keys must be API name strings.")
            if not isinstance(children, list):
                raise InputParsingError(
                    f"Dependencies for '{parent}' must be a list of API name strings."
                )
            norm_parent = normalize_api_name(parent)
            norm_children: list[str] = []
            for child in children:
                if not isinstance(child, str):
                    raise InputParsingError(
                        f"All child API names under '{parent}' must be strings."
                    )
                norm_children.append(normalize_api_name(child))
            normalized[norm_parent] = norm_children

        return normalized
