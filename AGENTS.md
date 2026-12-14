# Working on AI Ireland

Use Node 24 and the pinned pnpm version. Read README.md and apps/ai-ireland/docs/architecture.md before changing boundaries. Run `pnpm build:ui` before checks after a clean checkout. Generated widget source is ignored and rebuilt, never edited.

Production code must pass strict TypeScript, zero-warning typed ESLint, Prettier, dependency-cruiser, meaningful tests and production builds. Run `pnpm check:all` before handoff. Keep 80% lines, branches, functions and statements per production file; scoring and authorization/privacy modules require 95% lines and branches. Include untested production files. Never lower thresholds or exclude difficult code to pass.

Domain functions are pure and deterministic. Imports across package boundaries use public package exports. UI imports public contracts, Kimba UI primitives and approved brand assets only, never domain, application or adapters. Validate unknown inputs with contracts. No production any, unsafe assertions, non-null assertions, inline suppression comments, raw-answer logging, or secrets in committed files.

Keep guest results complete. Per the user’s updated requirement, save completed illustrated assessments for guests until they delete them, using private recovery keys and clear disclosure. Unfinished drafts remain transient. Account connection alone must not persist answers. Enforce ownership and scopes on the server. Use the standard MCP Apps bridge; only render tools link UI resources. Preserve text-only tool usefulness. Recheck official OpenAI documentation before changing protocol metadata or submission material; maintain apps/ai-ireland/docs/openai-conformance.md with honest evidence and pending host checks.

Document any necessary narrowly scoped lint exception centrally in apps/ai-ireland/docs/architecture.md. Never claim directory approval, live host testing, EU-wide processing residency, or production deployment without evidence.
