# RentKart deployment runbook

RentKart is deployed as a Vite/React frontend on Vercel and an Express API on
Render, with a separate PostgreSQL database. The production website is
https://rent-kart-platform.vercel.app/.

The main branch is normally connected to the production deployments. Confirm
this in the service dashboards before attempting a release.

## Before pushing

1. Work on a feature branch for application changes and commit logically.
2. Verify the changed paths with `git --no-pager diff --cached --name-only`.
3. Keep local environment files, credentials, uploads and archives out of Git.
4. Run the pricing regression tests and frontend production build.
5. Complete relevant checks in [QA checklist](QA_CHECKLIST.md).
6. If schema changes are included, review and back up the intended database;
   preserve migration history and use Prisma's production migration workflow.

## Existing configuration

| Service | Configuration |
| --- | --- |
| Vercel | Project root `web`; Vite build; output directory `dist`; production branch typically `main` |
| Vercel frontend environment | `VITE_API_URL` points to the deployed API including `/api` |
| Render API environment | `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `BREVO_API_KEY`, `MAIL_FROM`, `NODE_ENV`; preserve the current working build/start configuration |
| PostgreSQL | Versioned migrations in `prisma/migrations/` |

This document intentionally contains environment variable names only. Use the
hosting dashboards to configure real values; never commit or screenshot them.

## Deploy

Push the tested production branch once. Both connected hosting services may
start automatic deployments. Inspect the deployment status, logs and commit
SHA on Render and Vercel. If the backend or database migration fails, stop the
release and diagnose it before directing users to the new frontend.

For a release that includes both API and UI changes, check backend compatibility
first. A documentation-only change does not alter application behavior but can
still trigger a deployment, depending on the service's build filters.

## Post-deployment verification

- Confirm the latest intended commit is successfully deployed on both services.
- Open the production site in a private browser window.
- Browse equipment and verify successful API responses.
- Verify sign-in with an existing account controlled by the maintainer.
- For a real listing owned by the maintainer, confirm its image and visibility.

Do not create misleading demo inventory on production. Allow for the initial
cold-start delay on Render's free instance.

## Recovery

If a release breaks, review the logs and identify the affected component. A previous
working deployment or a tested Git revert may restore application code, but it
does not automatically undo database migrations or recover deleted files.
Do not reset or force-push the shared production branch.

If database changes are involved, assess schema compatibility and use an
appropriate backup/recovery plan before rolling the application back.

## Known hosting limitation

The current server-side image uploads use local storage. On Render's free
service, files can be lost on service restart or redeployment. This is a known
early-pilot limitation; durable image storage is a separate planned upgrade.

References: [Render deploys](https://render.com/docs/deploys),
[Render free services](https://render.com/docs/free),
[Vercel Git deployments](https://vercel.com/docs/git).
