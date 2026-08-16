# Business Requirements Document (BRD)
## Workload Modelling Automation Platform

**Version:** 1.2 (Consolidated — incorporates v1.0, v1.1 Addendum, v1.2 Addendum)
**Status:** Draft
**Primary Stakeholder:** Performance Engineering Team
**Application Type:** Workload Modelling Automation
**Initial Input Sources:** Production Metrics Excel + API Dependency JSON
**Reconciled Against:** Technical Design Document (TDD) v1.2

---

## 1. Executive Summary

The Performance Engineering team currently performs Workload Modelling (WLM) manually using
production API traffic information and API dependency information.

The current process requires approximately one week of manual effort to collect, analyze, calculate
and prepare the final workload model. Due to the effort involved, the WLM process is generally
performed only once every six months.

The objective of the Workload Modelling Automation Platform is to automate the repetitive WLM
analysis and model-generation activities while continuing to use the team's existing input sources.

For V1:
- Production API metrics will be provided through an Excel file.
- API dependency mapping will be provided through a JSON file.
- The application will automatically validate, analyze and calculate the workload.
- The application will generate the final WLM output.

The future objective is to automate production metric collection and API dependency discovery, but
those capabilities are not part of V1.

---

## 2. Business Problem

### 2.1 Current Situation

The current WLM process requires Performance Engineers to manually perform multiple activities:

1. Obtain production API counts.
2. Prepare and review API traffic data.
3. Understand API-to-API dependencies.
4. Identify entry APIs.
5. Determine internal API traffic.
6. Determine external API traffic.
7. Classify APIs.
8. Calculate workload metrics.
9. Prepare the final WLM.
10. Review and validate the final results.

This process takes approximately one week.

As a consequence, WLM is generally performed only once every six months, limiting the frequency with
which the workload model can be refreshed.

---

## 3. Business Objective

The primary objective is:

> Reduce the manual effort required for Workload Modelling from approximately one
> week to minutes by automating the WLM analysis and workload-model generation
> process.

The solution should enable the Performance Engineering team to generate an updated WLM whenever
new production metrics are available without repeating the manual calculation process.

---

## 4. Business Goals

The application should achieve the following goals:

**BG-01 — Reduce Manual Effort**
Automate repetitive WLM calculations currently performed manually by Performance Engineers.

**BG-02 — Reduce WLM Preparation Time**
Reduce the WLM preparation cycle from approximately one week to a few minutes.

**BG-03 — Improve WLM Consistency**
Ensure the same WLM calculation rules are applied every time.

**BG-04 — Reduce Manual Calculation Errors**
Eliminate repetitive manual calculations and spreadsheet-based workload derivation.

**BG-05 — Enable More Frequent WLM**
Allow the Performance team to generate WLM whenever updated production metrics are available
rather than limiting the activity to a six-month cycle.

**BG-06 — Preserve Existing Data Sources**
V1 should work with the data formats currently available to the Performance team:
- Production Metrics → Excel
- API Dependencies → JSON

---

## 5. Current Business Process

```
Production API Metrics
 │
 ▼
Performance Engineer
 │
 ├── Review API counts
 ├── Review dependencies
 ├── Identify entry APIs
 ├── Calculate internal traffic
 ├── Calculate external traffic
 ├── Classify APIs
 ├── Calculate workload metrics
 └── Prepare WLM
 │
 ▼
 ~1 Week
 │
 ▼
 Final WLM Model
```

The current process is heavily dependent on manual analysis and calculations.

---

## 6. Proposed Business Process

```
Production Metrics Excel
 +
API Dependency JSON
 │
 ▼
Workload Modelling Platform
 │
 ├── Validate Inputs
 ├── Analyze Dependencies
 ├── Identify Entry APIs
 ├── Calculate Internal Traffic
 ├── Calculate External Traffic
 ├── Validate WLM
 ├── Calculate Metrics
 └── Generate WLM
 │
 ▼
 Final WLM
```

The Performance Engineer's primary responsibility becomes providing the source data and reviewing
the generated WLM rather than manually performing the complete calculation.

