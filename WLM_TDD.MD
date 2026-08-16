# Technical Design Document (TDD)

## Workload Modelling Automation Platform — V1.2

**Version:** 1.2 **Status:** Draft **Derived From:** Workload Modelling Automation Platform — BRD v1.2 **Primary Stakeholder:** Performance Engineering Team **Target Runtime:** Python / FastAPI

## 1. Purpose

This document translates the Business Requirements Document (BRD) into a concrete technical design: system architecture, component responsibilities, data models, core algorithms, API contracts, and error-handling behavior for V1 of the Workload Modelling (WLM) Automation Platform.

Every design decision below traces back to a BRD business rule or requirement. Where the BRD leaves an implementation detail open (notably, how internal traffic is numerically derived), this document proposes a concrete, testable approach and flags it explicitly as an assumption for stakeholder sign-off.

## 2. Design Goals (Mapped to BRD Requirements)

| **Design Goal** | **Traces To** |
| --- | --- |
| Strict enforcement of Total = Internal + External at every stage | BR-06, Section 11, FR-08, FR-09 |
| Reject rather than silently correct invalid data | NFR-02, BR-09, SC-04 |
| Business logic isolated from I/O (Excel/JSON parsing, HTTP) | NFR-05 |
| Pluggable input sources for future automation | NFR-06 |
| Deterministic, rule-consistent calculation | NFR-01, BG-03 |
| Reusable across multiple applications/products | NFR-04, SC-06 |
| Minutes-scale processing | NFR-03, BG-02 |

## 3. High-Level Architecture

The system is designed in four layers, with strict one-directional dependency (outer layers depend on inner layers, never the reverse). This directly satisfies NFR-05 (separation of business logic from file/API handling) and NFR-06 (extensibility of the input layer).

```
┌──────────────────────────────────────────────────────┐
│ Layer 1: API / Presentation Layer (FastAPI)           │
│ - Upload endpoints, orchestration, response formatting│
└──────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────┐
│ Layer 2: Input Adapter Layer                          │
│ - ExcelMetricsReader, DependencyJsonReader             │
│ - Future: APM adapter, tracing adapter (NFR-06)        │
└──────────────────────────────────────────────────────┘
                          │ → normalized domain objects
                          ▼
┌──────────────────────────────────────────────────────┐
│ Layer 3: Domain / Business Logic Layer (pure Python,   │
│ no I/O, no framework dependencies)                     │
│ - Validation Engine                                    │
│ - Dependency Graph Builder                             │
│ - Entry API Identifier                                 │
│ - Traffic Calculation Engine                           │
│ - WLM Consistency Validator                             │
│ - Classification Engine                                 │
│ - Metrics Aggregator                                    │
└──────────────────────────────────────────────────────┘
                          │ → WLMResult domain object
                          ▼
┌──────────────────────────────────────────────────────┐
│ Layer 4: Output Adapter Layer                          │
│ - JSON serializer, Excel report generator               │
└──────────────────────────────────────────────────────┘
```

The Domain Layer has zero knowledge of FastAPI, Excel, or JSON — it operates only on plain Python domain objects. This is the core enabler of NFR-04 (reusability across products) and NFR-06 (future automated input sources plug into Layer 2 without touching Layer 3).

## 4. Component Breakdown

### 4.1 API Layer

| **Component** | **Responsibility** |
| --- | --- |
| UploadController | Accepts multipart upload of metrics Excel + dependency JSON (FR-01, FR-02) |
| WLMOrchestrator | Coordinates the pipeline: read → validate → analyze → generate → respond |
| FastAPI Exception Handlers (core/exceptions.py) | Maps domain exceptions to HTTP status codes and API error payloads |

### 4.2 Input Adapter Layer

| **Component** | **Responsibility** |
| --- | --- |
| ExcelMetricsReader | Parses the metrics Excel into a list of ApiMetric(name, total_count) |
| DependencyJsonReader | Parses the dependency JSON into a raw {parent: \[children\]} map |
| InputNormalizer | Trims/validates API name consistency (case, whitespace) before handoff to domain layer |

