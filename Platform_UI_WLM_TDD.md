**Technical Design Document**

**Platform UI — WLM Module**

Workload Modelling Automation

| **Document Item** | **Value** |
|---|---|
| Document Type | Technical Design Document |
| Version | 1.1 |
| Feature | WLM Module integration into Platform UI |
| Frontend | React + TypeScript + Vite |
| UI | shadcn/ui + Tailwind CSS |
| Routing | React Router |
| Server State | TanStack Query |
| Global UI State | Lightweight store such as Zustand |
| Backend | Existing WLM FastAPI API |
| Architecture | Single modular frontend application |
| Navigation | WLM → Overview, History |

# 1. Purpose

This TDD defines how the existing Workload Modelling (WLM) capability is implemented as a feature module inside the Platform UI. The design follows the Platform UI modular architecture and preserves the existing WLM backend/domain processing contract.

## 1.1 Agreed UX

- WLM is a Platform feature module.
- WLM has two user-facing navigation areas: Overview and History.
- Overview is the WLM dashboard and displays the complete details of the latest successful run.
- Overview contains a Generate WLM action.
- Generate WLM opens a dialog where the user uploads both required files and starts generation.
- After successful generation, Overview refreshes and shows the newly generated run.
- Overview provides a Download WLM button for the displayed latest run.
- History displays all available generated runs.
- Selecting a historical run opens run-specific details.
- Run details display the complete result and provide a Download WLM button.
- Generate WLM is an action, not a sidebar navigation item.
- Run Details is a route/view, not a separate WLM navigation submodule.

## 1.2 Scope

- WLM Platform module registration.
- Overview page and latest-run dashboard.
- Generate WLM upload dialog.
- History page and run list.
- Run-specific details page.
- WLM result presentation and Excel download.
- TanStack Query integration.
- Typed WLM API services using the Platform API client.
- Loading, empty, validation-error, API-error and success states.
- Responsive, accessibility and testing implementation.

## 1.3 Out of Scope

- Changing WLM calculation formulas or domain rules.
- Changing the existing WLM processing engine.
- Replacing Excel/JSON inputs.
- Automatic production metric collection, APM or dependency discovery.
- Scheduled WLM generation.
- Micro-frontends.

# 2. Source and Architecture Basis

| **Source** | **Use in this TDD** |
|---|---|
| Platform_UI_FRD(4).docx | Platform requirements, UX, module registration, isolation and responsive rules. |
| Platform_UI_TDD(3).docx | Frontend architecture, routing, navigation, API boundary, TanStack Query and testing. |
| BRD_WLM_v1.1(2).pdf | WLM workflow, inputs, outputs and business requirements. |
| TDD_WLM_v1.2.docx | Existing WLM FastAPI endpoints, session persistence and result contracts. |

## 2.1 Platform Architecture

```
Browser
  |
  +--> App Providers
  +--> React Router
  +--> AppLayout
  |     +--> Sidebar
  |     +--> Top Bar
  |     +--> Breadcrumb
  |     +--> Main Outlet
  |
  +--> Shared UI / DataTable / Dialog / Feedback
  |
  +--> Feature Modules
  |     +--> WLM
  |
  +--> TanStack Query
  |
  +--> Central API Client
  |
  v
FastAPI
```

## 2.2 WLM Module Boundary

| **Platform Owns** | **WLM Owns** |
|---|---|
| App shell | WLM pages |
| Sidebar/navigation registry | WLM navigation metadata |
| Route registry | WLM routes |
| Central API client | Typed WLM endpoint functions |
| TanStack Query provider | WLM queries/mutations |
| Shared DataTable | WLM column definitions/data |
| Shared Dialog | Generate WLM dialog composition |
| Shared feedback | WLM-specific validation/error content |
| Theme/responsive infrastructure | WLM page layout within Platform rules |

# 3. WLM Information Architecture

```
WLM
  |
  +-- Overview
  |     +-- Latest Run Details
  |     +-- Download WLM
  |     +-- Generate WLM
  |           |
  |           +-- Generate WLM Dialog
  |                 +-- Metrics Excel
  |                 +-- Dependency JSON
  |                 +-- Generate
  |
  +-- History
        +-- All Available Runs
              |
              +-- Select Run
                    |
                    +-- Run Details
                          +-- Complete Result
                          +-- Download WLM
```

| **Navigation** | **Route** | **Purpose** |
|---|---|---|
| WLM / Overview | /wlm | Latest run dashboard and Generate WLM action. |
| WLM / History | /wlm/history | All available generated runs. |
| Run Details | /wlm/history/:sessionId | Complete details for one selected run. |

