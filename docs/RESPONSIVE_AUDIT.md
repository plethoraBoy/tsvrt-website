# SKYVIEW POS — Responsive audit

Required widths: 320, 360, 375, 390, 414, 430, 600, 768, 820, 1024, 1280, 1366, 1440, 1536, 1600, 1920 and 2560px.

Checks: alignment, whitespace, overflow, clipping, grids, modal sizing, table behavior, sidebar states, forms, POS terminal, dashboard, Theme Designer and Component Preview Studio. Both light and dark variants are included.

Execution evidence is appended after responsive QA.

## Agent 05 responsive harness

`restaurant-pos/tests/enterprise-responsive.mjs` reads the frozen catalog and emits
a deterministic JSON fixture manifest; it launches no browser by default and
records `execution.status = PENDING_EXECUTION`, `executed = false`, and
`visualPass = null`. It does not claim any visual pass without execution.

- Widths: all 17 required widths (320 → 2560).
- States: `light-sidebar-expanded`, `light-sidebar-collapsed`,
  `dark-sidebar-expanded`, `dark-sidebar-collapsed`.
- localStorage fixtures: `theme` (`light`/`dark`) and `pos_navigation_v1`
  (`collapsed` true/false plus the standard persisted navigation payload).
- Locales: `en` and `ta`; URL template `/{locale}<catalog route>`.
- Hash routes keep their fragment in the route while the base page is also
  identified as `baseRoute`.
- Actions are excluded (no URL); 163 navigable catalog entries remain.

Observed manifest generation during implementation (no browser execution):

```text
schema: skyview.enterprise.responsive-manifest/v1
catalogItemCount: 163
counts.catalogItems: 163
counts.uniqueRoutes: 158
counts.newEnterpriseRoutes: 95
counts.fixtures: 632
counts.viewportFixtures: 21488
execution.status: PENDING_EXECUTION
execution.visualPass: null
```

Optional mechanical execution (no visual assertion):

```text
BASE_URL=http://127.0.0.1:3000 node tests/enterprise-responsive.mjs --execute --widths=390,768,1440 --routes=/enterprise --screenshots=docs/regression/enterprise
```

`--execute` logs in through the existing baseline flow, seeds the two localStorage
keys, records overflow, console errors, failed requests and resolved theme, and
sets `execution.status = EXECUTED_NEEDS_HUMAN_REVIEW`. `visualPass` stays `null`.
`--max-fixtures` (default 100) bounds the run; narrow with `--widths`/`--routes`.

### Results — lead to fill

| Item | Status | Evidence |
|---|---|---|
| Manifest generation | EXECUTED (deterministic JSON printed) | command above |
| Browser execution at all 17 widths | PENDING | — |
| Human visual review (alignment, clipping, grids, modals, tables, forms, POS, dashboard, Theme Designer) | PENDING | — |
| Light/dark + sidebar expanded/collapsed matrix | PENDING | — |
| Tamil locale layout | PENDING | — |