### 4.3 Domain Layer

| **Component** | **Responsibility** | **Traces To** |
| --- | --- | --- |
| MetricsValidator | Confirms API names are non-empty, counts are non-negative integers | FR-03 |
| DependencyValidator | Confirms every API referenced in dependencies exists in metrics | FR-04, BR-07, BR-08 |
| DependencyGraphBuilder | Builds an in-memory directed graph (parent → children) | Section 10 |
| EntryApiIdentifier | Finds all APIs with no incoming edge (never appear as a child) | FR-05, BR-10, Section 18 |
| TrafficCalculationEngine | Computes internal and external per API | FR-06, FR-07 |
| WlmConsistencyValidator | Enforces the five invariants of Section 15 for every API | FR-08, FR-09, Section 15 |
| ApiClassifier | Labels each API as Entry / Internal / Mixed | FR-10, Section 19 |
| MetricsAggregator | Computes summary statistics (Section 20) | FR-11 (summary portion) |
| WlmResultBuilder | Assembles the final WLMResult object | FR-11 |

### 4.4 Output Adapter Layer

| **Component** | **Responsibility** |
| --- | --- |
| JsonResultSerializer | Produces the structured JSON analysis result |
| ExcelReportGenerator | Produces the Excel WLM output matching Section 21's table shape |

## 5. Domain Model

```
ApiMetric
- name: str
- total_count: int

DependencyGraph
- edges: dict[str, list[str]]  # parent -> children
- all_apis: set[str]

ApiWorkload
- name: str
- total: int
- internal: int
- external: int
- classification: Enum[ENTRY, INTERNAL, MIXED]
- parents: list[str]   # APIs that call this one
- children: list[str]  # APIs this one calls

WlmSummary
- total_apis: int
- entry_api_count: int
- internal_api_count: int
- mixed_api_count: int
- total_observed_requests: int
- total_internal_workload: int
- total_external_workload: int
- workload_amplification: float  # Section 20

WLMResult
- apis: list[ApiWorkload]
- summary: WlmSummary
- generated_at: datetime
- status: Enum[VALID, REJECTED]
- validation_errors: list[ValidationError]  # populated only if REJECTED
```

## 6. Core Algorithms

### 6.1 Entry API Identification (FR-05)

Deterministic and independent of traffic values — purely a graph-structure computation.

```
entry_apis = all_apis - { every API that appears in any dependency's child list }
```

An API with zero incoming edges is an Entry API by definition (Section 18). This runs before any traffic calculation.

### 6.2 Traffic Calculation Engine (FR-06, FR-07) — Design Decision Flagged for Stakeholder Review

The BRD is explicit that **Total is always the observed production ground truth** (Section 13, BR-01), and that the dependency graph alone is *not* proof of exact call volume between two APIs (Section 13). The BRD does **not** specify the numeric formula for splitting a non-entry API's Total into Internal and External. This is the one area where V1 needs an explicit, agreed algorithm. Proposed approach:

**Step 1 — Entry APIs:** internal = 0, external = total (an Entry API by definition receives no traffic from another modeled API).

**Step 2 — Non-entry APIs:** For an API C with parents P1...Pn (APIs whose dependency list includes C), the *candidate* internal contribution from each parent is that parent's own **total observed traffic**, since each parent call is assumed (in absence of finer-grained tracing) to invoke each of its declared dependencies once:

```
candidate_internal(C) = Σ total(Pi) for each parent Pi of C
```

**Step 3 — Validate candidate against observed Total (BR-04, BR-09).** V1 behavior:

- If candidate_internal(C) &gt; total(C): the engine does **not** silently apply the cap. It raises `WorkloadOverflowError` and the WLM generation halts (BR-09, FR-09). This preserves the BRD's core mandate: *"the application must report a WLM validation failure instead of changing External to zero or accepting an inconsistent result"* — generalized here to any inconsistent internal/total relationship, not only the external-zeroing case explicitly called out.
- If candidate_internal(C) &lt;= total(C): proceed normally; Total = Internal + External holds by construction.