**Important:** There is no Generate WLM sidebar item. Generation is a user action initiated from Overview.

# 4. Routing and Registration

## 4.1 Routes

| **Route** | **Page** | **Lazy Loaded** | **Purpose** |
|---|---|---|---|
| /wlm | WlmOverviewPage | Yes | Latest WLM run dashboard. |
| /wlm/history | WlmHistoryPage | Yes | All available WLM runs. |
| /wlm/history/:sessionId | WlmRunDetailsPage | Yes | Selected run details. |

## 4.2 Route Contract

```tsx
export const wlmRoutes: RouteObject[] = [
  {
    path: "/wlm",
    element: <AppLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("./overview/pages/WlmOverviewPage")).default,
        }),
      },
      {
        path: "history",
        lazy: async () => ({
          Component: (await import("./history/pages/WlmHistoryPage")).default,
        }),
      },
      {
        path: "history/:sessionId",
        lazy: async () => ({
          Component: (await import("./history/pages/WlmRunDetailsPage")).default,
        }),
      },
    ],
  },
];
```

## 4.3 Navigation Contract

```ts
export const wlmNavigation: NavItem = {
  id: "wlm",
  label: "WLM",
  icon: BarChart3,
  path: "/wlm",
  children: [
    {
      id: "wlm.overview",
      label: "Overview",
      path: "/wlm",
    },
    {
      id: "wlm.history",
      label: "History",
      path: "/wlm/history",
    },
  ],
};
```

## 4.4 Module Registration

```ts
// src/features/wlm/index.ts
export { wlmRoutes } from "./routes";
export { wlmNavigation } from "./navigation";

// src/app/router/routes.tsx
import { wlmRoutes } from "@/features/wlm";
export const appRoutes = [...dashboardRoutes, ...wlmRoutes, ...salesRoutes];

// src/app/navigation/navigation.config.ts
import { wlmNavigation } from "@/features/wlm";
export const navigationItems = [dashboardNavigation, wlmNavigation, salesNavigation];
```

# 5. Frontend Folder Structure

```
src/
└── features/
    └── wlm/
        ├── overview/
        │   ├── pages/
        │   │   └── WlmOverviewPage.tsx
        │   ├── components/
        │   │   ├── WlmLatestRunSummary.tsx
        │   │   ├── WlmSummaryCards.tsx
        │   │   ├── WlmWorkloadSummary.tsx
        │   │   └── GenerateWlmDialog.tsx
        │   ├── hooks/
        │   │   └── useLatestWlmRun.ts
        │   └── services/
        │       └── wlm-overview.api.ts
        │
        ├── history/
        │   ├── pages/
        │   │   ├── WlmHistoryPage.tsx
        │   │   └── WlmRunDetailsPage.tsx
        │   ├── components/
        │   │   ├── WlmHistoryTable.tsx
        │   │   ├── WlmRunDetails.tsx
        │   │   └── WlmRunMeta.tsx
        │   ├── hooks/
        │   │   ├── useWlmSessions.ts
        │   │   └── useWlmResult.ts
        │   └── services/
        │       └── wlm-history.api.ts
        │
        ├── components/
        │   ├── WlmResultTable.tsx
        │   ├── WlmSummaryCards.tsx
        │   ├── WlmDownloadButton.tsx
        │   ├── WlmStatusBadge.tsx
        │   └── WlmValidationError.tsx
        │
        ├── services/
        │   ├── wlm-upload.api.ts
        │   ├── wlm-generation.api.ts
        │   └── wlm-result.api.ts
        │
        ├── hooks/
        │   └── useWlmGeneration.ts
        ├── types/
        │   ├── wlm-session.types.ts
        │   ├── wlm-result.types.ts
        │   └── wlm-api.types.ts
        ├── routes.tsx
        ├── navigation.ts
        └── index.ts
```

**Boundary:** Generic Button, Dialog, DataTable, Skeleton, EmptyState, Toast and ErrorBanner remain in Platform shared components. WLM-specific composite components stay inside features/wlm.

# 6. Overview Page

Overview is the WLM landing page. Its primary responsibility is to display the complete details of the most recent successful WLM run.

## 6.1 Layout

```
WLM Overview                                    [ Generate WLM ]

Latest Run
Generated At: <generated_at>
Status: VALID

Summary Cards
Total APIs | Entry APIs | Internal APIs | Mixed APIs

Workload Summary
Total Observed Requests
Total Internal Workload
Total External Workload
Workload Amplification

API Workload Details
API Name | Total | Internal | External | Classification

[ Download WLM ]
```

