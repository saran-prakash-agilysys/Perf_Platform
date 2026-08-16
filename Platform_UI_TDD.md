**Technical Design Document**

**Platform UI — Modular Frontend Architecture**

Version 1.1

| **Document Item** | **Value** |
|---|---|
| Document Type | Technical Design Document (TDD) |
| Source | Platform UI Functional Requirement Document (FRD), Version 1.0 |
| Frontend | React + TypeScript + Vite |
| UI Framework | shadcn/ui + Tailwind CSS |
| Backend | FastAPI REST API |
| Routing | React Router |
| Server State | TanStack Query |
| Client/UI State | Lightweight store (e.g. Zustand) |
| Icon System | lucide-react |
| Target Architecture | Single modular frontend application; no micro-frontends |
| Primary Goal | Reusable, scalable module/submodule platform with consistent UX |

# 1. Document Purpose

This Technical Design Document translates the Platform UI FRD into an implementable frontend architecture. It defines the application layers, module registration model, routing and navigation composition, shared component boundaries, API integration, state management, UX behavior, responsive behavior, testing strategy, and the procedure for adding modules.

The design preserves the FRD's central architectural principle: the platform is one React application composed of independent modules, where modules may contain submodules and each module contributes its own routes and navigation metadata.

## 1.1 Design Goals

- Provide one persistent application shell for all modules.
- Keep modules independently organized under src/features without direct cross-module imports.
- Make module addition predictable: module folder + module-level route/navigation exports + two registry imports.
- Centralize shared UI primitives and generic platform components.
- Centralize HTTP communication through one API client.
- Use TanStack Query as the single source of truth for server state.
- Persist user UI preferences such as theme and sidebar state using local storage.
- Support responsive behavior down to 375px.
- Enforce consistent UX patterns for feedback, empty states, data tables, dialogs, and accessibility.

## 1.2 Non-Goals

- Authentication, authorization, and role-based access control are outside the current FRD scope.
- Backend business logic beyond the API contract is outside this frontend TDD.
- Multi-tenancy is outside the current scope.
- Internationalization is not required for the initial implementation.
- Micro-frontends are intentionally not introduced for the current single-developer/team scale.

# 2. Architecture Overview

The application follows a layered modular frontend architecture. The shell and platform layers provide cross-cutting behavior; the feature layer contains business modules; shared components provide reusable presentation primitives; and the service layer provides the single HTTP boundary.

```
Browser
  |
  v
App Entry / Providers
  |
  +--> Router --------------------> Module Routes
  |                                     |
  |                                     +--> Submodule Routes
  |                                     +--> Page Components
  |
  +--> App Layout
  |     +--> Sidebar <-- Navigation Registry
  |     +--> Top Bar
  |     +--> Breadcrumbs <-- Route + Registry Metadata
  |     +--> Main Outlet
  |
  +--> Shared UI / Forms / Feedback / Data Display
  |
  +--> Feature Modules
  |     +--> Pages
  |     +--> Components
  |     +--> Hooks
  |     +--> Services
  |     +--> Stores
  |     +--> Types
  |
  +--> API Service Layer
        +--> API Client
        +--> Interceptors
        +--> Error Normalization
        +--> FastAPI
```

## 2.1 Architectural Principles