**Open question for Performance Engineering sign-off:** the "each parent call invokes each dependency once" assumption (Step 2) is the simplest model consistent with the BRD's sample data (Section 21) but should be confirmed against real production ratios before V1 sign-off. If parent→child call ratios are known to differ (e.g., a parent calls a dependency conditionally, or multiple times), the formula in Step 2 should be parameterized accordingly. This engine is deliberately isolated in TrafficCalculationEngine as a single, swappable component so the formula can change without touching validation, classification, or output logic.

### 6.3 WLM Consistency Validation (FR-08, FR-09, Section 15)

Run per-API, after traffic calculation, before classification:

```
for each api in apis:
    assert api.internal >= 0                          # BR-02
    assert api.external >= 0                          # BR-03
    assert api.internal <= api.total                  # BR-04
    assert api.external <= api.total                  # BR-05
    assert api.total == api.internal + api.external   # BR-06
```

Any failure raises a domain exception and the entire WLM generation is aborted — no partial or "best effort" WLM is ever returned (NFR-02, BR-09).

### 6.4 Classification (FR-10, Section 19)

```
if api in entry_apis: classification = ENTRY
elif api.external == 0: classification = INTERNAL
elif api.internal > 0 and api.external > 0: classification = MIXED
```

### 6.5 Summary Metrics (Section 20)

```
total_apis = count(all_apis)
entry_api_count = count(ENTRY)
internal_api_count = count(INTERNAL)
mixed_api_count = count(MIXED)
total_observed_requests = Σ total(api)
total_internal_workload = Σ internal(api)
total_external_workload = Σ external(api)
workload_amplification = total_internal_workload / total_external_workload
```

**Open question:** the BRD (Section 20) does not define "workload amplification" numerically beyond "the relationship between internal and external workload." The ratio above is the most natural reading and should be confirmed with Performance Engineering.

## 7. Validated Processing Flow (maps directly to BRD Section 22)

```
POST /api/v1/wlm/upload/metrics
    │
    ▼
[Input Adapter] Parse Excel → List[ApiMetric]
[SessionStore] create_session + set_metrics
    │
    ▼
POST /api/v1/wlm/upload/dependencies/{session_id}
    │
    ▼
[Input Adapter] Parse JSON → raw dependency map
[SessionStore] set_dependency_map
    │
    ▼
POST /api/v1/wlm/generate/{session_id}
    │
    ▼
[Domain] MetricsValidator.validate()      --fail--> 400 + METRICS_VALIDATION_ERROR
[Domain] DependencyValidator.validate()   --fail--> 400 + UNKNOWN_API_ERROR / METRICS_VALIDATION_ERROR
    │ pass
    ▼
[Domain] DependencyGraphBuilder.build()
[Domain] EntryApiIdentifier.identify()
    │
    ▼
[Domain] TrafficCalculationEngine.calculate()  --fail--> 422 + WLM_VALIDATION_FAILED
    │ pass
    ▼
[Domain] WlmConsistencyValidator.validate()    --fail--> 422 + WLM_VALIDATION_FAILED
    │ pass
    ▼
[Domain] ApiClassifier.classify()
[Domain] MetricsAggregator.aggregate()
[Domain] WlmResultBuilder.build() → WLMResult(status=VALID)
    │
    ▼
[Output Adapter] JsonResultSerializer / ExcelReportGenerator
    │
    ▼
200 OK { result_payload }
```

No response is ever returned with status=VALID unless every API has passed the Section 15 checks in full (SC-04).

## 8. API Design (FastAPI)