## 6.2 Overview Data

- Find the newest successful WLM session.
- Retrieve the complete result for that session.
- Display summary metrics returned by the backend.
- Display the API-level workload result using the shared DataTable.
- Use the current session_id for Download WLM.
- Refresh automatically after a new generation succeeds.

## 6.3 Empty State

```
No WLM runs available

Generate your first workload model to see the
WLM analysis and workload details here.

[ Generate WLM ]
```

**Empty-state rule:** Do not display misleading zero-value metrics when there is no successful run.

# 7. Generate WLM Dialog

Generate WLM is a dialog launched from Overview. The dialog accepts the two required files and invokes the existing WLM upload and generation API sequence.

## 7.1 Dialog UI

```
Generate WLM
--------------------------------------------------

Production Metrics
Excel file
[ Drop file / Browse ]

Dependency Mapping
JSON file
[ Drop file / Browse ]

Selected files
metrics.xlsx ✓
dependencies.json ✓

[ Cancel ]  [ Generate WLM ]
```

## 7.2 File Inputs

| **Input** | **Required** | **Type** | **Validation Owner** |
|---|---|---|---|
| Production Metrics | Yes | Excel | Backend WLM validation |
| Dependency Mapping | Yes | JSON | Backend WLM validation |

## 7.3 Client State

| **State** | **Owner** |
|---|---|
| Dialog open/closed | Local React state |
| Selected metrics file | Local React state |
| Selected dependency file | Local React state |
| Upload/generation progress | TanStack Query mutation state |
| Validation/API error | Mutation error state |

## 7.4 Generation Sequence

1. Open Generate WLM dialog.
2. Select production metrics Excel.
3. Select dependency JSON.
4. Perform basic client-side required-file validation.
5. POST /wlm/upload/metrics.
6. Receive session_id.
7. POST /wlm/upload/dependencies/{session_id}.
8. POST /wlm/generate/{session_id}.
9. On success, invalidate WLM sessions/latest queries.
10. Close the dialog.
11. Refresh Overview and display the newly generated run.
12. Show a success toast.

**Backend contract:** The upload and generate operations remain separate because the existing WLM API intentionally supports independent validation and session-based workflows.

**Base path note:** The frontend API client uses `VITE_API_BASE_URL`; in this project `.env.development` points to `http://localhost:8000/api/v1`, so requests to `/wlm/...` resolve to `/api/v1/wlm/...` at runtime.

# 8. History Page

History displays all available successfully generated WLM runs. It is the archive and selection surface for previously generated models.

## 8.1 History Layout

```
WLM History                                    [ Generate WLM ]

Search / optional filters

Generated At | Status | APIs | Requests | Internal | External | Amplification | View
<rows>

Pagination
```

## 8.2 History Behavior

- Load runs from GET /wlm/sessions.
- Use server-provided summary metrics for list display.
- Do not fetch every complete WLM result for the list.
- Selecting a row navigates to /wlm/history/:sessionId.
- History may expose Generate WLM as a convenience action, but generation remains a dialog action.

## 8.3 Empty State

```
No WLM runs found

Generate a WLM to create the first run.

[ Generate WLM ]
```

# 9. Run Details Page

The Run Details page displays the complete WLM result for a selected historical session.

## 9.1 Route

```
/wlm/history/:sessionId
```

## 9.2 Sections

- Breadcrumb: WLM > History > Run Details.
- Run metadata: session_id, generated_at, status.
- Summary metrics.
- Workload summary.
- API workload DataTable.
- Download WLM action.
- Retry/error state if the result cannot be loaded.

## 9.3 Reusable Result Components

```
WlmResultView
  +-- WlmRunMeta
  +-- WlmSummaryCards
  +-- WlmWorkloadSummary
  +-- WlmResultTable
  +-- WlmDownloadButton

Used by:
  WlmOverviewPage
  WlmRunDetailsPage
```

**Design rule:** Result rendering is WLM-specific and reusable within the WLM feature; it should not be moved into Platform-global components.

# 10. Existing WLM API Contract