| **Principle** | **Implementation Rule** |
|---|---|
| Module ownership | Business functionality lives under src/features/\<module\>. |
| No feature coupling | A feature must not import another feature's files directly. |
| Shared abstractions | Reusable UI belongs in components/*; reusable HTTP belongs in services/api. |
| Registry-driven navigation | Sidebar and route composition consume module metadata rather than hardcoded per-module markup. |
| Single HTTP boundary | All HTTP calls use services/api/api-client.ts. |
| Server-state ownership | TanStack Query owns fetched/cached server data. |
| Local UI-state ownership | Global UI preferences use the UI store; feature-specific transient state stays local to the feature. |
| Lazy loading | Feature/submodule pages are loaded through route-level dynamic imports. |
| Consistent visual system | Tailwind tokens/theme variables and shared components are the only supported styling mechanisms. |
| Accessibility by default | shadcn/Radix primitives plus keyboard/focus behavior form the baseline. |

# 3. Application Layer Design

## 3.1 Entry Point

main.tsx initializes the React application and mounts the provider hierarchy. The application should not contain business-module initialization logic.

```tsx
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>
);
```

## 3.2 Provider Hierarchy

The provider order should make dependencies explicit and keep global infrastructure at the application boundary.

```tsx
<QueryClientProvider>
  <ThemeProvider>
    <App />
  </ThemeProvider>
</QueryClientProvider>
```

In the current implementation, `App` renders `RouterProvider` with a router created via `createBrowserRouter(appRoutes)`.

## 3.3 Application Shell

- AppLayout: persistent sidebar, top bar, breadcrumb area, and route outlet.
- BlankLayout: standalone pages without sidebar/top bar.
- ErrorLayout: 404/500 and other application-level failure pages.
- The shell remains mounted while module content changes.
- The sidebar collapses to icon-only mode on desktop and becomes an off-canvas drawer below the md breakpoint.
- The main content area must avoid layout shifts when navigation state changes.

# 4. Module Architecture

## 4.1 Module Contract

Every feature module exposes a small public contract through index.ts. The public contract consists of route definitions and navigation metadata. The module may internally contain pages, components, hooks, services, stores, and types.

```ts
// features/sales/index.ts
export { salesRoutes } from "./routes";
export { salesNavigation } from "./navigation";
```

## 4.2 Module With Submodules

```
features/
└── sales/
    ├── orders/
    │   ├── pages/
    │   ├── components/
    │   ├── hooks/
    │   ├── services/
    │   ├── store/
    │   └── types/
    ├── invoices/
    │   ├── pages/
    │   ├── components/
    │   ├── hooks/
    │   ├── services/
    │   └── types/
    ├── routes.tsx
    ├── navigation.ts
    └── index.ts
```

## 4.3 Flat Module

```
features/
└── dashboard/
    ├── pages/
    │   └── DashboardPage.tsx
    ├── components/
    ├── hooks/
    ├── services/
    ├── types/
    ├── routes.tsx
    ├── navigation.ts
    └── index.ts
```

## 4.4 Module Registry

The registry is an aggregation point rather than a business-logic container. It imports module route/navigation exports and exposes them to the router and sidebar.

```ts
// app/router/routes.tsx
import { salesRoutes } from "@/features/sales";
import { dashboardRoutes } from "@/features/dashboard";
import { wlmRoutes } from "@/features/wlm";

export const appRoutes = [
  ...dashboardRoutes,
  ...wlmRoutes,
  ...salesRoutes,
];

// app/navigation/navigation.config.ts
import { salesNavigation } from "@/features/sales";
import { dashboardNavigation } from "@/features/dashboard";
import { wlmNavigation } from "@/features/wlm";

export const navigationItems = [
  dashboardNavigation,
  wlmNavigation,
  salesNavigation,
];
```

## 4.5 Module Isolation Rules

- No import from one src/features/* folder into another src/features/* folder.
- Cross-module data access must use shared API contracts, a shared service, or an explicitly approved global store mechanism.
- A feature may import from components/ui, components/shared, components/forms, components/feedback, components/data-display, hooks, lib, and types.
- Generic shared components must not import from features/*.
- Module-specific components stay inside the owning feature.

# 5. Routing Design

## 5.1 Route Hierarchy

React Router route objects mirror the module → submodule hierarchy. The route structure must remain aligned with the navigation registry so breadcrumbs, active navigation, and route titles can be derived consistently.

```
/wlm
/wlm/history
/wlm/history/:sessionId

/sales
/sales/orders
/sales/invoices

/
```

## 5.2 Lazy Loading

```tsx
const OrderListPage = lazy(
  () => import("./orders/pages/OrdersListPage")
);

const salesRoutes = {
  path: "/sales",
  children: [
    {
      path: "orders",
      element: <OrderListPage />
    }
  ]
};
```

The exact route-object implementation can vary, but the design requirement is that page bundles are fetched on navigation rather than included in the initial bundle.

## 5.3 Route Metadata

Route metadata should be available for page title, breadcrumb label, navigation identity, and future optional authorization metadata without coupling these concerns to page rendering.

```ts
type RouteMeta = {
  id: string;
  label: string;
  module: string;
  submodule?: string;
  breadcrumb?: string;
  title?: string;
};
```

## 5.4 404 and Error Handling

- Unknown paths render the ErrorLayout/Not Found page.
- Lazy-load failures and route-level failures are handled through React Router `errorElement` and wildcard fallback routes.
- Data-fetch errors are handled closer to the page/query boundary and show a retryable error state.
- The user should never see an unstyled blank screen for an expected loading or API failure state.

# 6. Navigation, Sidebar & Breadcrumb Design

## 6.1 Navigation Model

```ts
type NavItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  path: string;
  children?: NavItem[];
};
```

- Module-level items may contain children representing submodules.
- Sidebar active state is computed from the current location.
- Parent modules expand when a descendant route is active.
- Collapse/expand state is persisted in local storage.
- Icons are sourced only from lucide-react.

## 6.2 Breadcrumb Resolution

Breadcrumbs are derived from the active route and registry metadata. The navigation utility resolves each route segment to a display label and optional parent path.

```
Dashboard
Sales
Sales > Orders
Sales > Orders > Order Details
```

## 6.3 Command Palette

Command palette support (Cmd/Ctrl+K) is a planned enhancement and is not part of the current implementation baseline.

## 6.4 Keyboard Shortcuts

| **Shortcut** | **Action** |
|---|---|
| Escape | Close dialog/palette/drawer where applicable |
| Tab / Shift+Tab | Move through focusable controls |
| Enter / Space | Activate focused action |

# 7. Shared Component Architecture

## 7.1 Component Layers

| **Location** | **Responsibility** | **Examples** |
|---|---|---|
| components/ui | shadcn-generated primitives; do not directly modify generated output | Button, Dialog, Input, DropdownMenu |
| components/shared | Generic app-level composites | PageHeader, EmptyState, ConfirmDialog, StatusBadge |
| components/forms | Reusable form composition and validation presentation | FormField, FormError, FormSection |
| components/feedback | User/system feedback | Toast, LoadingSkeleton, ErrorBanner |
| components/data-display | Tables, lists, charts and display patterns | DataTable, chart wrappers |
| platform/* | Shell/navigation-aware components | Header, Sidebar, Breadcrumb, PageContainer |

## 7.2 Styling Contract

- Use Tailwind utility classes and centralized CSS variables/tokens.
- Do not create per-page color/spacing/type scales.
- Theme tokens must support light and dark modes.
- Interactive states should use shared variants and transition durations in the approximately 150–250ms range.
- Use a single icon library: lucide-react.
- Avoid inline styles except where a dynamic runtime value genuinely requires them.

## 7.3 Toast and Confirmation Rules

- Save/submit/update/delete operations produce a success or failure toast.
- Delete and other destructive actions require ConfirmDialog before mutation.
- The confirmation dialog must clearly identify the action and allow cancellation.
- Loading state is shown while a mutation is in flight.
- Buttons should prevent duplicate submissions while the request is pending.

# 8. Data Display Architecture

## 8.1 Shared DataTable

DataTable is the common table abstraction for list pages. Individual modules provide column definitions and data/query adapters rather than reimplementing sorting, filtering, pagination, or row interaction patterns.

```tsx
<DataTable
  columns={orderColumns}
  data={orders}
  pagination={pagination}
  sorting={sorting}
  filters={filters}
  onPaginationChange={setPagination}
  onSortingChange={setSorting}
/>
```

## 8.2 Table Responsibilities

- Sorting state and visual sort indicators.
- Filtering controls and consistent filter presentation.
- Pagination controls and page-size handling.
- Loading skeleton integration.
- Empty state integration.
- Error state integration.
- Keyboard/focus behavior for interactive rows and controls.
- Optional column visibility and density preferences.

## 8.3 Dashboard Visualization

Dashboard and summary pages should prefer cards, KPI summaries, and charts when these communicate information more effectively than a raw table. The FRD does not prescribe a specific charting library; the implementation should therefore select one shared chart abstraction rather than allowing each module to introduce its own chart library.

# 9. API Integration Layer

## 9.1 API Client

All HTTP communication passes through services/api/api-client.ts. Feature services must not instantiate their own Axios/fetch client.

```
services/
└── api/
    ├── api-client.ts
    ├── api-errors.ts
    ├── api-types.ts
    └── interceptors.ts
```

## 9.2 API Client Responsibilities

- Configure the FastAPI base URL from environment configuration.
- Apply shared headers.
- Normalize response/error behavior.
- Provide a consistent request interface to feature services.
- Expose typed response contracts.
- Centralize interceptors and cross-cutting HTTP behavior.

## 9.3 Feature API Service

```ts
// features/sales/orders/services/orders.api.ts
export const ordersApi = {
  list: (params: OrderListParams) =>
    apiClient.get<OrderListResponse>("/sales/orders", { params }),

  getById: (id: string) =>
    apiClient.get<Order>(`/sales/orders/${id}`),

  create: (payload: CreateOrderRequest) =>
    apiClient.post<Order>("/sales/orders", payload),
};
```

## 9.4 Error Contract

```ts
type ApiError = {
  code: string;
  message: string;
  status: number;
  details?: unknown;
  correlationId?: string;
};
```

The FRD requires a common ApiError shape so modules can handle failures consistently. Exact backend error fields are not defined by the FRD and must be finalized against the FastAPI API contract.

# 10. Server State & Client State

## 10.1 TanStack Query

TanStack Query owns all data retrieved from FastAPI, including caching, refetching, loading state, and mutation lifecycle.

```ts
const ordersQuery = useQuery({
  queryKey: ["sales", "orders", { page, filters, sort }],
  queryFn: () => ordersApi.list({ page, filters, sort }),
});
```

## 10.2 Query Key Convention

Query keys are namespaced by module and submodule to avoid collisions and make invalidation predictable.

```
["sales", "orders", "list", { filters, sort, page }]
["sales", "orders", "detail", orderId]
```

## 10.3 Zustand / UI Store

The global lightweight store is reserved for UI state such as sidebar state, theme preference, and other truly global client state.

```ts
type UiState = {
  sidebarCollapsed: boolean;
  theme: "light" | "dark" | "system";
  setSidebarCollapsed: (value: boolean) => void;
  setTheme: (theme: UiState["theme"]) => void;
};
```

## 10.4 State Ownership Matrix

| **State** | **Owner** |
|---|---|
| FastAPI list/detail data | TanStack Query |
| Request loading/error status | TanStack Query |
| Global sidebar collapsed state | UI store + localStorage |
| Theme preference | ThemeProvider/store + localStorage |
| Selected rows in one table | Feature/page local state unless shared |
| Temporary form input | Form/local component state |
| Table filter/sort/pagination | Feature/page state; optionally URL state if later required |
| Recent navigation | Planned (not currently persisted) |

# 11. UX/UI Technical Design

## 11.1 Visual Design System

- shadcn/ui primitives form the base component language.
- Tailwind CSS provides layout, spacing, typography, responsive utilities, and variants.
- CSS variables define semantic color tokens for light/dark themes.
- A single type scale and spacing scale are used throughout the application.
- No page-specific design system is allowed.

## 11.2 Interaction Feedback

- Hover, focus, active and disabled states must be visually distinct.
- Transitions should generally fall within 150–250ms.
- Loading controls should show pending state and prevent duplicate actions.
- Success/failure toasts confirm completed mutations.
- Destructive actions require explicit confirmation.

## 11.3 Empty & First-Use States

Every list/table page must define an EmptyState with an explanatory message and a primary next action. First-use guidance should be dismissible and persisted so the same callout does not repeatedly appear after dismissal.

## 11.4 Personalization Persistence

- Theme preference persists in localStorage.
- Sidebar expanded/collapsed state persists in localStorage.
- Table density and column visibility preferences persist in localStorage where supported.
- Persisted keys should use a platform prefix to avoid collisions.

```
platform-ui:theme
platform-ui:sidebar
platform-ui:table:<module>:<submodule>:<tableId>
```

# 12. Responsive & Accessibility Design

## 12.1 Responsive Breakpoints

| **Viewport** | **Behavior** |
|---|---|
| < 768px / below md | Sidebar becomes off-canvas drawer; compact layout. |
| 375–767px | Supported minimum application width; touch-friendly controls. |
| 768px+ | Desktop/sidebar layout available. |
| Large desktop | Content width and density remain controlled to avoid excessive line lengths. |

## 12.2 Touch Targets

Interactive controls on mobile must provide a minimum 44×44px effective tap area. Destructive or critical actions must be separated or protected from accidental taps.

## 12.3 Accessibility

- Keyboard navigation must work for sidebar, command palette, dialogs, forms, and tables.
- Keyboard navigation must work for sidebar, dialogs, forms, and tables.
- Focus must remain visible and logical.
- Dialogs must trap focus while open and restore focus after close.
- Controls require accessible names/labels.
- Color must not be the only indicator of state.
- shadcn/Radix primitives should be preferred for accessible interaction patterns.

# 13. Loading, Empty, Error & Success State Model

| **State** | **UI Pattern** | **Required Behavior** |
|---|---|---|
| Initial loading | Skeleton | Reserve layout space; avoid blank page. |
| Refreshing | Subtle pending indicator | Keep existing data visible when possible. |
| Empty | EmptyState | Explain why and provide next action. |
| API error | ErrorBanner / page error state | Show useful message and Retry. |
| Mutation pending | Disabled/loading action | Prevent duplicate submission. |
| Mutation success | Toast | Confirm operation. |
| Mutation failure | Error toast/banner | Explain failure without exposing raw technical errors. |
| 404 | ErrorLayout | Provide navigation back to a valid area. |
| Unexpected route/render error | Router errorElement + ErrorLayout | Prevent full blank-screen failure. |

# 14. Final Folder Structure

```
platform-ui/
├── public/
│   ├── favicon.ico
│   ├── logo.svg
│   └── assets/
│
├── src/
│   ├── app/
│   │   ├── config/
│   │   │   ├── app.config.ts
│   │   │   ├── constants.ts
│   │   │   └── environment.ts
│   │   ├── providers/
│   │   │   ├── AppProviders.tsx
│   │   │   ├── TanStackQueryProvider.tsx
│   │   │   └── ThemeProvider.tsx
│   │   ├── router/
│   │   │   ├── index.tsx
│   │   │   ├── routes.tsx
│   │   │   └── route.types.ts
│   │   ├── navigation/
│   │   │   ├── navigation.config.ts
│   │   │   ├── navigation.types.ts
│   │   │   └── navigation.utils.ts
│   │   └── App.tsx
│   │
│   ├── layouts/
│   │   ├── AppLayout.tsx
│   │   ├── BlankLayout.tsx
│   │   └── ErrorLayout.tsx
│   │
│   ├── platform/
│   │   ├── header/
│   │   ├── sidebar/
│   │   ├── breadcrumb/
│   │   ├── page/
│   │   └── navigation/
│   │
│   ├── features/
│   │   ├── wlm/
│   │   │   ├── overview/
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   └── services/
│   │   │   ├── history/
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   └── services/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── types/
│   │   │   ├── routes.tsx
│   │   │   ├── navigation.ts
│   │   │   └── index.ts
│   │   ├── sales/
│   │   │   ├── orders/
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── services/
│   │   │   │   ├── store/
│   │   │   │   └── types/
│   │   │   ├── invoices/
│   │   │   ├── routes.tsx
│   │   │   ├── navigation.ts
│   │   │   └── index.ts
│   │   └── dashboard/
│   │       ├── pages/
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── services/
│   │       ├── types/
│   │       ├── routes.tsx
│   │       ├── navigation.ts
│   │       └── index.ts
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── forms/
│   │   ├── feedback/
│   │   ├── data-display/
│   │   └── shared/
│   │
│   ├── services/
│   │   └── api/
│   │       ├── api-client.ts
│   │       ├── api-errors.ts
│   │       ├── api-types.ts
│   │       └── interceptors.ts
│   │
│   ├── store/
│   │   └── ui.store.ts
│   │
│   ├── hooks/
│   │   ├── useDebounce.ts
│   │   ├── useMediaQuery.ts
│   │   └── usePageTitle.ts
│   │
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── date.ts
│   │   ├── format.ts
│   │   └── validation.ts
│   │
│   ├── types/
│   │   ├── common.types.ts
│   │   ├── api.types.ts
│   │   └── pagination.types.ts
│   │
│   ├── assets/
│   │   └── agilysys_logo.png
│   │
│   ├── index.css
│   └── main.tsx
│
├── .env
├── .env.development
├── .env.production
├── components.json
├── package.json
├── vite.config.ts
├── tsconfig.json
├── eslint.config.js
├── README.md
└── .gitignore
```

# 15. Detailed Component Responsibilities

| **Component** | **Responsibility** | **Must Not Do** |
|---|---|---|
| AppLayout | Compose persistent shell and outlet | Contain module-specific business logic |
| Sidebar | Render registry-derived navigation and responsive drawer | Hardcode module menu items |
| Breadcrumb | Render route-derived ancestry | Maintain a separate hardcoded route tree |
| PageHeader | Render title/actions/context | Own API calls |
| DataTable | Shared table interaction pattern | Know business-specific APIs |
| EmptyState | Render empty collection guidance | Perform module navigation implicitly |
| ConfirmDialog | Standardize destructive confirmation | Execute business logic itself |
| ApiClient | Perform HTTP communication and normalize errors | Contain feature-specific endpoint functions |
| Feature API service | Define typed endpoint functions | Create another HTTP client |
| UI Store | Global UI preferences/state | Cache server responses |
| TanStack Query | Server data/cache/mutation lifecycle | Replace all transient form state |

# 16. Module Addition Procedure

1. Create src/features/\<module\>/.
2. If the module has multiple distinct areas, create one submodule folder per area.
3. Create the required pages, components, hooks, services, types, and optional store.
4. Create \<module\>/routes.tsx and compose all submodule routes.
5. Create \<module\>/navigation.ts with the module navigation item and child items.
6. Export routes and navigation from \<module\>/index.ts.
7. Add one module import and one route entry in app/router/routes.tsx.
8. Add one module import and one navigation entry in app/navigation/navigation.config.ts.
9. Implement the matching FastAPI router structure as required by the backend FRD/SOP.
10. Add unit/component tests next to source files and end-to-end coverage in the top-level tests folder where appropriate.
11. Verify lazy loading, navigation highlighting, breadcrumbs, loading/empty/error states, responsive behavior, and dark/light theme.
12. Verify the module does not import directly from another features/* folder.

## 16.1 Example Module Registration

```ts
// app/router/routes.tsx
import { salesRoutes } from "@/features/sales";

export const routes = [
  ...salesRoutes,
];

// app/navigation/navigation.config.ts
import { salesNavigation } from "@/features/sales";

export const navigationItems = [
  salesNavigation,
];
```

# 17. Testing Strategy

## 17.1 Unit Tests

- Navigation utilities: active route detection, breadcrumb resolution, parent expansion.
- Registry composition: route and navigation exports are correctly aggregated.
- Formatting/validation utilities.
- API error normalization.
- Store reducers/actions or store behavior where meaningful.

## 17.2 Component Tests

- DataTable sorting/filtering/pagination behavior.
- Sidebar collapse/expand and active state.
- Sidebar and keyboard navigation behavior.
- Dialogs and destructive confirmation.
- Empty/loading/error states.
- Theme and responsive interaction behavior where practical.

## 17.3 Integration Tests

- Feature page + TanStack Query + API service.
- Create/update/delete mutation lifecycle.
- Query invalidation after successful mutation.
- Error normalization and retry.

## 17.4 End-to-End Tests

- Navigate from module to submodule.
- Verify lazy-loaded route navigation.
- Verify sidebar state persistence.
- Verify theme persistence.
- Verify table sorting/filtering/pagination.
- Verify destructive confirmation flow.
- Verify 404/error layout.
- Verify mobile drawer behavior at the minimum supported width.

## 17.5 Test Placement

Unit/component tests are colocated next to their source file. A top-level tests/ directory is reserved for end-to-end tests spanning multiple modules.

# 18. Performance Design

- Initial bundle contains application shell and shared infrastructure only.
- Feature/submodule pages are lazy loaded.
- TanStack Query avoids redundant server requests through caching and query deduplication.
- Debounce high-frequency search/filter inputs where appropriate.
- Avoid unnecessary global state subscriptions; select only required store slices.
- Use skeletons to stabilize layout during loading.
- Keep shared components generic and avoid pulling feature dependencies into the shared bundle.
- Charts and other heavy visualization libraries should be loaded only by pages that need them where practical.

## 18.1 Performance Acceptance Targets

| **Metric/Area** | **Design Target** |
|---|---|
| Initial payload | Shell + shared layer only; feature bundles on demand. |
| First contentful paint | FRD target: under 2s on broadband. |
| Route navigation | Only target feature/submodule bundle fetched when lazy-loaded. |
| Layout stability | No jarring layout shifts during normal loading/interaction. |
| Rendering | Avoid rendering entire large datasets when pagination/server-side data can be used. |

# 19. Configuration & Environment

```
.env
VITE_API_BASE_URL=http://localhost:8000

.env.development
VITE_API_BASE_URL=http://localhost:8000

.env.production
VITE_API_BASE_URL=<deployment-specific-api-url>
```

- Only variables intentionally exposed to the Vite client should use the VITE_ prefix.
- Do not store secrets in frontend environment variables.
- Environment access should be centralized through app/config/environment.ts rather than scattered across feature code.

# 20. Error & Observability Design

- Normalize HTTP errors at the API boundary.
- Attach correlation/request identifiers when supplied by the backend.
- Log developer diagnostics without exposing sensitive implementation details to end users.
- Show user-friendly error messages and actionable retry options.
- Use route-level `errorElement` and ErrorLayout for unexpected route/render failures.
- The FRD does not define a specific logging/telemetry vendor; implementation of external observability is therefore left open.

# 21. Security Considerations

Authentication and authorization are explicitly out of scope in the FRD. The frontend must nevertheless follow baseline client-side security practices:

- Never embed backend secrets or private credentials in the frontend bundle.
- Do not trust client-side validation as a security boundary; FastAPI must validate requests.
- Avoid rendering unsanitized HTML unless a controlled sanitization strategy is introduced.
- Do not expose raw API error payloads when they may contain internal implementation details.
- Use HTTPS in production deployments.

If authentication/authorization is introduced later, route metadata and NavItem contracts can be extended with optional permission information without changing the overall registry architecture, consistent with the FRD's future consideration.

# 22. Requirement-to-Design Traceability

| **Requirement** | **FRD Requirement** | **Technical Design** |
|---|---|---|
| FR-1 | Application Shell | AppLayout, BlankLayout, ErrorLayout, platform/* |
| FR-2 | Module Registration | Module index.ts + route/navigation aggregators |
| FR-3 | Submodule Support | Nested feature folders + nested React Router routes + NavItem children |
| FR-4 | Routing | React Router + lazy route imports + ErrorLayout |
| FR-5 | Navigation & Sidebar | Navigation registry + Sidebar + UI store + localStorage |
| FR-6 | Breadcrumbs | navigation.utils.ts + route metadata |
| FR-7 | Page Titles | usePageTitle hook + route metadata |
| FR-8 | Shared Component Library | components/ui, shared, forms, feedback, data-display |
| FR-9 | API Integration | services/api + feature *.api.ts + TanStack Query |
| FR-10 | State Management | TanStack Query + UI store + feature-local state |
| FR-11 | Theming | ThemeProvider + index.css theme variables + localStorage |
| FR-12 | Error & Loading | Skeleton, ErrorBanner, router errorElement, ErrorLayout |
| FR-13 | Responsiveness | Tailwind breakpoints + mobile drawer + 375px minimum |
| FR-14 | Module Independence | No features/* cross-imports |
| UX-1 | Modern Visual Design | shadcn/ui + Tailwind tokens + lucide-react |
| UX-2 | Micro-interactions | shared variants, transitions, toast, ConfirmDialog |
| UX-3 | Discoverability | Sidebar, breadcrumbs, and route-driven discoverability (command palette planned) |
| UX-4 | Empty/Onboarding | EmptyState + persisted dismissal |
| UX-5 | Personalization | UI store + localStorage |
| UX-6 | Modern Data Display | DataTable + shared chart abstraction |
| UX-7 | Mobile/Touch | 44x44 touch targets + responsive action placement |
| UX-8 | Consistency | Shared component library and feature boundary rules |

# 23. Architecture Decision Records

| **Decision** | **Choice** | **Reason** |
|---|---|---|
| Frontend architecture | Modular monolith | FRD targets a single developer/team and explicitly avoids micro-frontends. |
| Routing | React Router | FRD explicitly requires React Router and nested route objects. |
| UI primitives | shadcn/ui | Required by FRD and provides reusable accessible primitives. |
| Styling | Tailwind CSS | Required by FRD and centralizes design tokens/utilities. |
| Server state | TanStack Query | FRD explicitly identifies it as the source of truth for server data. |
| Global UI state | Lightweight store such as Zustand | FRD calls for a lightweight global store and gives Zustand as the example. |
| HTTP boundary | Single API client | Prevents duplicated client configuration and standardizes errors. |
| Navigation source | Module registry | Allows sidebar and breadcrumbs to remain synchronized with route metadata. |
| Icon library | lucide-react | FRD requires one consistent icon set and gives lucide-react as the example. |

# 24. Open Design Items

The FRD does not define the following details. They should be finalized during implementation rather than silently assumed as hard requirements:

- Exact charting library for dashboard visualizations.
- Exact toast implementation if not using a shadcn-compatible solution.
- Command palette library/implementation (future enhancement).
- Exact table implementation/library behind the shared DataTable.
- Backend API endpoint naming and exact request/response schemas.
- Whether pagination/filter/sort state should be synchronized to URL query parameters.
- Production observability provider.
- Deployment/container architecture.
- Authentication/authorization design if added in a future phase.

# 25. Implementation Sequence

1. Initialize React + TypeScript + Vite project and Tailwind/shadcn/ui foundation.
2. Establish theme tokens, global CSS, typography and spacing conventions.
3. Create AppProviders, layouts, and application shell.
4. Implement module route and navigation contracts.
5. Implement central route and navigation aggregators.
6. Implement Sidebar, Top Bar, Breadcrumbs, PageHeader, and responsive drawer.
7. Implement global UI store and localStorage persistence.
8. Implement API client, error normalization, and TanStack Query provider.
9. Implement shared feedback components: skeletons, errors, toasts, confirmation dialog.
10. Implement shared DataTable and empty state.
11. Implement command palette and keyboard shortcut reference (future enhancement).
12. Build the first real module using the complete pattern.
13. Add component/integration/end-to-end tests.
14. Validate FR/UX acceptance criteria at 375px, 768px, and desktop widths.
15. Document the module onboarding process in README.md.

# 26. Definition of Done

- Module is registered through the standard route/navigation contract.
- No direct cross-feature imports exist.
- Routes are lazy-loaded.
- Sidebar and breadcrumbs derive their structure from registry metadata.
- Page title is generated through the shared hook.
- API calls use the centralized API client.
- Server data uses TanStack Query.
- Loading, empty, error, and mutation feedback states are implemented.
- Destructive actions use confirmation dialogs.
- Theme and sidebar preferences persist across sessions.
- Data tables use the shared DataTable component.
- Keyboard navigation is available for implemented shell/components.
- Responsive behavior works from 375px upward.
- Touch targets meet the 44×44px requirement on mobile.
- Light and dark themes are verified.
- Accessibility basics are verified.
- Unit/component/integration/E2E tests are added at the appropriate level.
- The module follows the naming and folder conventions from the FRD.

# Appendix A — Reference Module Contract

```ts
// navigation.ts
export const salesNavigation: NavItem = {
  id: "sales",
  label: "Sales",
  icon: ShoppingCart,
  path: "/sales",
  children: [
    {
      id: "sales.orders",
      label: "Orders",
      path: "/sales/orders",
    },
    {
      id: "sales.invoices",
      label: "Invoices",
      path: "/sales/invoices",
    },
  ],
};

// routes.tsx
export const salesRoutes: RouteObject[] = [
  {
    path: "/sales",
    element: <AppLayout />,
    children: [
      {
        path: "orders",
        lazy: async () => ({
          Component: (await import("./orders/pages/OrdersListPage")).default,
        }),
      },
      {
        path: "invoices",
        lazy: async () => ({
          Component: (await import("./invoices/pages/InvoicesListPage")).default,
        }),
      },
    ],
  },
];
```

# Appendix B — Source Basis

This TDD is derived from the supplied Platform UI FRD. The FRD defines the functional requirements FR-1 through FR-14, the UI/UX requirements UX-1 through UX-8, the final folder structure, naming conventions, module-addition SOP, acceptance criteria, and future considerations. Where the FRD did not specify an implementation library or exact contract, this TDD marks the choice as an implementation decision or open item rather than treating it as an FRD requirement.