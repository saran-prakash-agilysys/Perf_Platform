**Functional Requirement Document**

**Platform UI — Modular Frontend Architecture**

| **Document Item** | **Value** |
|---|---|
| Document Version | 1.0 |
| Date | August 14, 2026 |
| Prepared For | Platform UI (internal platform, modules built by a single developer) |
| Tech Stack | React + TypeScript, shadcn/ui, Tailwind CSS, FastAPI (backend) |
| Document Purpose | Define the functional, structural, UI/UX, and operational requirements for Platform UI |

# 1. Purpose

This document defines the functional and structural requirements for building Platform UI, a single web application composed of multiple independent modules, each of which may contain one or more submodules. It defines how modules are structured, registered, routed, and rendered, and specifies the final folder structure, shared building blocks, and conventions to be followed for every module added to the platform going forward.

# 2. Scope

## 2.1 In Scope

- Application shell (layout, sidebar, top bar, breadcrumbs)
- Module/submodule registration, routing, and navigation system
- Shared UI component library and API integration layer
- State management strategy (server state + local/UI state)
- Theming, responsiveness, error and loading states
- Folder structure and conventions for adding new modules
- Modern UI/UX behavior and interaction consistency across modules

## 2.2 Out of Scope

- Authentication, authorization, and role-based access control (explicitly not required for this platform)
- Backend business logic beyond the API contract shape
- Multi-tenant configuration
- Internationalization (can be added later without structural changes)

# 3. Assumptions & Constraints

- The platform has no auth/permission system — all modules and submodules are visible and accessible to any user of the app.
- All modules will be built by a single developer, so the architecture favors low duplication and a repeatable pattern over strict team-ownership boundaries (e.g., no micro-frontends).
- Backend is FastAPI, with a REST API mirroring the frontend's module/submodule structure.
- UI components are built on shadcn/ui primitives + Tailwind CSS utility classes.
- Build tool is Vite (per existing vite.config.ts).

# 4. Functional Requirements

## FR-1: Application Shell

- The system shall provide a persistent app shell consisting of a collapsible sidebar, a top bar, and a main content area.
- The shell shall render regardless of which module is active; only the content area and breadcrumb update on navigation.
- The shell shall support a blank layout (no sidebar/topbar) for standalone pages, and an error layout for 404/500 states.

## FR-2: Module Registration

- Each module shall be self-registering: it exports its own route definitions and navigation metadata from its own folder, without requiring edits to shared/global files beyond a single import line.
- The system shall maintain one central module registry that aggregates all module contributions (routes + nav items) for consumption by the router and sidebar.
- Adding a new module shall require: (1) creating the module folder, (2) adding one import line to the route aggregator, and (3) adding one import line to the navigation aggregator. No other shared file shall require modification.

## FR-3: Submodule Support

- A module may declare zero or more submodules. A module with submodules shall render them as nested routes under the module's base path (e.g., /sales/orders, /sales/invoices).
- A module with no submodules shall render directly at its base path without requiring a nested folder structure.
- The sidebar shall render submodules as a collapsible/expandable group under their parent module.

## FR-4: Routing

- Routing shall be handled by React Router, using nested route objects that mirror the module → submodule hierarchy.
- Each submodule page shall be loaded via lazy route-based code splitting so its bundle is only fetched when navigated to.
- Unmatched routes shall render a 404 page using the Error Layout.

## FR-5: Navigation & Sidebar

- The sidebar shall be generated entirely from the module registry — no hardcoded nav markup per module.
- The sidebar shall visually indicate the active module and active submodule based on the current route.
- The sidebar shall support collapse/expand (icon-only vs full width) with state persisted across sessions (local storage).

## FR-6: Breadcrumbs

- The system shall auto-generate breadcrumbs from the active route path and the module registry's labels (Module → Submodule → Page).
- Breadcrumbs shall be clickable to navigate to any ancestor level.

## FR-7: Page Title Management

- Each page shall set the browser tab title via a shared usePageTitle hook, formatted as {Page} · {Submodule} · {Module} · Platform.

## 4.1 Shared Component Library — FR-8

All shadcn/ui-generated primitives shall live in components/ui/ and remain unmodified from shadcn's generated output (customization happens via Tailwind config/theme, not by editing generated files).

