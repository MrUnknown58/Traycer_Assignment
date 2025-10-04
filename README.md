# Traycer Modern

Traycer Modern is a demo web app that showcases an AI-driven planning layer for
code generation. It combines a multi-agent analysis pipeline with a
developer-focused UI that surfaces plans, generated code previews, and safe
apply workflows for local projects.

## Highlights

- Multi-agent pipeline (Analysis → Observation → Approach → Planning)
- Plan board with step cards and per-step code generation
- Syntax-highlighted previews, colorized diffs, and apply workflows
- Optional local File System Access integration for real file read/write
- TypeScript + Next.js + Tailwind CSS stack

## Quick start

```bash
git clone <repo-url>
cd traycer-modern
npm install
npm run dev
# open http://localhost:3000
```

## How to tidy repository

Large internal docs were archived to `internal_docs/ARCHIVE.md`. To remove the
old top-level markdown files from git tracking locally run:

```bash
git rm ARCHITECTURE.md BUG_FIXES.md BUILD_SUMMARY.md FEATURE_STATUS.md \
  FILE_SYSTEM_GUIDE.md GEMINI_INTEGRATION.md GETTING_STARTED.md IMPLEMENTATION_STATUS.md \
  LATEST_UPDATES.md PROJECT_STATUS.md STATUS_UPDATE.md CRITICAL_FIXES.md
git commit -m "Remove archived internal docs"
```

## Contributing

- Create small, focused PRs
- Prefer feature branches
- Add tests for logic-heavy code (analyzers, agents)

## License

MIT
