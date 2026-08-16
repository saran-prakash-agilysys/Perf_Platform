import io

from openpyxl import load_workbook

from app.domain.wlm.exceptions import InputParsingError
from app.domain.wlm.models import ApiMetric
from app.utils.normalizer import normalize_api_name

# Magic bytes identifying a ZIP-based file (XLSX is a ZIP archive).
_XLSX_MAGIC = b"\x50\x4b\x03\x04"


class ExcelMetricsReader:
    def read(self, excel_bytes: bytes) -> list[ApiMetric]:
        if not excel_bytes[:4] == _XLSX_MAGIC:
            raise InputParsingError(
                "Uploaded file does not appear to be a valid Excel (.xlsx) file."
            )
        try:
            wb = load_workbook(
                filename=io.BytesIO(excel_bytes), read_only=True, data_only=True
            )
        except Exception as exc:
            raise InputParsingError(f"Failed to open Excel file: {exc}") from exc

        ws = wb.active
        if ws is None:
            raise InputParsingError("Excel file has no active worksheet.")

        rows = list(ws.rows)
        wb.close()

        if not rows:
            raise InputParsingError("Excel file is empty.")

        # Row 0 is the header row; data starts at row 1.
        metrics: list[ApiMetric] = []
        for row in rows[1:]:
            if len(row) < 2:
                continue
            name_cell = row[0]
            count_cell = row[1]
            if name_cell.value is None:
                continue
            name = normalize_api_name(str(name_cell.value))
            if not name:
                continue
            raw_count = count_cell.value
            if raw_count is None:
                raise InputParsingError(
                    f"API '{name}' is missing a total count value."
                )
            try:
                raw_str = str(raw_count).replace(",", "").replace(" ", "")
                if "." in raw_str:  # reject decimals — counts must be whole numbers
                    raise InputParsingError(
                        f"API '{name}' has a decimal total count '{raw_count}'. "
                        "Total count must be a whole number (integer)."
                    )
                count = int(raw_str)
            except (ValueError, TypeError) as err:
                raise InputParsingError(
                    f"API '{name}' has an invalid total count value: '{raw_count}'. "
                    "Expected a whole number."
                ) from err
            metrics.append(ApiMetric(name=name, total_count=count))

        if not metrics:
            raise InputParsingError("Excel file contains no API data rows.")

        return metrics
