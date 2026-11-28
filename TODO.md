# TODO — CongoSE Community Portal

## Presidency portal mirrors the database schema and functionality — In progress
- The presidency portal provides the same database-backed features as the database: all tables, commands, and other functionality are represented in the portal.
- Keep the existing React/Vite frontend and Django backend. Derive the model/table/field/relationship inventory from Django's live schema; preserve the existing presidency tabs and expose the remaining supported database-backed application domains with validated, role-protected actions.
- List framework/authentication tables in a read-only schema inventory only. Do not expose password hashes, raw sessions, unrestricted SQL/shell, or destructive system commands. The existing passport-reminder command has a dry-run and a separately confirmed send operation.
- Enforce the president/administrator permission rules on server endpoints, including records containing census, contact, payment, and message information.

## Authentication is secure and usable — In progress
- Preserve the existing email/password and Google authentication flows and the user's current account-approval and role behavior.
- Require an authenticated, authorized president/administrator for the presidency portal and protected data operations; frontend visibility alone does not grant access.
- Protect login/logout and writes with session and CSRF security; use secure cookies for HTTPS Preview/publication while keeping plain-HTTP local development functional.
- Provision the first hosted presidency administrator using a protected one-time credential flow; do not hard-code credentials or put passwords/secrets in chat, client code, examples, or commits.

## Approved public content is migrated and kept durable — In progress
- Transfer only existing content intended for the public website and the media referenced by those public records: events, news, opportunities, mandates, committee profiles, partners, alumni, FAQs, public documents, gallery items, and marketplace listings.
- Make this import additive and safe to repeat against the managed production-shared database.
- Do not transfer local census/passport/health/emergency/location records, user/account/password-hash data, sessions, notifications, membership-payment records, or private contact messages. Leave the local SQLite file and those records unchanged.
- Store new uploaded media durably using the managed object-storage path rather than ephemeral container storage.

## Deploy the complete web application — In progress
- Deploy both the existing Vite frontend and Django backend, not just the frontend static site.
- Configure Django for the managed MySQL-compatible database, execute deterministic migrations, route API and health requests to Django, and keep SPA page routes working.
- Run the available project checks, confirm the unauthenticated application health endpoint, create the intended Manus checkpoint on canonical `main`, and publish the requested deployment without enabling automatic publication.


## Current completion state (2026-10-23)

- **President/database parity:** schema-driven explorer, table/field metadata, role-checked server routes and safe operation boundaries are implemented locally; hosted verification remains pending.
- **Authentication:** protected session/CSRF and the idempotent first-president bootstrap are implemented locally; Production signing/bootstrap credentials and end-to-end published login have not been configured or tested.
- **Approved public-content migration:** not run. Local SQLite, historical private rows and user-upload folders were not changed or imported.
- **Deployment:** build/deploy/route declarations are configured, with Auto Publish off. The frontend lint/typecheck/build passes locally. No Managed checkpoint, canonical push, production database migration, health check, or published URL exists yet.
- **Current blocker:** the Managed Git credential helper was denied access by Windows, so the canonical remote could not be fetched and no safe checkpoint or publish could be created. Resume once Webdev's credential helper is available; then request Production secrets securely, publish, verify, and perform the already-approved public-content/media import.