| **Endpoint** | **Method** | **Purpose** |
| --- | --- | --- |
| /api/v1/wlm/upload/metrics | POST | Upload production metrics Excel (FR-01) — creates and returns a new session_id |
| /api/v1/wlm/upload/dependencies/{session_id} | POST | Upload dependency JSON for an existing session (FR-02) |
| /api/v1/wlm/generate/{session_id} | POST | Run full validation + analysis + generation pipeline (FR-03–FR-13) |
| /api/v1/wlm/result/{session_id} | GET | Retrieve JSON result for a completed session |
| /api/v1/wlm/result/{session_id}/excel | GET | Download the generated WLM Excel report |
| /api/v1/wlm/sessions | GET | List all successfully generated sessions, newest-first (FR-18) |
| /api/v1/wlm/health | GET | Application liveness check |

**Design note:** upload and generate are split into separate calls to let the UI show validation errors from each file independently. In the current implementation, uploading metrics always creates a new session_id, so dependencies must be uploaded for that session before generation.

### Sample success response (GET /api/v1/wlm/result/{session_id})

```json
{
  "status": "VALID",
    "session_id": "3eba1da3-37c9-4a42-98f8-c0c2fc31a296",
  "summary": {
    "total_apis": 8,
    "entry_api_count": 3,
    "internal_api_count": 2,
    "mixed_api_count": 3,
    "total_observed_requests": 2380,
    "total_internal_workload": 730,
    "total_external_workload": 1650,
    "workload_amplification": 0.44
  },
  "apis": [
    {
      "name": "Get Guest Details",
      "total": 500,
      "internal": 300,
      "external": 200,
            "classification": "MIXED",
            "parents": ["Search Reservation", "Check-In"],
            "children": []
    }
  ]
}
```

### Sample error response (Section 26 — "Total Mismatch")

```json
{
  "status": "REJECTED",
  "error_type": "WLM_VALIDATION_FAILED",
  "api": "Update Reservation",
  "total": 80,
  "internal": 50,
  "external": 40,
  "expected": "80 = 50 + 40",
  "actual": "80 != 90",
  "message": "Internal + External does not equal observed Total."
}
```

### Sample response (GET /api/v1/wlm/sessions)

```json
{
  "sessions": [
    {
      "session_id": "3eba1da3-37c9-4a42-98f8-c0c2fc31a296",
      "status": "VALID",
      "generated_at": "2026-08-14T10:25:00.000000+00:00",
      "summary": {
        "total_apis": 8,
        "entry_api_count": 3,
        "internal_api_count": 3,
        "mixed_api_count": 2,
        "total_observed_requests": 3140,
        "total_internal_workload": 2140,
        "total_external_workload": 1000,
        "workload_amplification": 2.14
      }
    }
  ]
}
```

## 9. Error Handling Design

| **Business Scenario (BRD §26)** | **Domain Exception** | **HTTP Status** |
| --- | --- | --- |
| Session not found | SessionNotFoundError | 404 |
| Session missing required upload/result state | SessionStateError | 422 |
| Dependency references an API absent from metrics | UnknownApiError | 400 |
| Self-reference, duplicate API name, no entry APIs, negative count | MetricsValidationError | 400 |
| Calculated Internal exceeds observed Total | WorkloadOverflowError | 422 |
| Total ≠ Internal + External | WlmConsistencyError | 422 |
| Malformed Excel/JSON (structural, not business) | InputParsingError | 400 |

**Error payload note:** the implementation currently uses two response envelopes:

- WLM business-validation errors use `{ "status": "REJECTED", "error_type": ..., ... }`.
- Input/session/metrics parsing and state errors use `{ "error": { "code": ..., "message": ... } }`.

## 10. Technology Stack

| **Concern** | **Choice** | **Rationale** |
| --- | --- | --- |
| API framework | FastAPI | Async, typed, matches BRD Section 7.1 explicitly |
| Data validation | Pydantic v2 | Native to FastAPI, gives typed domain boundaries |
| Excel I/O | openpyxl | Read metrics, write WLM output workbook |
| JSON handling | stdlib json + Pydantic models | Dependency mapping parsing/validation |
| Graph operations | Plain dict/set (no external graph library needed) | Simplicity; dependency graphs here are small (tens–hundreds of nodes) |
| Testing | pytest | Unit tests per domain component, especially TrafficCalculationEngine and WlmConsistencyValidator |

