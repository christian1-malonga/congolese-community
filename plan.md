# Implementation plan — CongoSE Community Portal

## Approved scope

Keep the existing React/Vite frontend and Django REST Framework backend. The presidency portal must reflect the application's real Django database schema—tables/models, fields, relationships, and applicable operations—rather than maintain a smaller, unrelated feature list. Preserve the existing email/password and Google sign-in providers. Deploy the full application on the selected Manus-managed website.

The approved data-transfer scope is **public-facing content only**, limited to records and referenced media intended for the existing public website. Do not import historical census records (including passport, health, emergency, contact, and location data), account/password hashes, sessions, notifications, membership payments, or private contact messages. The hosted managed database is shared with the published application; its migration and content import must therefore be additive, repeatable, and limited to this approved subset. New requests submitted after deployment continue to use the hosted app's normal workflows.

## Existing application structure and implementation

- `frontend/src/App.tsx` owns public and authenticated routes. Keep the existing `/president` route and prevent non-presidents/administrators from accessing the dashboard.
- `frontend/src/pages/PresidentDashboardPage.tsx` is the existing community-management interface. Keep its NEUCA/shadcn visual language and extend its navigation with a schema-driven Database area instead of replacing the page or introducing a separate application.
- `frontend/src/api/api.ts` is the typed HTTP boundary. Add typed schema/record/operation interfaces and authenticated calls here; render database metadata from the server, not from a second hard-coded frontend table catalogue.
- `backend/core` owns authentication, profiles, notifications, payments, and presidency/admin actions. Centralize role checks and apply them on the server for every protected operation.
- `backend/census`, `backend/content`, `backend/communications`, `backend/gallery`, and `backend/marketplace` remain the authoritative model, serializer, validation, and business-rule definitions. Expose a restricted schema catalogue from those live Django models and support validated presidency operations without bypassing model/API validation.
- `backend/core/management/commands` contains the app-specific `send_passport_reminders` command. Offer a dry-run preview and a separately confirmed send action; do not expose arbitrary shell/SQL, `flush`, or general migration commands through a public HTTP endpoint. Django authentication/session internals may be included in the read-only schema inventory, but never expose their raw credentials, hashes, session data, or unrestricted CRUD.
- `backend/media` is local-only and excluded from version control. Move only files referenced by approved public content to durable project object storage and persist stable object addresses; do not rely on container-local writable media for durability.

## Data and authentication

Django's model registry is the schema source of truth. Build an authenticated metadata endpoint that reports database table/model names, fields, types, nullability, relationships, and permitted operations. Build the presidency explorer around that response, with search/pagination and model-aware forms for supported application records. Preserve the existing dedicated business tabs and make all missing application-model domains discoverable/manageable using their validated backend interfaces. Enforce presidency/admin authorization in Django; hiding a button is not security. Protect private message, census, payment, and notification rows with role/user scoping. Do not show auth password hashes, Django session contents, or secret fields.

Keep password authentication, verified Google OAuth, approval status, and role-based redirects. Keep cookie sessions and CSRF protection; use secure HTTPS session cookies compatible with the embedded Preview and separate plain-HTTP local behavior. Create the first hosted presidency administrator through a one-time protected credential flow, never a hard-coded password or a password pasted into chat. Keep secrets out of frontend code, samples, logs, and commits.

## Build and serving

Use the existing npm lockfile to build the Vite SPA and Django/Python to serve API requests in one production container. Connect Django to the provisioned MySQL-compatible `DATABASE_URL`; retain SQLite as the local development fallback. Include a compatible MySQL driver and a deterministic migration step. Build static frontend output independently for the hybrid publication, route `/api/*` and an unauthenticated health endpoint to the Django server, and use a static SPA fallback for browser routes. Set the matching runtime/deploy declarations and keep database/media contents outside the ephemeral container filesystem.

## Checks and delivery

Before the first code edits, register diagnostics for the project's TypeScript/JavaScript and Python sources. Check frontend type/lint/build commands and Django code/configuration using tools available in the selected environment. Avoid data-changing tests against the shared managed database. Run schema migrations and the approved public-content/media import as deployment work, ensure import safety/repeatability, and check the application health route. Commit only intended deliverables to the project's Manus canonical `main`, confirm the accepted checkpoint, then publish because deployment was explicitly requested. Do not enable auto-publish.


## Current implementation and release status (2026-10-23)

The presidency database explorer, server-side role/operation rules, protected session/CSRF authentication, initial-president provisioning, durable storage adapter, command confirmation, frontend runtime auth configuration, and production container/deployment files have been implemented in the selected worktree. The frontend's `npm run check` passes: ESLint reports 18 warnings (0 errors), TypeScript passes, and Vite produces `frontend/dist` using its native config runner; the bundle reports the existing large-chunk advisory.

The production build, route, and health-path declarations are configured for this project; Auto Publish remains off. The Dockerfile now copies only actual Django source packages, not the private local SQLite database, `.env` values, local media, or virtual environment, and runs build-time static collection against an in-memory SQLite URL. Local verification of the Django container and database startup remains outstanding because no usable Python/Docker runtime or accessible native diagnostics launcher is available on this Device.

No public-content import, production database migration, credential provisioning, managed Git checkpoint, push, or publication was performed. The selected Manus Git fetch failed because the Device's credential-helper executable was denied by Windows after a one-off TLS-backend retry. No alternate authentication path, remote-history rewrite, force-push, or native user-Git change was attempted. Resume when the managed credential helper is available: safely inspect/fetch the canonical history, checkpoint only intended website source, supply the required Production values through the protected input card, publish with Auto Publish still disabled, verify health, and then perform the approved repeat-safe public-content/media import. The local database and sensitive rows remain untouched.
