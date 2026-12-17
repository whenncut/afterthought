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