> **Note (v1.2):** the platform now associates uploads and generated results with a persisted session.
> See Section 22A for the session-based version of this flow.

---

## 7. V1 Scope

### 7.1 In Scope

**Input**
- Production API metrics Excel file.
- API dependency mapping JSON file.

**Processing**
- Excel data validation.
- Dependency JSON validation.
- API dependency analysis.
- Entry API identification.
- Internal workload calculation.
- External workload calculation.
- API traffic classification.
- WLM consistency validation.
- Workload summary calculation.

**Output**
- Final workload model.
- JSON analysis result.
- Excel workload model.

**Application**
- FastAPI-based interface.
- File upload capability.
- Analysis execution.
- Result generation.
- *(v1.2)* Session persistence of generated results (see Section 22A).

### 8. V1 Out of Scope

The following are explicitly excluded from V1:
- Automatic production API metric collection.
- Direct integration with production monitoring platforms.
- Automatic API dependency discovery.
- APM integration.
- Distributed tracing integration.
- Continuous production monitoring.
- Automatic scheduled WLM generation.

These capabilities can be introduced in future versions.

---

## 9. Input Requirements

### 9.1 Production Metrics Excel

The Performance team will provide an Excel file containing the production API request counts.

Example:

| API Name | Total Count |
|---|---|
| Search Reservation | 1,000 |
| Get Guest Details | 500 |
| Check Room Availability | 300 |
| Check-In | 200 |
| Assign Room | 150 |
| Generate Invoice | 100 |
| Update Reservation | 80 |
| Cancel Reservation | 50 |

The Total Count represents the actual observed production traffic received by that API.
This is a critical business definition.

---

## 10. API Dependency Mapping

The Performance team will provide API-to-API dependency relationships through JSON.

Example:

```json
{
  "Search Reservation": [
    "Get Guest Details",
    "Check Room Availability"
  ],
  "Check-In": [
    "Assign Room",
    "Generate Invoice",
    "Get Guest Details"
  ],
  "Update Reservation": [
    "Get Guest Details",
    "Check Room Availability"
  ],
  "Cancel Reservation": [
    "Get Guest Details",
    "Update Reservation"
  ]
}
```

The dependency mapping represents which APIs call which other APIs.

The dependency mapping is intentionally retained as a manual input in V1 because it is currently a
simple and relatively infrequent activity.

---

## 11. Fundamental WLM Business Rule

The most important business rule of the application is:

```
TOTAL = INTERNAL + EXTERNAL
```

For every API:

```
Observed Production Total = Internal Traffic + External Traffic
```

This rule must always be satisfied.

---

## 12. Meaning of Total

The Total for an API represents the actual observed production traffic received by that API during the
selected measurement period.

Example:

```
Get Guest Details
Total = 500
```

This means Get Guest Details received 500 requests during the production measurement period.
Those 500 requests must be divided into:

```
Internal requests + External requests
```

For example:

```
Total = 500
Internal = 300
External = 200
500 = 300 + 200
```

---

## 13. Internal Traffic

Internal traffic represents requests generated by another API within the system.

Example:

```
Check-In
 │
 ▼
Get Guest Details
```

If 100 Check-In operations result in 100 calls to Get Guest Details, those calls represent internal traffic
for Get Guest Details.

However, the dependency relationship alone must not be treated as proof that every parent request
resulted in an observed child request.

The production API count remains the source of truth for the actual total traffic received by each API.

> **See also (v1.2, Section 35.1):** the BRD does not define, on its own, the numeric formula used to
> derive Internal for a non-entry API. A proposed formula is documented in Section 35.1, flagged as
> pending Performance Engineering confirmation.

---

## 14. External Traffic

External traffic represents requests that are not generated by another API in the dependency model.

Examples can include requests originating from:
- Web applications.
- Mobile applications.
- Administrative applications.
- External consumers.
- Other user-facing channels.

For each API:

```
External = Total - Internal
```

provided that:

```
Internal <= Total
```

---

## 15. WLM Validation Rule