| **Endpoint** | **Method** | **Frontend Purpose** | **State Type** |
|---|---|---|---|
| /wlm/upload/metrics | POST | Upload metrics Excel | Mutation |
| /wlm/upload/dependencies/{session_id} | POST | Upload dependency JSON | Mutation |
| /wlm/generate/{session_id} | POST | Run full WLM generation | Mutation |
| /wlm/result/{session_id} | GET | Retrieve complete result | Query |
| /wlm/result/{session_id}/excel | GET | Download Excel report | Download |
| /wlm/sessions | GET | List generated sessions | Query |
| /wlm/health | GET | Health check | Optional |

## 10.1 API Client Rule

WLM services must use the Platform central API client. No WLM component may create a separate Axios/fetch client.

```ts
import { apiClient } from "@/services/api/api-client";

export const uploadMetrics = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return apiClient.post("/wlm/upload/metrics", formData);
};
```

# 11. TanStack Query Design

TanStack Query is the source of truth for WLM server data. WLM results and sessions must not be copied into a global UI store.

## 11.1 Query Keys

```
["wlm", "sessions"]
["wlm", "result", sessionId]
["wlm", "latest"]
```

## 11.2 Query/Mutation Map

| **Hook** | **Purpose** | **Invalidation** |
|---|---|---|
| useWlmSessions | History and latest-session discovery | After generation success |
| useWlmResult(sessionId) | Complete run details | Refetched when explicitly invalidated/refetched |
| uploadMetrics | Upload metrics file | None |
| uploadDependencies | Upload dependency JSON | None |
| generateWlm | Generate final WLM | Sessions/latest |

## 11.3 Success Invalidation

```ts
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: ["wlm", "sessions"] });
  queryClient.invalidateQueries({ queryKey: ["wlm", "latest"] });
  toast.success("WLM generated successfully");
  closeDialog();
}
```

## 11.4 Latest Run

The current WLM API provides GET /wlm/sessions sorted newest-first. The frontend can use the newest successful session from that response and then retrieve its complete result with GET /wlm/result/{sessionId}. A dedicated latest endpoint is not required for this implementation.

# 12. Type Model

```ts
export type WlmStatus = "VALID" | "REJECTED";

export type WlmClassification =
  | "ENTRY"
  | "INTERNAL"
  | "MIXED";

export interface WlmSummary {
  total_apis: number;
  entry_api_count: number;
  internal_api_count: number;
  mixed_api_count: number;
  total_observed_requests: number;
  total_internal_workload: number;
  total_external_workload: number;
  workload_amplification: number;
}

export interface WlmApiResult {
  name: string;
  total: number;
  internal: number;
  external: number;
  classification: WlmClassification;
  parents: string[];
  children: string[];
}

export interface WlmResult {
  status: WlmStatus;
  session_id: string;
  generated_at: string;
  summary: WlmSummary;
  apis: WlmApiResult[];
}

export interface WlmSession {
  session_id: string;
  status: WlmStatus;
  generated_at: string;
  summary: WlmSummary;
}
```

**Schema rule:** Final frontend types must be aligned with the actual backend/OpenAPI schema. The above represents the existing result contract documented in the WLM TDD.

# 13. Error Handling

| **Scenario** | **UI Behavior** |
|---|---|
| Missing metrics file | Required-field feedback; Generate disabled. |
| Missing dependency file | Required-field feedback; Generate disabled. |
| Malformed Excel/JSON | Show backend parsing/validation message in the dialog. |
| Unknown API dependency | Show business-level WLM validation error. |
| Circular dependency | Show business-level validation error. |
| Invalid workload | Show affected API and backend message. |
| Total mismatch | Show expected and actual values returned by backend. |
| Upload too large | Show backend upload-size error. |
| Generation failure | Keep dialog open; show retry/correction action. |
| History failure | Show ErrorBanner and Retry. |
| Result failure | Show ErrorBanner and Retry/back navigation. |
| No history | Show EmptyState. |
| Download failure | Show actionable toast/error feedback. |

## 13.1 Business Error Example

```
WLM Validation Failed

API: Update Reservation
Observed Total: 80
Internal: 50
External: 40

Expected:
80 = 50 + 40

Actual:
80 != 90
```

**Rule:** The frontend displays structured backend business errors. It does not re-derive or silently correct WLM calculations.

# 14. Shared Platform Components

| **Shared Component** | **WLM Usage** |
|---|---|
| PageHeader | Overview and History titles/actions. |
| Dialog | Generate WLM upload workflow. |
| DataTable | History and WLM API result tables. |
| Button | Generate, View, Download, Retry. |
| Skeleton | Loading states. |
| EmptyState | No runs. |
| ErrorBanner | API/validation error states. |
| Toast | Success and transient feedback. |
| Breadcrumb | History → Run Details. |
| StatusBadge | VALID/REJECTED and classification. |