## 11. Project Structure

Aligned to the team's standard FastAPI layout (api / core / schemas / services / tests). V1.2 has no database concept — the workflow is upload → validate → generate → download, with session state held in memory and persisted as file-per-session JSON under `data/wlm_reports`. The WLM-specific adaptation is that services/wlm/ is split internally into an engine/ package (pure domain logic — no FastAPI, no file I/O) and adapter/provider modules (Excel/JSON/HTTP-facing I/O).

This preserves the same domain-purity guarantee as the earlier layered design, just nested inside the standard services/ folder instead of living at the top level.

```
project/
│
├── app/
│   ├── __init__.py
│   ├── main.py
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py
│   │       │
│   │       └── routes/
│   │           ├── __init__.py
│   │           └── <feature>_routes.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── logging.py
│   │   ├── exceptions.py
│   │   └── constants.py
│   │
│   ├── domain/
│   │   └── <feature>/
│   │       ├── __init__.py
│   │       ├── models.py
│   │       ├── rules.py
│   │       ├── interfaces.py
│   │       └── exceptions.py
│   │
│   ├── schemas/
│   │   └── <feature>/
│   │       ├── __init__.py
│   │       ├── requests.py
│   │       └── responses.py
│   │
│   ├── services/
│   │   └── <feature>/
│   │       ├── __init__.py
│   │       ├── service.py
│   │       └── orchestrator.py
│   │
│   ├── infrastructure/
│   │   ├── providers/
│   │   │   ├── files/
│   │   │   │   ├── excel/
│   │   │   │   │   ├── metrics_reader.py
│   │   │   │   │   └── report_generator.py
│   │   │   │   │
│   │   │   │   ├── json/
│   │   │   │   │   ├── dependency_reader.py
│   │   │   │   │   └── result_serializer.py
│   │   │   │   │
│   │   │   │   └── __init__.py
│   │   │   │
│   │   │   └── <future_provider>/
│   │   │
│   │   ├── external/
│   │   │   └── <integration>/
│   │   │       ├── client.py
│   │   │       ├── models.py
│   │   │       └── exceptions.py
│   │   │
│   │   ├── session/
│   │   │   └── session_store.py
│   │   │
│   │   └── config/
│   │
│   ├── dependencies/
│   │   ├── services.py
│   │   ├── configuration.py
│   │   └── session.py
│   │
│   └── utils/
│       └── <utility>.py
│
├── tests/
│   ├── unit/
│   │   ├── domain/
│   │   │   └── <feature>/
│   │   ├── services/
│   │   │   └── <feature>/
│   │   └── utils/
│   │
│   ├── api/
│   │   └── <feature>/
│   │
│   └── integration/
│       └── <integration>/
│
├── data/
│   └── wlm_reports/
│       ├── <session-uuid>.json  ← one file per session
│       ├── <session-uuid>.json
│       └── ...
│
├── docs/
│
├── scripts/
│
├── .env.example
├── .gitignore
├── pyproject.toml
└── README.md
```

**Enforcement of NFR-05:** app/services/wlm/engine/ must not import from app/api/ or infrastructure/provider modules. This is checked via an import-linter contract (or equivalent CI rule) so the domain engine stays a pure, independently unit-testable component — this is what lets TrafficCalculationEngine (Section 6.2) be swapped or reparameterized without touching routes, schemas, or adapters.

**On session state:** V1.2 has no database. SessionStore holds uploaded metrics/dependency data and generated results keyed by session_id, backed by an in-memory dict. Every mutation (upload, generate) is immediately persisted to disk as an individual JSON file under data/wlm_reports/&lt;session_id&gt;.json. On server startup SessionStore reads all files in that directory and restores the full in-memory state, so sessions survive process restarts.

## 12. Extensibility for Future State (NFR-06, BRD §28)

Because Layer 2 (Input Adapters) is the only layer aware of where data comes from, future automation slots in without touching the domain layer:

```
Future: APM/tracing adapter ──▶ produces the same ApiMetric / DependencyGraph
                                 objects that ExcelMetricsReader /
                                 DependencyJsonReader produce today
```

The domain layer's contract (list\[ApiMetric\] in, WLMResult out) does not change when the input source changes from file upload to automated collection — satisfying the BRD's requirement that *"future automation should extend the existing platform rather than require a redesign of the WLM calculation engine"* (Section 28).

## 13. Assumptions Requiring Stakeholder Confirmation

1. **Internal traffic formula (Section 6.2):** "each parent's total traffic count contributes fully to each declared child" is the simplest model fitting the BRD's examples, but should be validated against real dependency call ratios before go-live.
2. **Workload amplification formula (Section 6.5):** proposed as internal / external; BRD does not give an exact formula.
3. **Multiple sessions/concurrency:** design assumes single-user, session-scoped uploads for V1 (no multi-tenant concurrency requirements were stated in the BRD).
4. **File size / API count scale:** NFR-03 ("minutes") is assumed to correspond to typical inputs in the tens-to-low-hundreds of APIs, consistent with the BRD's sample data; this should be confirmed if production API counts are much larger.

## 14. Traceability Summary

Every functional requirement (FR-01 through FR-13) and every business rule (BR-01 through BR-10) in the BRD maps to exactly one domain or adapter component above, and every rejection path preserves the BRD's central invariant:

```
┌────────────────────────────────────────┐
│ TOTAL = INTERNAL + EXTERNAL             │
│ enforced before any WLM is              │
│ ever returned as VALID.                 │
└────────────────────────────────────────┘
```

## 15. V1.1 Hardening — Gap Remediation (Post-Review Findings)

A design review of the V1 implementation surfaced five gaps where the engine, readers, or upload path deviated from the intent of Sections 11, 15, 18, and 26 of the BRD, or from standard upload-handling practice (OWASP). Each is closed as part of V1.1; no BRD business rule changes as a result — these are correctness and robustness fixes to the existing FR-03–FR-09 validation surface, plus one NFR addition for upload safety.

### 15.1 Summary Table

| **Gap** | **Fix** | **File** |
| --- | --- | --- |
| Dependency self-reference — an API listed as its own child (e.g. "A": \["A"\]) is silently accepted and produces a wrong workload split (violates BR-08). | Reject at validation time with "API cannot call itself". | dependency_validator.py |
| Circular dependencies (A → B, B → A) leave every API with an incoming edge, so no Entry API can be identified. | Reject with a "circular references"/"no entry APIs" validation message before traffic calculation runs. | entry_api_identifier.py |
| A non-integer Total (e.g. 1000.5) passes float parsing but produces a confusing downstream type error instead of a business-level message (BR-01, FR-03). | Explicit "Total count must be a whole number" message raised during metrics validation. | metrics_reader.py |
| An empty dependency JSON upload previously produced a generic parse failure. | Explicit "Dependency file is empty." message. Non-object JSON also returns a targeted shape/message error. | dependency_reader.py |
| max_upload_size_mb is defined in configuration but was not enforced on upload routes. | \_enforce_size_limit() invoked on both upload routes after file read and before file parsing. | wlm_routes.py |

### 15.2 New / Updated Business Validation Rules (extends BRD Section 25)

| **Rule** | **Requirement** |
| --- | --- |
| BR-11 | A dependency entry must not list the parent API as its own child (no self-reference). |
| BR-12 | The dependency graph must be acyclic; any cycle among APIs is rejected before Entry API identification runs. |
| BR-13 | Production request counts (Total) must be whole numbers; fractional counts are rejected, not rounded or truncated. |
| BR-14 | An empty or unreadable input file is a distinct, explicitly reported error — it must not be reported as a generic parsing failure. |
| BR-15 | Uploaded files must not exceed the configured maximum size; oversized uploads are rejected before being parsed. |

### 15.3 New Functional Requirements

