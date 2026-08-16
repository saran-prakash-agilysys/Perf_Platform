"""Shared test fixtures."""
import io

from openpyxl import Workbook


def make_excel_bytes(rows: list[tuple[str, int]]) -> bytes:
    """Build a minimal valid metrics Excel workbook in memory."""
    wb = Workbook()
    ws = wb.active
    ws.append(["API Name", "Total Count"])  # type: ignore[union-attr]
    for name, count in rows:
        ws.append([name, count])  # type: ignore[union-attr]
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.getvalue()


def make_dependency_json(data: dict) -> bytes:
    import json
    return json.dumps(data).encode()
