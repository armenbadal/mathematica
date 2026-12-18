# AGENTS.md

## Project

Armenian-language interactive math platform for 4th–6th graders. Vite + vanilla TypeScript/DOM; no UI framework. The data hierarchy is Grade → Module → Lesson. The child-facing UI is separate from the technical JSON authoring docs.

## Commands

- Install: `npm install`
- Dev: `npm run dev`
- Typecheck: `npm run typecheck`
- Test: `npm test` — Vitest (`tests/`)
- Build (primary gate): `npm run build` — runs `tsc` then `vite build`
- Preview production build: `npm run preview`

There is no lint step, formatter, CI, or codegen in this repo. Verify behavior in a browser; use typecheck, tests, and build as the compile-time gate.

## Content is JSON-driven

- Grades, modules, and lessons are loaded eagerly by `import.meta.glob` in `src/data/loader.ts` from `src/data/grades/*.json`, `src/data/modules/grade-*/`, and `src/data/lessons/grade-*/`. `src/data/library.ts` contains the pure validation/grouping logic.
- Do not hardcode grade/module/lesson lists or content in TypeScript. Adding a lesson should require only a new JSON file; adding a theme should require only a module JSON plus its lessons; adding a grade should require only a grade JSON.
- A module belongs to exactly one grade via required `gradeId`. A lesson's grade is derived from `lesson.moduleId → module.gradeId`; do not add `gradeId` to lessons.
- Lab types are rendered through `src/ui/labs/registry.ts`; each type lives in its own file under `src/ui/labs/`. `src/ui/LabRenderer.ts` is only a thin public entrypoint.
- Interactive experiments live inside theory sections as `theory[].interactive[]` blocks. Each block declares `id`, `kind`, `goal`, `instruction`, optional `conclusion`/`guidingQuestion`, and a `lab` configuration. Supported kinds: `interactive-model`, `exploration`, `guided-experiment`, `prediction`. Legacy top-level `lesson.lab` remains accepted for backward compatibility and renders as a fallback in theory only when a lesson has no embedded interactive blocks.
- Supported lab types: `equalizer`, `path-builder`, `place-value`, `number-line`, `fraction-builder`, `area-grid`, `order-of-operations`, `unit-converter`, `error-spotter`, `fraction-equivalence`, `mixed-number`, `angle-builder`, `geometry-builder`, `circle-builder`, `geometry-explorer`, `data-graph`, `clock-time`, `fraction-operations`. Labs may declare `missions` and `presets` in JSON.
- Canonical authoring reference: `docs/adding-lessons-and-modules.md`. Runtime types and validators: `src/types/schema.ts`.
- IDs must match `^[a-z0-9][a-z0-9-]*$` (lowercase ASCII letters, digits, hyphens). This applies to grades, modules, lessons, sections, interactive blocks, templates, questions, and option IDs.
- A module with `"status": "coming-soon"` becomes available automatically when a lesson references its ID. Modules/lessons are sorted by `order`.
- Invalid JSON is skipped; validation issues are only logged via `console.warn` in `src/main.ts`. Do not surface technical validation/admin information in the UI.
- Dev server picks up new JSON files after a reload. Production requires `npm run build`.

## Generator / schema constraints

- `src/engine/templateGenerator.ts` evaluates JSON templates with a small safe arithmetic parser: `+ - * / %`, parentheses, and unary signs only. Do not introduce `eval` or arbitrary JS expressions.
- `derived` variables may reference only variables declared earlier in the same template object.
- Numeric answers must resolve to an integer. Enforce exact division with `step` and/or `constraints` (`integer`, `positive`, `divisibleBy`).
- Templates require exactly two hints, at least one solution step, and every `{{variable}}` placeholder must exist in `variables`.
- If the schema or generator changes, update `docs/adding-lessons-and-modules.md` and all existing lesson JSON, then run the build and manually smoke-test an exercise.

## UI conventions

- All user-facing text is Armenian and written for the selected grade (4th–6th).
- Never expose technical content in the UI: JSON, `src/data` paths, `moduleId`, template/generator wording, validation errors, or authoring instructions. Technical docs stay in `docs/`.
- Internal tab IDs are stable: `theory`, `generator`, `test`. Visible labels are child-friendly (Տեսություն / Վարժություններ / Թեստ). There is no separate lab page/tab; interactive experiments render inside their matching theory section with `LabRenderOptions { embedded: true }` passed through `Registry`/`LabRenderer`.
- No external CDNs, web fonts, or network assets; the app must work offline in the future Tauri build.
- All styling lives in `src/styles/main.css`.

## Architecture and persistence

- `src/main.ts` owns hash routing (`#/grade/<number>`, `#/lesson/<id>`, legacy `#/` → grade 5) and progress state. Helpers live in `src/routing.ts`; UI entrypoints are `src/ui/HubView.ts` and `src/ui/LessonView.ts`; diagrams render through `DiagramRenderer`, and embedded interactive experiments render through `renderLab` → `src/ui/labs/registry.ts` with `LabRenderer.ts` as a thin entrypoint.
- Keep storage behind `StorageAdapter`. `LocalStorageAdapter` uses key `matematika5.progress.v2` with per-lesson progress; stars are capped at `LESSON_STAR_CAP` (30) per lesson.
- `TauriStorageAdapter` is an intentional stub. Keep `createStorageAdapter()` as the single switch point for future Tauri integration.
- `vite.config.ts` uses `base: './'` for GitHub Pages and Tauri compatibility. Do not change it to an absolute base path.
