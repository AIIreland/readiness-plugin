# AI Ireland

AI Ireland helps individuals and companies assess how they use generative AI. Six questions lead to a readiness stage and a practical 30-day plan. The illustrated assessment saves completed results for guests. Keep the private recovery key to export or delete them.

[Production cutover](apps/ai-ireland/docs/ai-ireland-cutover.md) · [Application guide](apps/ai-ireland/README.md) · [Architecture](apps/ai-ireland/docs/architecture.md)

## Run locally

Use Node 24.4.1 or later in the Node 24 series. Run the following from the repository root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build:ui
pnpm db:migrate:local
pnpm dev
```

Open [the assessment](http://127.0.0.1:8787/preview) or [the website](http://127.0.0.1:8787/). The local MCP endpoint is `http://127.0.0.1:8787/mcp`.

## Verify the workspace

```sh
pnpm --filter ai-ireland exec playwright install chromium webkit
pnpm check:ci
```

Use `pnpm check:all` for the Chromium suite, shared UI and connection tests, static checks, coverage and build after local setup. The full CI command also runs the embedded WebKit tests.

## Source layout

- [apps/ai-ireland](apps/ai-ireland) contains the assessment, Cloudflare Worker, website, plugin, migrations, tests and [deployment guide](apps/ai-ireland/docs/deployment.md).
- [packages](packages) contains the AI Ireland contracts, domain logic, application services and adapters, plus the shared UI, artwork, connection and development packages.
- [scripts](scripts) contains the workspace lint entry point.

The workspace includes all required local packages. The root commands run application scripts in `apps/ai-ireland`, where generated builds, coverage reports and plugin archives are written.
