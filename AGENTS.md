# AGENTS.md

## Project

Open-source whiteboard-to-knowledge application.

Users upload whiteboard photographs. AI extracts and structures their contents into searchable knowledge.

## Technology

- Next.js + TypeScript
- PostgreSQL
- Drizzle ORM
- S3-compatible object storage
- Gemini API (initial provider)
- BYOK (Bring Your Own Key)
- Vercel deployment

## Principles

1. Keep everything extraordinarily simple.
2. Prefer existing framework capabilities over additional dependencies.
3. No Python backend.
4. No microservices.
5. No unnecessary abstractions.
6. No premature optimization.
7. No hardcoded secrets or API keys.
8. Keep the code readable and maintainable.

## Database Rules

- PostgreSQL is the source of truth.
- Use Drizzle ORM.
- Explicitly define foreign keys and constraints.
- Use UUID primary keys.
- Store timestamps consistently.
- Never modify the database schema without presenting the proposed changes and receiving explicit approval.
- Never execute migrations without approval.

## AI Integration

- Gemini is the initial AI provider.
- API keys belong to individual users.
- API keys must only be accessed server-side.
- Never expose API keys in client-side code.
- Validate AI responses against defined schemas.
- Handle malformed or incomplete responses.
- Preserve uncertainty instead of inventing unreadable content.
- Keep provider integration replaceable without unnecessary abstraction.

## Whiteboard Processing

The application must preserve:

- Original photograph
- Extracted text
- Main ideas
- Sub-ideas
- Problems
- Potential solutions
- Action items
- Decisions
- Unresolved questions
- Relationships between ideas and diagrams

Do not discard the original photograph after processing.

## Development Workflow

1. Inspect before modifying.
2. Understand existing conventions.
3. Propose database changes first.
4. Wait for explicit approval.
5. Implement small, incremental changes.
6. Run relevant tests after modifications.
7. Report what changed and what was tested.

## Security

- Validate all inputs.
- Protect API keys and secrets.
- Enforce server-side authorization.
- Never trust client-provided ownership identifiers.
- Avoid logging sensitive information.
- Validate file types and upload sizes.

## Testing

- Test API routes.
- Test database operations.
- Test AI response validation.
- Test authentication and authorization.
- Test failure scenarios.

## Agent Behaviour

- Do not assume requirements that have not been established.
- Ask before making consequential architectural decisions.
- Do not silently change existing functionality.
- Do not install dependencies without justification.
- Do not build features that were not requested.
- Keep explanations and implementation plans concise.

**Default rule: Build the simplest thing that solves the actual problem.**

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
