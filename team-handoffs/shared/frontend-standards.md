# Frontend Standards (v1.0.0)

## 1. Structure

```text
frontend/src/
├── modules/
│   ├── academic/   api.ts · views.ts · courseViews.ts · types.ts · viewModels.ts · professorTypes.ts   (Team 1)
│   ├── ai/         api.ts · views.ts · viewModels.ts                                                (Team 2)
│   ├── platform/   api.ts · views.ts · viewModels.ts                                                (Team 3)
│   └── unassigned/ finance.ts …  (no owner yet — see TEAM_INTEGRATION_GUIDE §12)
├── lib/            api.ts (HTTP client, ApiError) · useResource.ts · contractAction.ts · contractOwners.ts
├── components/ui/  ResourceState.tsx (loading/error/empty/unauthorized/not-implemented)
└── pages/          route components (ownership: integration/integration-map.md §3)
```

## 2. Rules

1. **Pages never call `fetch`/`apiFetch` with a raw path for new code** — they call a team service (`AcademicAPI`, `AIAPI2`, `PlatformAPI`, `*Views`). The service function documents `IMPLEMENTED` vs `CONTRACT`.
2. **No mock data in `src/`.** No imports from `tests/fixtures`. CI greps for `MockData|mockData|tests/fixtures` in `frontend/src` (comments excepted).
3. **Every data region renders explicit states** with `useResource` + `<ResourceState>` / `<PageResource>`:
   `loading` · `error` (with retry) · `empty` · `unauthorized` · `forbidden` · `not_implemented` (contract exists, server route missing).
4. **Mutations report the real outcome.** Use `useMutation` or `persist()`; show success only after the server confirmed. No `setTimeout(() => toast('Saved!'))`.
5. **Missing values render as "—"** (`fmt()`), never as invented numbers; unknown risk renders "Not assessed".
6. **Calculations belong to the owner.** The UI never computes GPA/CGPA, letter grades, risk levels or forecasts as authoritative values. Display-only previews must say so.
7. **Presentation-only fields** (colours, icons) are assigned client-side (`withColors`) and are never part of an API contract.
8. Secrets never in `VITE_*` variables. Dev-only helpers are gated by `import.meta.env.DEV && VITE_ENABLE_DEV_LOGIN_HELPER === 'true'`.
9. Accessibility: status regions use `role="status"`, errors `role="alert"`, icon buttons have `aria-label`.

## 3. Composite dashboards

A dashboard page has one **shell owner** (integration-map §3) and composes
widgets that each call their own team's service and render their own state.
A failing widget must not blank the page.

## 4. Switching a page to a newly implemented endpoint

Nothing changes in the page: once the owning team ships the route, the
service call stops returning 404/405/501 and the page renders data. If the
contract path moves, change it **only** in the team's service file.