The application must validate:
- Internal >= 0
- External >= 0
- Internal <= Total
- External <= Total
- Total = Internal + External

If the calculation produces:

```
Internal > Total
```

the application must not generate an invalid WLM.

For example:

```
Total = 500
Internal = 1330
```

is invalid because:

```
1330 > 500
```

The application must report a WLM validation failure instead of changing External to zero or accepting
an inconsistent result.

---

## 16. Invalid WLM Example

The following is invalid:

| API | Total | Internal | External |
|---|---|---|---|
| Get Guest Details | 500 | 1330 | 0 |

Because:

```
500 != 1330 + 0
```

The application must reject this result.

---

## 17. Valid WLM Example

The following is valid:

| API | Total | Internal | External |
|---|---|---|---|
| Get Guest Details | 500 | 300 | 200 |

Because:

```
500 = 300 + 200
```

---

## 18. Entry API Identification

An Entry API is an API that is not called by another API in the dependency mapping.

For example:
- Search Reservation
- Check-In
- Cancel Reservation

are entry APIs in the sample dependency model.

The application should automatically identify these APIs rather than requiring the Performance
Engineer to manually determine them.

The existing WLM model defines entry APIs based on the dependency relationship.

---

## 19. API Traffic Classification

The application should classify APIs based on their traffic sources.

**Entry API**
An API that is not identified as a child of another API.

**Internal API**
An API whose observed traffic is attributed entirely to internal API-to-API traffic.
External = 0

**Mixed API**
An API receiving both internal and external traffic.
Internal > 0, External > 0

Example:

```
Update Reservation
Total = 80
Internal = 50
External = 30
Therefore: 80 = 50 + 30
```

---

## 20. Workload Metrics

The application should calculate summary information including:
- Total number of APIs.
- Number of entry APIs.
- Number of internal APIs.
- Number of mixed APIs.
- Total observed API requests.
- Total internal workload.
- Total external workload.
- Workload amplification.

The original WLM model identifies amplification as the relationship between internal and external
workload.

> **See also (v1.2, Section 35.2):** a candidate formula for Workload Amplification is documented in
> Section 35.2, flagged as pending Performance Engineering confirmation.

---

## 21. WLM Output

The final workload model should contain, at minimum:

| API | Total | Internal | External | Classification |
|---|---|---|---|---|
| Search Reservation | 1000 | 0 | 1000 | Entry |
| Check-In | 200 | 0 | 200 | Entry |
| Cancel Reservation | 50 | 0 | 50 | Entry |
| Get Guest Details | 500 | 300* | 200* | Internal/Mixed |
| Check Room Availability | 300 | — | — | — |
| Assign Room | 150 | — | — | — |
| Generate Invoice | 100 | — | — | — |
| Update Reservation | 80 | 50 | 30 | Mixed |

\* Internal/external values are illustrative. The actual values must be derived from valid production
data and must satisfy:

```
Total = Internal + External
```

The application must never generate a result that violates this rule.

### 21A. Output Format Split (v1.2 clarification)

The table above represents the **complete** workload model. The two output artifacts differ in how much
of it they carry:

- **JSON analysis result** — the complete output: every API's Total, Internal, External, Classification,
  and dependency relationships (parents/children), plus the summary metrics from Section 20.
- **Excel workload model** — a focused deliverable containing exactly four columns per API: **API Name,
  Total, Internal, External**. Classification and dependency detail are intentionally excluded from the
  Excel file and remain available through the JSON result. This keeps the spreadsheet handoff simple for
  downstream performance-testing and capacity-planning use, while the JSON output retains full detail.

---

## 22. WLM Generation Flow

```
 START
 │
 ▼
 Upload Production Excel
 │
 ▼
 Upload Dependency JSON
 │
 ▼
 Validate Inputs
 │
 ┌───────┴───────┐
 │               │
 Valid          Invalid
 │               │
 ▼               ▼
 Build Dependency   Return Error
 Model
 │
 ▼
 Identify Entry APIs
 │
 ▼
 Calculate Internal Traffic
 │
 ▼
 Calculate External Traffic
 │
 ▼
 Validate Total Rule
 │
 ┌─────┴─────┐
 │           │
 Pass       Fail
 │           │
 ▼           ▼
 Generate WLM   Reject WLM
 │
 ▼
 Generate Output
 │
 ▼
 END
```