# 15. WLM Result DataTable

| **Column** | **Source** | **Presentation** |
|---|---|---|
| API Name | apis[].name | Text |
| Total | apis[].total | Number |
| Internal | apis[].internal | Number |
| External | apis[].external | Number |
| Classification | apis[].classification | Status badge |

**Data ownership:** The shared DataTable owns generic table interaction. WLM owns only its column definitions, data mapping and WLM-specific presentation.

# 16. Responsive and Accessibility Design

## 16.1 Responsive

- Minimum supported width: 375px.
- Use the Platform responsive off-canvas sidebar.
- Generate WLM dialog must fit mobile screens without horizontal overflow.
- Upload controls must remain usable by touch.
- Summary cards should stack/wrap on smaller screens.
- WLM tables must use the Platform DataTable mobile behavior.
- Download and primary actions must remain discoverable.
- Interactive controls must maintain a minimum 44×44px effective touch target.

## 16.2 Accessibility

- File inputs have accessible labels.
- Dialog focus is trapped and restored correctly.
- Keyboard users can operate the entire Generate WLM dialog.
- Validation/error feedback is programmatically accessible where required.
- Table headers are semantically associated with columns.
- Status is not communicated by color alone.
- Buttons have meaningful accessible names.

# 17. State Ownership

| **State** | **Owner** | **Examples** |
|---|---|---|
| Server state | TanStack Query | Sessions, result, generation lifecycle. |
| Dialog state | Local React state | Open/close. |
| Selected files | Local React state | Metrics and dependency files. |
| Mutation state | TanStack Query | Uploading/generating/error. |
| Global UI state | Platform store | Sidebar/theme. |
| Transient table UI | Local component state | Search or UI-only filters unless URL sync is later chosen. |

# 18. Backend Preservation

The existing WLM backend remains authoritative for business processing. The frontend does not duplicate metrics validation, dependency graph construction, entry API identification, internal/external traffic calculation, consistency validation, classification or result generation.

```
Existing WLM flow

Input parsing
  -> Metrics validation
  -> Dependency validation
  -> Dependency graph
  -> Entry API identification
  -> Traffic calculation
  -> WLM consistency validation
  -> Classification
  -> Aggregation
  -> Result building
  -> JSON/Excel output
```

**Implementation constraint:** Integrating WLM into the Platform UI must not alter the existing WLM business/domain implementation.

# 19. Implementation Sequence

1. Verify Platform shell, route registry, navigation registry, shared UI, API client and TanStack Query are available.
2. Create src/features/wlm.
3. Create wlmRoutes and wlmNavigation.
4. Register WLM in the Platform route and navigation aggregators.
5. Create typed WLM API service functions.
6. Create WLM TanStack Query hooks.
7. Create reusable WLM result components.
8. Implement WlmOverviewPage.
9. Implement GenerateWlmDialog.
10. Implement upload → dependency upload → generate mutation sequence.
11. Invalidate sessions/latest queries after successful generation.
12. Refresh Overview with the newly generated run.
13. Implement WlmHistoryPage.
14. Implement WlmRunDetailsPage.
15. Implement Excel download.
16. Implement loading, empty, validation and error states.
17. Verify breadcrumbs, active navigation and lazy loading.
18. Verify responsive behavior at 375px, 768px and desktop.
19. Add tests.
20. Complete acceptance and Definition of Done checks.

# 20. Testing Strategy

## 20.1 Unit Tests

- Latest-session selection logic.
- WLM API response mapping.
- Query key construction.
- Download helper.
- Route/navigation registration.

## 20.2 Component Tests

- Generate dialog open/close behavior.
- Generate disabled until both files are selected.
- Selected file display.
- Loading/duplicate-submit prevention.
- Backend error display.
- Overview latest-run rendering.
- Overview empty state.
- History table rendering.
- History row navigation.
- Run details rendering.
- Download action.

## 20.3 Integration Tests

- Generate dialog + TanStack Query + WLM API service.
- Successful generation invalidates sessions/latest queries.
- Overview refreshes after generation.
- History loads from sessions endpoint.
- Run details loads the selected result.
- Retry and error normalization work correctly.

## 20.4 E2E Tests

1. Open WLM Overview.
2. Verify empty state when no runs exist.
3. Open Generate WLM.
4. Upload Excel and JSON.
5. Generate WLM.
6. Verify Overview refreshes with the new run.
7. Verify summary and API details.
8. Download latest WLM Excel.
9. Open History.
10. Verify generated run appears.
11. Open the run.
12. Verify complete details.
13. Download historical WLM Excel.
14. Verify responsive and keyboard behavior.

