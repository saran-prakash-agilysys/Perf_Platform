# Platform UI

Modular React + TypeScript frontend for Platform.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript 6 |
| Build | Vite 8 |
| Routing | React Router v7 |
| Server State | TanStack Query v5 |
| Client/UI State | Zustand v5 |
| UI Primitives | shadcn/ui (Radix) + Tailwind CSS v3 |
| Table | TanStack Table v9 |
| Icons | lucide-react |

## Getting Started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run test       # run unit tests
npm run type-check # TypeScript check only
```

## Adding a New Module

1. Create `src/features/<module>/`
2. Add submodule folders with `pages/`, `services/`, `types/` per area
3. Define `routes.tsx` with lazy-loaded page imports
4. Define `navigation.ts` exporting a `NavItem`
5. Export both from `index.ts`
6. Add **one import line** in `src/app/router/routes.tsx`
7. Add **one import line** in `src/app/navigation/navigation.config.ts`

No other file requires modification.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