### 22A. Session-Based Workflow (v1.2 addition)

V1.2 formalizes a **session** around the flow above. This does not change any validation or calculation
rule described in Sections 11–21; it changes how uploads and results are associated with each other over
time.

**Business rationale:** Performance Engineers do not always provide the metrics file and the dependency
file at the same moment, and the dependency mapping changes far less often than production metrics
(Section 10 already notes this is "a simple and relatively infrequent activity"). A session lets an
Engineer:

- Upload metrics first to create a session, then upload dependency mapping for that same session before
  generation.
- Run multiple sessions over time and retrieve previously generated results without depending on in-memory
  state.
- Retrieve a previously generated WLM later without it being lost on an application restart.
- Review and compare multiple past WLM runs rather than only the most recent one.

**FR-18 — List Generated Sessions**
The system shall provide a way to list all sessions for which a WLM has been successfully generated,
sorted newest-first, showing at minimum: session identifier, status, generation time, and summary
metrics (Section 20).

**BR-16 — Result Durability**
A successfully generated WLM must remain retrievable after an application restart; it must not need to
be regenerated from the source files to be viewed again.

---

## 23. Functional Requirements

**FR-01 — Upload Production Metrics**
The system shall allow the Performance Engineer to upload the production metrics Excel file.

**FR-02 — Upload Dependency Mapping**
The system shall allow the Performance Engineer to upload the API dependency JSON file.

**FR-03 — Validate Production Metrics**
The system shall validate API names and production request counts.

**FR-04 — Validate Dependencies**
The system shall verify that dependency references correspond to APIs present in the production
metrics.

**FR-05 — Identify Entry APIs**
The system shall automatically identify APIs that are not called by another API.

**FR-06 — Calculate Internal Traffic**
The system shall determine internal API traffic based on the provided dependency relationships and
production workload information.

**FR-07 — Calculate External Traffic**
The system shall determine external traffic such that:

```
External = Total - Internal
```

**FR-08 — Validate WLM Consistency**
The system shall ensure:

```
Total = Internal + External
```

for every API.

**FR-09 — Reject Invalid WLM**
The system shall not generate a WLM if the Total/Internal/External relationship is invalid.

**FR-10 — Classify APIs**
The system shall classify APIs based on their workload source.

**FR-11 — Generate WLM**
The system shall generate the final workload model automatically.

**FR-12 — Generate Excel Output**
The system shall generate an Excel-based WLM output (see Section 21A for the column contract).

**FR-13 — Provide Analysis Result**
The system shall provide a structured JSON analysis result.

**FR-14 — Reject Self-Referencing Dependencies** *(v1.1)*
The system shall reject any dependency entry in which an API lists itself as a dependency (BR-11).

**FR-15 — Reject Circular Dependencies** *(v1.1)*
The system shall reject cyclical dependency structures before traffic calculation runs. In the current
implementation this is surfaced as a "no entry APIs / circular references" validation failure (BR-12).

**FR-16 — Reject Non-Integer Production Counts** *(v1.1)*
The system shall reject non-integer production request counts with an explicit business-level message
(BR-13).

**FR-17 — Enforce Upload Size Limit** *(v1.1)*
The system shall enforce the configured maximum upload size on every upload, rejecting oversized files
before parsing (BR-15).

**FR-18 — List Generated Sessions** *(v1.2)*
The system shall provide a way to list all sessions for which a WLM has been successfully generated,
sorted newest-first, showing at minimum: session identifier, status, generation time, and summary
metrics (see Section 22A).

---

## 24. Non-Functional Requirements

**NFR-01 — Accuracy**
The application must apply the defined WLM calculation rules consistently.

**NFR-02 — Reliability**
Invalid input must not result in an apparently valid WLM.

**NFR-03 — Performance**
The application should process normal WLM input files within minutes.

