# Custom hooks

Hooks own React state, effects and asynchronous workflows. Components render
the interface; pure validation, calculations and API clients stay in `lib/`.

| Folder | Responsibility |
| --- | --- |
| `access/` | Accounts, roles, permissions, SSO and confidentiality |
| `dashboard/` | Dashboard exports |
| `data-table/` | Table preferences, columns, filters and responsive layout |
| `map/` | Map workspace, playback, live updates and fullscreen |
| `reports/` | Report data, deck configuration, exports and presenting |
| `signals/` | Register navigation, linked filters and signal actions |
| `system/` | API-key management |
| `workflows/` | Triage, verification, risk, feedback and record forms |

Existing shared data hooks and small reusable hooks remain at the folder root.
Compatibility exports retain older component-local import paths; new consumers
should import from `@/hooks/` directly.

Keep a hook focused on a workflow or genuinely shared behavior. A simple local
toggle can stay in its component. Preserve reset keys, effect cleanup, request
cancellation and cache invalidation when moving logic. Perform mutations from
explicit action handlers, handle request failures, and keep submitted payloads
and permission checks unchanged during refactoring.
