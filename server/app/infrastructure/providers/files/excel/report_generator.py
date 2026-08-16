import io

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from app.domain.wlm.models import WlmResult

# Header background: dark blue-grey
_HDR_FILL = PatternFill("solid", fgColor="1F3864")
_HDR_FONT = Font(bold=True, color="FFFFFF", size=11)
_HDR_ALIGN = Alignment(horizontal="center", vertical="center")

# Summary label style
_LBL_FONT = Font(bold=True, size=10)
_LBL_FILL = PatternFill("solid", fgColor="D9E1F2")

# Alternating row fills
_ROW_FILL_ODD = PatternFill("solid", fgColor="FFFFFF")
_ROW_FILL_EVEN = PatternFill("solid", fgColor="EEF2F7")

_THIN = Side(style="thin", color="B0B8C8")
_BORDER = Border(left=_THIN, right=_THIN, top=_THIN, bottom=_THIN)

_DATA_ALIGN_LEFT = Alignment(horizontal="left", vertical="center")
_DATA_ALIGN_RIGHT = Alignment(horizontal="right", vertical="center")

_COLUMNS = ["API Name", "Total", "Internal", "External"]
_COL_WIDTHS = [38, 12, 12, 12]


class ExcelReportGenerator:
    def generate(self, result: WlmResult) -> bytes:
        wb = Workbook()
        ws = wb.active
        ws.title = "WLM Report"  # type: ignore[union-attr]
        ws.sheet_view.showGridLines = False  # type: ignore[union-attr]

        # --- Header row (row 1) ---
        for col_idx, (header, width) in enumerate(
            zip(_COLUMNS, _COL_WIDTHS, strict=True), start=1
        ):
            cell = ws.cell(row=1, column=col_idx, value=header)  # type: ignore[union-attr]
            cell.font = _HDR_FONT
            cell.fill = _HDR_FILL
            cell.alignment = _HDR_ALIGN
            cell.border = _BORDER
            ws.column_dimensions[  # type: ignore[union-attr]
                get_column_letter(col_idx)
            ].width = width
        ws.row_dimensions[1].height = 22  # type: ignore[union-attr]

        # --- Data rows ---
        for row_idx, api in enumerate(result.apis, start=2):
            fill = _ROW_FILL_ODD if row_idx % 2 == 0 else _ROW_FILL_EVEN
            values = [api.name, api.total, api.internal, api.external]
            for col_idx, value in enumerate(values, start=1):
                cell = ws.cell(row=row_idx, column=col_idx, value=value)  # type: ignore[union-attr]
                cell.fill = fill
                cell.border = _BORDER
                cell.alignment = (
                    _DATA_ALIGN_LEFT if col_idx == 1 else _DATA_ALIGN_RIGHT
                )
            ws.row_dimensions[row_idx].height = 18  # type: ignore[union-attr]

        # --- Gap row then Summary section ---
        gap_row = len(result.apis) + 2
        summary_start = gap_row + 1

        # "SUMMARY" heading cell
        heading = ws.cell(  # type: ignore[union-attr]
            row=summary_start, column=1, value="SUMMARY"
        )
        heading.font = Font(bold=True, size=11, color="1F3864")
        ws.row_dimensions[summary_start].height = 20  # type: ignore[union-attr]

        s = result.summary
        summary_rows = [
            ("Total APIs", s.total_apis),
            ("Entry APIs", s.entry_api_count),
            ("Internal APIs", s.internal_api_count),
            ("Mixed APIs", s.mixed_api_count),
            ("Total Observed Requests", s.total_observed_requests),
            ("Total Internal Workload", s.total_internal_workload),
            ("Total External Workload", s.total_external_workload),
            ("Workload Amplification", round(s.workload_amplification, 4)),
            ("Generated At", result.generated_at.strftime("%Y-%m-%d %H:%M:%S UTC")),
        ]
        for offset, (label, value) in enumerate(summary_rows, start=1):
            row = summary_start + offset
            lbl_cell = ws.cell(row=row, column=1, value=label)  # type: ignore[union-attr]
            lbl_cell.font = _LBL_FONT
            lbl_cell.fill = _LBL_FILL
            lbl_cell.border = _BORDER
            lbl_cell.alignment = _DATA_ALIGN_LEFT
            val_cell = ws.cell(row=row, column=2, value=value)  # type: ignore[union-attr]
            val_cell.border = _BORDER
            val_cell.alignment = _DATA_ALIGN_RIGHT
            ws.row_dimensions[row].height = 17  # type: ignore[union-attr]

        # Freeze the header row
        ws.freeze_panes = ws["A2"]  # type: ignore[union-attr]

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        return buffer.getvalue()

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        return buffer.getvalue()
