# Repository Guidelines

## Project Structure & Module Organization
This repository is a Vite + React + TypeScript codebase for Redflix TV/Android builds.
- Core web app (main working area): root-level `App.tsx`, `index.tsx`, and folders like `components/`, `pages/`, `features/`, `services/`, `hooks/`, `utils/`, `contexts/`, `types/`.
- Static assets: `public/`.
- Android native wrapper: `android/` (Capacitor output and Gradle project).
- Mobile variant: `appandroid/` (separate package/scripts).
- Tooling/scripts: `scripts/`, `*.mjs`, `*.ts` helper scripts.
- Avoid editing archived/backup trees unless required: `como/`, `tv/`, `Nova pasta*`, `_backup_restore_point/`.

## Build, Test, and Development Commands
From repository root:
- `npm run dev`: start local Vite dev server (`http://localhost:5173`).
- `npm run build`: create production bundle in `dist/`.
- `npm run preview`: serve the built output locally.
- `npm run build:android`: build web assets and sync Capacitor Android project.
- `npm run build:apk` / `npm run build:apk:debug`: produce release/debug APK via Gradle.
- `npx tsc --noEmit`: strict type-check (recommended before PR).

For mobile variant (`appandroid/`):
- `cd appandroid && npm run dev|build|lint`.

## Coding Style & Naming Conventions
- Language: TypeScript (`strict: true`) with React function components.
- Indentation: 2 spaces; keep imports grouped and sorted logically.
- Components/pages: PascalCase (`LiveTV.tsx`, `HeroBanner.tsx`).
- Hooks: `useXxx` camelCase (`useRemoteControl.tsx`).
- Utilities/services: camelCase file names (`mediaMapper.ts`, `catalogService.ts`).
- Use alias `@/` for root-based imports where practical.

## Testing Guidelines
There is no single automated test suite configured at root. Use layered validation:
- Required: `npm run build` and `npx tsc --noEmit`.
- Feature checks: run targeted scripts/tests when touching related flows (for example `node test_admin_login.mjs` or HTML smoke files in root).
- For playback/navigation changes, include manual TV/D-pad verification notes in PR.

## Commit & Pull Request Guidelines
Git history follows Conventional Commit style, mainly:
- `fix: ...`
- `feat: ...`

Keep commit subjects imperative and scoped (example: `fix: handle invalid stream URL in LiveTV`).

PRs should include:
- Clear summary and affected areas/files.
- Linked issue/task when available.
- Validation evidence (`build`, `tsc`, manual checks).
- Screenshots/video for UI changes (especially TV focus/navigation/player screens).
