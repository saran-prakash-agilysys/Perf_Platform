# Workload Modelling Automation Platform

Automates the Performance Engineering Workload Modelling (WLM) process.  
Upload a **production metrics Excel file** and an **API dependency JSON file**; the platform validates, calculates, and generates a final WLM model automatically.

---

## Quick Start

```bash
cd perf_tool_server
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
```

OpenAPI docs: http://localhost:8000/docs

---

## Workflow

```
POST /api/v1/wlm/upload/metrics          # upload Excel → get session_id
POST /api/v1/wlm/upload/dependencies/{session_id}  # upload JSON
POST /api/v1/wlm/generate/{session_id}   # run analysis
GET  /api/v1/wlm/result/{session_id}     # JSON result
GET  /api/v1/wlm/result/{session_id}/excel  # Excel download
GET  /api/v1/wlm/health
```

---

## Input Formats

**Excel** — two columns, first row is header:

| API Name | Total Count |
|---|---|
| Search Reservation | 1000 |

**JSON** — parent → children dependency map:

```json
{
  "Search Reservation": ["Get Guest Details", "Check Room Availability"],
  "Check-In": ["Assign Room", "Generate Invoice"]
}
```

---

## Core Business Rule

```
TOTAL = INTERNAL + EXTERNAL   (enforced for every API; violations are rejected)
```

---

## Configuration

Copy `.env.example` to `.env` and adjust:

| Variable | Default | Description |
|---|---|---|
| `WLM_APP_NAME` | `WLM Automation Platform` | Application name |
| `WLM_LOG_LEVEL` | `INFO` | Logging level |
| `WLM_MAX_UPLOAD_SIZE_MB` | `10` | Max file upload size |

---

## Running Tests

```bash
python -m pytest tests/ -v
```

```bash
python -m ruff check app/ tests/
```

---

## Architecture

```
API Layer (FastAPI routes)
    ↓
Input Adapters (ExcelMetricsReader, DependencyJsonReader)
    ↓  normalized domain objects
Domain Engine (pure Python, no I/O)
  ├── MetricsValidator
  ├── DependencyValidator
  ├── DependencyGraphBuilder
  ├── EntryApiIdentifier
  ├── TrafficCalculationEngine
  ├── WlmConsistencyValidator
  ├── ApiClassifier
  ├── MetricsAggregator
  └── WlmResultBuilder
    ↓  WlmResult
Output Adapters (ExcelReportGenerator, JSON serialization)
```

Session state is held in-memory for the lifetime of the process (V1 — no database).

---

## Important Note on Traffic Calculation

Internal traffic for a non-entry API is computed as:

```
candidate_internal(C) = Σ total(parent_i)
```

This assumes each parent call invokes each declared dependency once.  
If `candidate_internal > total`, the WLM is **rejected** — the discrepancy surfaces as a validation error rather than being silently corrected.  
This formula should be validated against real production call ratios before go-live (see TDD Section 6.2).