| **FR** | **Requirement** |
| --- | --- |
| FR-14 | The system shall reject any dependency entry in which an API lists itself as a dependency (BR-11). |
| FR-15 | The system shall detect cyclical dependency chains and reject the input with a message identifying the cycle, before Entry API identification or traffic calculation runs (BR-12). |
| FR-16 | The system shall reject non-integer production request counts with an explicit business-level message rather than a type error (BR-13). |
| FR-17 | The system shall enforce the configured maximum upload size on both the metrics and dependency upload endpoints, rejecting oversized files before parsing (BR-15). |

### 15.4 Component-Level Fixes

**15.4.1 DependencyValidator — Self-Reference Rejection (FR-14, BR-11)**

Self-reference is checked in the same pass as the existing BR-07/BR-08 unknown-API check, before DependencyGraphBuilder.build() runs, so a malformed edge never reaches graph construction:

```python
for parent, children in raw_dependency_map.items():
    if parent in children:
        raise DependencyValidationError(
            api=parent,
            message=f'API cannot call itself: "{parent}" -> "{parent}"',
        )  # BR-11, FR-14
```

**15.4.2 EntryApiIdentifier — Circular Dependency Detection (FR-15, BR-12)**

The existing algorithm (Section 6.1) computes entry_apis = all_apis - { every API that appears as a child }. This is correct but silent when a cycle removes every API from that set: the result is an empty Entry API list, and V1 previously let the pipeline continue with no root, producing a nonsensical workload split. V1.1 adds an explicit cycle check that runs immediately after entry_apis is computed and before any traffic calculation:

```python
entry_apis = all_apis - { api for deps in edges.values() for api in deps }

if not entry_apis and all_apis:
    raise MetricsValidationError(
        "No entry APIs could be identified. The dependency mapping contains "
        "circular references — every API appears as a dependency of another. "
        "At least one API must have no incoming dependencies."
    )
```

The current implementation does not attempt to emit an explicit cycle path; it rejects based on the no-entry-API condition.

**15.4.3 MetricsValidator / ExcelMetricsReader — Non-Integer Total (FR-16, BR-13)**

The implementation validates totals during Excel parsing and rejects decimal-looking values before constructing ApiMetric:

```python
raw_str = str(raw_count).replace(",", "").replace(" ", "")
if "." in raw_str:
    raise InputParsingError(
        f"API '{name}' has a decimal total count '{raw_count}'. "
        "Total count must be a whole number (integer)."
    )
```

**15.4.4 DependencyJsonReader — Empty File Detection (BR-14)**

The reader checks for emptiness first, then validates top-level JSON shape and parseability:

```python
if not json_bytes:
    raise InputParsingError("Dependency file is empty.")
stripped = json_bytes.strip()
if not stripped.startswith(b"{"):
    raise InputParsingError(
        "Dependency file must be a JSON object like {\"API A\": [\"API B\"]}."
    )
data = json.loads(json_bytes)
```

**15.4.5 UploadController / wlm_routes.py — Upload Size Enforcement (FR-17, BR-15, OWASP)**

max_upload_size_mb is enforced in routes through a shared byte-length check on uploaded content, executed after reading the upload bytes and before parsing:

```python
_MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024

def _enforce_size_limit(content: bytes, filename: str) -> None:
    if len(content) > _MAX_BYTES:
        raise InputParsingError(
            f"File '{filename}' exceeds the maximum allowed upload size "
            f"of {settings.max_upload_size_mb} MB."
        )

@router.post('/wlm/upload/metrics')
async def upload_metrics(file: UploadFile = File(...)):
    content = await file.read()
    _enforce_size_limit(content, file.filename or "metrics.xlsx")
    ...

@router.post('/wlm/upload/dependencies')
async def upload_dependencies(file: UploadFile = File(...)):
    content = await file.read()
    _enforce_size_limit(content, file.filename or "dependencies.json")
    ...
```

This is placed in the API layer (Section 4.1), not the domain layer, since upload size is a transport/infrastructure concern, not a business rule about workload data — consistent with the NFR-05 separation the rest of this design already enforces.