**NFR-04 — Reusability**
The solution should support WLM analysis for multiple applications/products using the same business
rules.

**NFR-05 — Maintainability**
Business calculation logic should be separated from file processing and API handling.

**NFR-06 — Extensibility**
The input layer should allow future replacement of Excel/JSON sources with automated production and
dependency data sources.

**NFR-07 — Upload Safety** *(v1.2)*
The application shall enforce a configured maximum upload size on every upload endpoint, rejecting
oversized files before they are parsed.
This formalizes BR-15/FR-17 (added in v1.1) as a standing non-functional requirement.

---

## 25. Business Validation Rules

| Rule | Requirement |
|---|---|
| BR-01 | Total represents observed production traffic |
| BR-02 | Internal traffic cannot be negative |
| BR-03 | External traffic cannot be negative |
| BR-04 | Internal cannot exceed Total |
| BR-05 | External cannot exceed Total |
| BR-06 | Total must equal Internal + External |
| BR-07 | Unknown API dependencies must be rejected |
| BR-08 | Invalid dependency relationships must be rejected |
| BR-09 | Invalid WLM must not be generated |
| BR-10 | Entry APIs must be derived automatically |
| BR-11 | A dependency entry must not list its own parent API as a child (no self-reference) *(v1.1)* |
| BR-12 | The dependency graph must be acyclic. Any cycle among APIs must be rejected before Entry API identification runs *(v1.1)* |
| BR-13 | Production request counts (Total) must be whole numbers. Fractional counts must be rejected, not rounded or truncated *(v1.1)* |
| BR-14 | An empty or unreadable input file must be reported as a distinct, specific error rather than a generic parsing failure *(v1.1)* |
| BR-15 | Uploaded files must not exceed the configured maximum upload size. Oversized uploads must be rejected before being parsed *(v1.1)* |
| BR-16 | A successfully generated WLM must remain retrievable after an application restart, without needing to be regenerated *(v1.2)* |

---

## 26. Business Error Handling

The application should provide clear business-level errors.

**Example — Unknown API**
```
WLM Validation Failed
Dependency mapping references: "Get Guest Information"
The API does not exist in the provided production metrics.
```

**Example — Invalid Workload**
```
WLM Validation Failed
API: Get Guest Details
Observed Total: 500
Calculated Internal: 600
Internal workload cannot exceed the observed total workload.
```

**Example — Total Mismatch**
```
WLM Validation Failed
API: Update Reservation
Total: 80
Internal: 50
External: 40
Expected: 80 = 50 + 40
Actual: 80 != 90
```

**Example — Self-Referencing API** *(v1.1)*
```
WLM Validation Failed
API: Search Reservation
Dependency mapping lists "Search Reservation" as its own dependency.
An API cannot call itself.
```

**Example — Circular Dependency** *(v1.1)*
```
WLM Validation Failed
Dependency mapping contains a circular reference:
"Check-In" → "Assign Room" → "Check-In"
The dependency graph must not contain cycles.
```

**Example — Non-Integer Production Count** *(v1.1)*
```
WLM Validation Failed
API: Get Guest Details
Observed Total: 1000.5
Total count must be a whole number.
```

**Example — Empty Dependency File** *(v1.1)*
```
WLM Validation Failed
Dependency file is empty.
No dependency mapping was found in the uploaded file.
```

**Example — Upload Too Large** *(v1.1)*
```
WLM Validation Failed
The uploaded file exceeds the maximum allowed upload size.
Please provide a smaller file or contact the Performance Engineering team.
```

---

## 27. Success Criteria

**SC-01**
The Performance Engineer can provide Production Metrics Excel + Dependency JSON and generate a WLM
automatically.

**SC-02**
The application eliminates manual workload calculations.

**SC-03**
The generated WLM always satisfies:

```
Total = Internal + External
```

**SC-04**
Invalid workload data is rejected rather than silently corrected.

**SC-05**
The WLM preparation process is reduced from approximately one week to minutes.

**SC-06**
The application can be reused for different applications/products.