Composite, app-specific but generic components (e.g., DataTable, PageHeader, EmptyState, ConfirmDialog, StatusBadge) shall live in components/shared/ and must not import anything from features/*.

Form-specific composites (form field wrappers, validation message components) shall live in components/forms/.

Feedback components (toasts, loading skeletons, error banners) shall live in components/feedback/.

Table/list/chart display components shall live in components/data-display/.

## 4.2 API Integration Layer — FR-9

- All HTTP communication shall go through a single API client instance (services/api/api-client.ts) configured with the FastAPI base URL, shared headers, and interceptors for error normalization.
- Each submodule shall define its own typed API functions (e.g., orders.api.ts) that call the shared client — no submodule shall instantiate its own HTTP client.
- API error responses shall be normalized into a common ApiError shape (services/api/api-errors.ts) so all modules handle errors consistently.
- Server state (data fetched from FastAPI) shall be managed via TanStack Query (TanStackQueryProvider), with query keys namespaced by module/submodule (e.g., ["sales", "orders", "list"]).

## 4.3 State Management — FR-10

- Global UI state (sidebar collapsed/expanded, active theme, global toasts) shall live in a single lightweight store (store/ui.store.ts, e.g. Zustand).
- Feature/module-scoped state (e.g., selected table rows, active filters within a submodule) shall live in a store local to that submodule, not in the global store.
- Server state shall never be duplicated into a client store — TanStack Query cache is the single source of truth for server data.

## 4.4 Theming — FR-11

- The system shall support light/dark themes via ThemeProvider, using CSS variables defined in src/index.css and consumed by both shadcn components and custom components.
- Theme preference shall persist across sessions (local storage) and default to system preference on first load.

## 4.5 Error & Loading States — FR-12

- Every data-fetching page shall render a defined loading state (skeleton, from components/feedback/) and a defined error state (error banner with retry action) — no page should show a blank screen while loading or on failure.
- Route-level and unmatched-route errors shall render the Error Layout through router error elements and wildcard routing.

## 4.6 Responsiveness — FR-13

- The shell and all shared components shall be responsive down to mobile widths (minimum 375px).
- The sidebar shall collapse to an off-canvas drawer below the md Tailwind breakpoint.

## 4.7 Module Independence — FR-14

No module shall import directly from another module's folder. Cross-module data sharing, if ever needed, shall go through the shared API layer or global store — never a direct file import across features/* boundaries.

# 5. UI/UX Design Requirements

These requirements make explicit that the platform's interface shall feel modern, cohesive, and easy to use — not just functionally correct. They apply across every module and submodule.

## UX-1: Modern Visual Design

- The UI shall follow a modern, minimal design language built on shadcn/ui + Tailwind CSS, with a single defined type scale, spacing scale, and color system (light/dark) — no ad hoc styling per page.
- A single consistent icon set (e.g., lucide-react) shall be used across all modules; no mixing of icon libraries or styles.

## UX-2: Micro-interactions & Feedback

- Interactive elements (buttons, table rows, cards, menu items) shall provide clear hover, focus, and active states, with smooth transitions (roughly 150–250ms) and no jarring layout shifts.
- User actions (save, delete, submit, update) shall be confirmed via toast notifications; destructive actions shall require an explicit confirmation dialog.

## UX-3: Discoverability & Navigation

- A global command palette / search (e.g., Cmd/Ctrl+K) is a planned enhancement and is not part of the current implemented baseline.
- Keyboard shortcuts for common actions beyond standard dialog/navigation behavior are planned for a future iteration.

## UX-4: Empty, First-Use & Onboarding States

- Every list/table shall define a friendly, on-brand empty state with a clear next action — never a bare "No data" message.
- First-time users landing on a new module shall see brief, dismissible contextual guidance (tooltip or callout) that does not reappear once dismissed.

## UX-5: Personalization

- Users shall be able to persist their preferred theme, sidebar state, and table density/column preferences across sessions (local storage), consistent with FR-5 and FR-11.

## UX-6: Modern Data Display

- Tables/lists shall support sorting, filtering, and pagination through the shared DataTable component, with a consistent interaction pattern across every module.
- Dashboard/summary pages shall favor modern data visualization (cards, charts) over raw tables where it improves comprehension.

## UX-7: Mobile & Touch Friendliness

- Beyond raw responsive layout (FR-13), touch targets shall meet a minimum 44×44px tap area on mobile, and destructive or critical actions shall not be reachable by accidental tap.

## UX-8: Consistency

- All modules shall reuse the shared component library (FR-8) for buttons, forms, tables, and dialogs — no module shall introduce a one-off UI pattern for something a shared component already covers.

# 6. Non-Functional Requirements

| **Category** | **Requirement** |
|---|---|
| Performance | Initial bundle shall only include the app shell + shared layer; each module/submodule loads on demand. Target first contentful paint under 2s on broadband. |
| Maintainability | Adding a new module/submodule shall follow one repeatable folder + registration pattern, documented in Section 8. |
| Scalability | Architecture shall support growth to 20+ modules without requiring changes to the app shell, router, or sidebar logic. |
| Browser Support | Latest 2 versions of Chrome, Edge, Firefox, Safari. |
| Accessibility | Sidebar, dialogs, and forms shall meet WCAG 2.1 AA basics (keyboard navigation, focus states, aria labels) — inherited largely from shadcn/Radix primitives. |
| Code Consistency | OXlint + TypeScript strict mode enforced repo-wide; no any types in shared or API layers. |

# 7. Final Folder Structure

```
platform-ui/
│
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
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   ├── routes.tsx
│   │   │   ├── navigation.ts
│   │   │   └── index.ts
│   │   │
│   │   └── dashboard/
│   │       ├── pages/
│   │       │   └── DashboardPage.tsx
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── services/
│   │       ├── types/
│   │       ├── routes.tsx
│   │       ├── navigation.ts
│   │       └── index.ts
│   │
│   ├── components/
│   │   ├── ui/              # shadcn generated — do not hand-edit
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

**Note on tests:** unit/component tests are colocated next to their source file (e.g. OrdersListPage.test.tsx beside OrdersListPage.tsx). A top-level tests/ folder is reserved only for end-to-end tests that span multiple modules.

# 8. Standard Operating Procedure: Adding a New Module

1. Create src/features/\<module\>/ (add submodule subfolders only if the module has more than one distinct area).
2. Build each submodule's pages/, services/\<name\>.api.ts, and types/\<name\>.types.ts.
3. Define \<module\>/routes.tsx combining all submodule routes under the module's base path.
4. Define \<module\>/navigation.ts exporting a NavItem with children for each submodule.
5. Export both from \<module\>/index.ts.
6. Add one import + array entry in app/router/routes.tsx.
7. Add one import + array entry in app/navigation/navigation.config.ts.
8. Ensure matching FastAPI endpoints exist and are routed in the backend API structure.
9. No other file in the codebase should require modification to add a module.

# 9. Naming Conventions

| **Item** | **Convention** | **Example** |
|---|---|---|
| Feature folder | kebab-case, singular concept | sales, inventory |
| Component file | PascalCase | OrdersListPage.tsx |
| Hook file | camelCase, use prefix | useDebounce.ts |
| API/service file | kebab/dot notation | orders.api.ts |
| Type file | dot notation | orders.types.ts |
| Store file | dot notation | orders.store.ts |
| Route path segments | kebab-case, plural for lists | /sales/orders |

# 10. Acceptance Criteria

- Adding a new module with 2 submodules requires touching no more than 2 shared files (route + nav aggregators).
- Navigating to any submodule route lazy-loads only that submodule's bundle (verified via network tab / bundle analyzer).
- Sidebar, breadcrumbs, and page titles are fully derived from the module registry with zero hardcoded per-module markup.
- Every data page shows a loading skeleton and an error-with-retry state.
- The app renders correctly at 375px, 768px, and 1440px widths.
- Light/dark theme toggle persists across a page reload.
- Sidebar collapse/expand state persists across a page reload.
- Sidebar and route navigation cover module/submodule discoverability (command palette remains a planned enhancement).
- Destructive actions require explicit confirmation.
- List/table pages provide consistent sorting, filtering, pagination, and empty-state behavior through shared components.
- Mobile interactive controls provide a minimum 44×44px tap area.
- No file inside features/* imports from another features/* folder.

# 11. Open Items for Future Consideration

- If auth is introduced later, permission checks can be added to NavItem and route elements without restructuring — the registry pattern can support an optional requiredPermission field.
- If team ownership expands beyond one developer, revisit whether specific high-traffic modules (e.g., Sales) warrant extraction into a micro-frontend; not needed at current scale.
- Internationalization can be added later without changing the module registration architecture.
- Additional dashboard visualization capabilities can be introduced through shared data-display components rather than module-specific chart implementations.

# 12. Requirement Traceability Summary

| **Requirement Group** | **Covered By** |
|---|---|
| FR-1 to FR-7 | Application shell, module registration, nested submodules, routing, navigation/sidebar, breadcrumbs, page titles |
| FR-8 | Shared shadcn/ui, shared composites, forms, feedback, data-display components |
| FR-9 | Central API client, typed feature API functions, common ApiError, TanStack Query |
| FR-10 | Global UI store, feature-local state, TanStack Query server-state ownership |
| FR-11 | ThemeProvider, theme CSS variables, local-storage persistence |
| FR-12 | Loading skeletons, error banners, retry behavior, Error Layout routing |
| FR-13 | 375px minimum responsive support and mobile off-canvas sidebar |
| FR-14 | Feature isolation and no direct cross-module imports |
| UX-1 to UX-8 | Design system, interaction feedback, sidebar/breadcrumb discoverability, onboarding/empty states, personalization, DataTable, touch targets, component consistency |
| NFR | Performance, maintainability, scalability, browser support, accessibility, code consistency |
| SOP | Standard module creation and registration procedure |
| Acceptance | Functional, UX, responsive, persistence, and module-isolation validation criteria |