# 21. Performance Considerations

- WLM pages are lazy-loaded.
- History uses session summary data and does not fetch every full result.
- Complete result is fetched only for Overview's latest run and the selected historical run.
- TanStack Query avoids unnecessary duplicate requests.
- The browser does not perform WLM calculations.
- Large result tables use the shared DataTable strategy.

# 22. Security and File Handling

- Client-side file checks are usability checks only; backend validation remains authoritative.
- Do not store uploaded file contents in localStorage or global state.
- Do not trust filename/extension as proof of file validity.
- Use the Platform API boundary for downloads.
- Do not expose internal backend implementation details beyond the defined error contract.
- Do not log uploaded file contents.

# 23. Acceptance Criteria

| **ID** | **Acceptance Criteria** |
|---|---|
| WLM-UI-01 | WLM appears in the Platform sidebar from registry metadata. |
| WLM-UI-02 | Overview is available at /wlm. |
| WLM-UI-03 | Overview displays complete details of the latest successful run. |
| WLM-UI-04 | Overview provides Generate WLM. |
| WLM-UI-05 | Generate WLM opens a dialog with both required file inputs. |
| WLM-UI-06 | Generation requires both files. |
| WLM-UI-07 | Frontend uses the existing upload/dependencies upload/generate API sequence. |
| WLM-UI-08 | Backend validation errors are rendered clearly. |
| WLM-UI-09 | Successful generation refreshes Overview automatically. |
| WLM-UI-10 | Overview provides Download WLM. |
| WLM-UI-11 | History is available at /wlm/history. |
| WLM-UI-12 | History displays all available sessions. |
| WLM-UI-13 | Selecting a run navigates to /wlm/history/:sessionId. |
| WLM-UI-14 | Run details display the complete selected result. |
| WLM-UI-15 | Run details provide Download WLM. |
| WLM-UI-16 | Server state is managed with TanStack Query. |
| WLM-UI-17 | All WLM HTTP calls use the Platform central API client. |
| WLM-UI-18 | Routes are lazy-loaded. |
| WLM-UI-19 | No direct cross-feature imports exist. |
| WLM-UI-20 | Loading, empty, validation-error, API-error and success states exist. |
| WLM-UI-21 | Shared DataTable is used for WLM tables. |
| WLM-UI-22 | Responsive behavior works from 375px. |
| WLM-UI-23 | Accessibility requirements are verified. |
| WLM-UI-24 | Light and dark themes work. |

# 24. Definition of Done

- WLM is registered through the Platform route/navigation contracts.
- Sidebar contains only Overview and History under WLM.
- Generate WLM is a dialog action.
- History run details use a session-specific route.
- TanStack Query owns WLM server state.
- All WLM HTTP calls use the central API client.
- Existing WLM backend/domain logic remains unchanged.
- Overview correctly shows the latest run.
- History correctly shows available runs.
- Run details correctly show the selected run.
- Excel download works for latest and historical runs.
- Loading/empty/error/success states are complete.
- Routes are lazy-loaded and feature isolation is respected.
- Shared Platform components are used.
- Responsive behavior is verified at 375px, 768px and desktop.
- Light/dark themes are verified.
- Accessibility is verified.
- Unit/component/integration/E2E tests are passing.

# 25. Final Architecture Summary

```
PLATFORM UI
  |
  +----------------------+----------------------+
  |                                              |
Application Shell                        Shared Services
  |                                              |
Sidebar / Header / Breadcrumb            API Client / Query
  |                                              |
  +----------------------+----------------------+
                         |
                    WLM MODULE
                         |
              +----------+----------+
              |                     |
          Overview               History
              |                     |
      Latest Run Details      All Available Runs
              |                     |
        [ Generate WLM ]         Select Run
              |                     |
        Generate Dialog        Run Details
              |     |                |
          Excel  JSON        Complete Result
              |     |                |
              +--> Generate <--+   [Download]
                         |
                Existing WLM API
```

# 26. Final Design Decision

The final Platform integration model is: WLM is one feature module with two navigation areas — Overview and History. Overview is the dashboard for the latest run and contains the Generate WLM action. Generate WLM is implemented as a dialog for uploading the two required files and starting generation. History lists all available runs. Selecting a run opens a run-specific details route with the complete result and a download action. The existing WLM backend and business/domain processing remain unchanged.

**End of Document**