**SC-07**
The Performance team can generate WLM whenever updated production metrics are available.

**SC-08** *(v1.1)*
Invalid dependency structures (self-referencing or circular) are rejected before any workload
calculation is attempted, consistent with the existing SC-04 principle that invalid workload data must
be rejected rather than silently corrected.

**SC-09** *(v1.2)*
A previously generated WLM remains retrievable after an application restart, without needing to be
regenerated from the original source files.

**SC-10** *(v1.2)*
The Performance Engineer can view a list of previously generated WLM sessions, with summary metrics,
without regenerating any of them.

---

## 28. V1 vs Future State

**V1**
```
┌───────────────────────────────┐
│ Production Metrics Excel      │
└───────────────┬───────────────┘
                │
┌───────────────▼───────────────┐
│ API Dependency JSON            │
└───────────────┬───────────────┘
                │
                ▼
        Workload Modelling
           Application
                │
                ▼
          Automated WLM
                │
        ┌───────┴───────┐
        ▼               ▼
      Excel            JSON
```

**Future**

The input acquisition process can eventually be automated:

```
Production Monitoring
        │
        ▼
Automatic API Metrics
        │
        +
Automatic Dependency Discovery
        │
        ▼
  Workload Modelling
     Application
        │
        ▼
  Automated WLM
```

The future automation should extend the existing platform rather than require a redesign of the WLM
calculation engine.

---

## 29. Business Benefits

**Reduced Engineering Effort**
Approximately one week of repetitive manual Performance Engineering effort can be reduced to minutes.

**Faster Workload Model Refresh**
The Performance team can regenerate WLM whenever new production metrics are available.

**Improved Accuracy**
The application applies consistent calculations and validation rules.

**Improved Data Quality**
The application identifies invalid workload relationships instead of allowing incorrect WLM results.

**Better Scalability**
The same process can be applied across multiple applications/products.

**Foundation for Future Automation**
The V1 architecture creates a foundation for eventually integrating production monitoring and
automatic dependency discovery.

---

## 30. Final Business Requirement

The core business requirement can be summarized as:

> The Workload Modelling Automation Platform shall allow the Performance
> Engineering team to provide production API metrics through Excel and API
> dependency mappings through JSON, automatically calculate and validate the
> workload distribution, and generate the final WLM model without requiring manual
> workload calculations.

The most important business invariant is:

```
┌──────────────────────────────────────────┐
│                                            │
│   TOTAL = INTERNAL + EXTERNAL             │
│                                            │
│   This rule must ALWAYS hold.             │
│                                            │
└──────────────────────────────────────────┘
```

If the application cannot establish a valid internal/external split for the observed production Total, it
must stop WLM generation and report the validation issue rather than produce an incorrect workload
model.

---

## 31. Long-Term Business Vision

The V1 objective is to automate the manual WLM modelling effort.

The long-term vision is to automate the complete WLM lifecycle:

```
Production
    │
    ▼
API Metrics
    │
    ▼
Dependency Information
    │
    ▼
Workload Analysis
    │
    ▼
WLM Generation
    │
    ▼
Performance Testing / Capacity Planning
```

The evolution is therefore:

```
V1
Manual Data → Automated WLM
    ↓
Future
Automatic Data → Automated WLM
    ↓
Long-Term
Continuous Production Data → Regular/On-Demand WLM → Performance Planning
```

The immediate business priority remains reducing the current one-week WLM effort to minutes, while
keeping production metric collection and dependency discovery simple and manual until those areas are
worth automating.

---

## 32. V1.1 Gap Analysis & Hardening

A review of the V1 implementation against this BRD identified five gaps: two concern the dependency
mapping (Section 10) producing a wrong or undefined workload split, one concerns the production metrics
input (Section 9) accepting a value that is not a valid observed count, one concerns unhelpful error
reporting for an empty input file, and one concerns a missing enforcement of the upload size limit already
referenced by NFR-03 processing expectations. This closed the gaps without changing any existing rule or
the core invariant defined in Section 11.