### 15.5 Updated Error Handling Table (extends Section 9)

| **Business Scenario** | **Domain Exception** | **HTTP Status** |
| --- | --- | --- |
| Dependency entry references itself (BR-11) | MetricsValidationError | 400 |
| Dependency graph contains a cycle/no entry APIs (BR-12) | MetricsValidationError | 400 |
| Total count is not a whole number (BR-13) | InputParsingError | 400 |
| Uploaded file is empty or unparsable (BR-14) | InputParsingError | 400 |
| Uploaded file exceeds max_upload_size_mb (BR-15) | InputParsingError | 400 |

### 15.6 Traceability Addendum

Every fix above is a hardening of an existing FR/BR rather than a new business capability: self-reference and circular-dependency rejection strengthen DependencyValidator and EntryApiIdentifier under FR-04/FR-05 (BR-07 through BR-10); the integer-count check strengthens MetricsValidator under FR-03; the empty-file check strengthens the InputParsingError path already defined in Section 9; and upload size enforcement is a new NFR-07 (Upload Safety) sitting alongside NFR-01 through NFR-06. None of these changes alter the central invariant.

## 16. V1.2 Feature Additions

### 16.1 Overview

V1.2 introduces durable session persistence: completed WLM runs survive server restarts.

### 16.2 New Functional Requirement

| **FR** | **Requirement** |
| --- | --- |
| FR-18 | The system shall expose a GET /api/v1/wlm/sessions endpoint that returns the list of all sessions for which a WLM result has been successfully generated, sorted newest-first, including session_id, status, generated_at, and summary metrics. |

### 16.3 Session Persistence Design

**Storage mechanism: file-per-session JSON**

On every mutation (create_session, set_metrics, set_dependency_map, set_result) the affected session is serialised to:

```
data/wlm_reports/<session_id>.json
```

Each file contains the complete session snapshot:

- session_id
- metrics (list of {name, total_count})
- dependency_map ({parent: \[children\]})
- wlm_result (status, generated_at, summary, apis)
- excel_bytes_base64 (base64-encoded .xlsx bytes)

On server startup, SessionStore.load_from_disk() reads all \*.json files in the directory and reconstructs the in-memory session map. Corrupt or unreadable files are skipped with a WARNING log; they never abort startup.

Persistence failures (e.g. OS file lock) are caught, logged at ERROR level, and swallowed so that no API request ever returns 500 due to a disk write failure. The session remains available in memory for the lifetime of the process.

The storage directory path is resolved absolute at import time relative to the config.py module file, making it CWD-independent:

```
_PROJECT_ROOT / "data" / "wlm_reports"
```

This supersedes the V1.1 single-file design (data/wlm_sessions.json).

### 16.4 Excel Output Column Contract (updated from V1.1)

The generated Excel report contains four API data columns, in order:

| **Column** | **Header** |
| --- | --- |
| A | API Name |
| B | Total |
| C | Internal |
| D | External |

All other API-level columns (classification, parents, children) are intentionally excluded from the table. The report also appends a styled summary block below the API rows. Full per-API detail remains available via GET /api/v1/wlm/result/{session_id}.

### 16.5 Configuration Change

|  | **Setting Name** | **Type / Notes** |
| --- | --- | --- |
| OLD | session_store_file | str, path to single JSON file |
| NEW | session_store_dir | str, path to per-session directory |

Default value: &lt;project_root&gt;/data/wlm_reports

Override via environment variable: WLM_SESSION_STORE_DIR

### 16.6 Updated Error Handling — Persistence

| **Scenario** | **Behaviour** |
| --- | --- |
| Disk write fails (PermissionError, OSError, OneDrive lock) | Exception caught; ERROR logged with traceback; session remains in memory; API continues without 500 |
| Corrupt session file at startup | File skipped; WARNING logged; other sessions load normally |
| Storage directory missing | Directory created automatically on first write (mkdir parents=True) |
