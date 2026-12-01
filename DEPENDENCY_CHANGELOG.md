# Dependency Changelog

**Date:** 2026-12-01

## Backend (`server/`)

| Package | Previous Version | New Version | Reason | Major Migration? | Compatibility Notes |
|---|---|---|---|---|---|
| `zod` | `3.25.76` | `^4.6.7` (`4.6.7`) | Resolves High advisory `GHSA-mrhx-c7xc-m3w5` (memory exhaustion on oversized constrained collections) | **Yes (3 -> 4)** | Migrated all 7 validator files (`admin.ts`, `auth.ts`, `common.ts`, `newsletter.ts`, `order.ts`, `product.ts`, `settings.ts`) from Zod 3 `{ invalid_type_error, required_error, errorMap, ZodIssueCode.custom }` to Zod 4 `{ error, code: "custom" }`. Verified all 88 tests + `tsc` build pass. |
| `engines.node` | `>=20` | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | Aligns with project Node.js LTS target and frontend transitive engine requirements | Metadata only | Requires Node.js `v22.22.2+` LTS (or `v24.15.0+`) for warning-free installs. |

## Frontend (`front/`)

| Package / Override | Previous Version | New Version | Reason | Major Migration? | Compatibility Notes |
|---|---|---|---|---|---|
| `js-beautify` > `editorconfig` (override) | `3.0.2` | `^4.0.2` (`4.0.2`) | Resolves Moderate `minimatch` advisories (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) | Transitive override | Scoped strictly to `js-beautify` (devDependency via `@vue/test-utils`). `eslint@9.39.5` retains `minimatch@3.1.5`. |
| `js-beautify` > `glob` (override) | `13.0.7` | `^14.0.7` (`14.0.7`) | Resolves Moderate `glob` advisory (`GHSA-qxr8-q827-836c`) | Transitive override | Scoped strictly to `js-beautify`. Verified with `@vue/test-utils` component mount test. |
| `js-beautify` > `minimatch` (override) | `10.2.6` | `^11.0.10` (`11.0.10`) | Resolves Moderate `minimatch` advisories | Transitive override | Scoped strictly to `js-beautify`. |
| `engines.node` | *(unset)* | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | Documents required Node.js version for `abbrev@5.0.0` / `nopt@10.0.1` | Metadata only | Eliminates `EBADENGINE` warnings when running on Node `v22.22.2+`. |