| Gap | Fix | Component |
|---|---|---|
| A dependency entry lists itself as its own child (e.g. `"A": ["A"]`), which is silently accepted and produces an incorrect workload split (breaks Section 11's invariant for that API). | Reject the upload with the business message "API cannot call itself." | Dependency validation |
| Circular dependencies (A calls B, B calls A) leave every API with an incoming edge, so no Entry API (Section 18) can be identified and the process has no valid starting point. | Reject the upload with a "circular references / no entry APIs" validation message. | Entry API identification |
| A fractional production count (e.g. 1000.5) is not a valid observed request count and does not represent a whole API call. | Reject with the business message "Total count must be a whole number." | Metrics validation |
| An empty dependency JSON upload previously produced a generic, misleading error not describing the actual problem. | Report "Dependency file is empty." as a distinct parsing error. | Dependency input handling |
| The configured maximum upload size was never enforced, leaving the upload endpoints open to oversized-file submissions. | Enforce the configured size limit on every upload request prior to file parsing. | Upload handling |

The corresponding new rules (BR-11–BR-15), functional requirements (FR-14–FR-17), and error examples are
integrated into Sections 23, 25, and 26 above. None of these gaps changed the core business rule
established in Section 11 — each fix instead closes a case where an invalid or ambiguous input could have
prevented that invariant from ever being evaluated correctly, or where an invalid input was accepted at
all.

---

## 33 (see Section 22A). V1.2 — Session-Based Workflow

Covered in Section 22A above (business rationale, FR-18, BR-16).

---

## 34 (see Section 21A). Updated Output Requirement

Covered in Section 21A above (Excel four-column contract vs. full JSON detail).

---

## 35. Business Rules Proposed by Design, Pending Formal Sign-off

The BRD has never specified two numeric formulas that the application must nonetheless apply to produce
output. The technical design proposes concrete formulas so the platform is buildable, but both are
explicitly flagged as assumptions requiring Performance Engineering confirmation before they are treated
as settled business rules. They are recorded here so that confirmation (or correction) happens against the
BRD, not only inside a design document.

### 35.1 Internal Traffic Derivation (extends Sections 13–14)

For an Entry API (Section 18): Internal = 0, External = Total.

For a non-entry API C with parent APIs P1...Pn (APIs whose dependency list includes C), the proposed
formula treats each parent's own observed Total as its full candidate contribution to C:

```
candidate_internal(C) = sum of total(Pi) for every parent Pi of C
internal(C) = candidate_internal(C), provided it does not exceed total(C)
external(C) = total(C) - internal(C)
```

This assumes each parent call invokes each of its declared dependencies exactly once. If a candidate
value exceeds an API's observed Total, this is treated as an invalid workload per Section 15 (BR-09) and
generation halts — the value is never silently capped.

**Status:** proposed, not yet confirmed. If real parent-to-child call ratios differ from "one call per
declared dependency," this formula will need to be revised with Performance Engineering.

### 35.2 Workload Amplification (extends Section 20)

```
Workload Amplification = Total Internal Workload / Total External Workload
```

**Status:** proposed, not yet confirmed. The original wording in Section 20 ("the relationship between
internal and external workload") does not pin down this formula; Performance Engineering should confirm
whether this ratio, its inverse, or another relationship is intended.

---

## 36. Version Summary

| BRD Version | Adds |
|---|---|
| v1.0 | Core WLM automation: upload, validate, calculate, generate, reject invalid results |
| v1.1 | Hardening: self-referencing/circular dependency rejection, whole-number count validation, empty-file reporting, upload size limit (BR-11–BR-15, FR-14–FR-17, SC-08) |
| v1.2 | Session-based workflow and persistence (FR-18, BR-16, SC-09, SC-10), clarified Excel/JSON output split (Section 21A), documented-but-unconfirmed Internal Traffic and Workload Amplification formulas (Section 35), formal NFR-07 |

None of the above changes Section 11's invariant. Every addition either formalizes something already
assumed for implementation, or flags a formula still awaiting business confirmation — nothing here
weakens the requirement that an invalid workload must be rejected rather than produced.