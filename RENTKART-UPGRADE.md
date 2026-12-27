# RentKart — Phase 1 upgrade

This is an **overlay of updated source files**, prepared against your uploaded Git commit `91a37b9`. It is not a second repository, database export, or a complete standalone application. Your dependency manifests, Vercel configuration, migrations and original environment files stay in place.

## Install and test

1. In Git Bash, enter the original project:

   ```bash
   cd /d/rent/rentkart
   git status --short
   git rev-parse --short HEAD
   ```

   If you have uncommitted or newer changes, save them before overwriting anything and compare the changed files with this archive. The archive was based on commit `91a37b9`.

2. Extract the contents of the ZIP into `D:\rent\rentkart`, allowing replacement of the matching source files. Do not extract into a newly created nested project directory. Do not delete your local `.env`, `.env.production`, or database.

3. Start the backend from the root with your usual `npm run dev` command. In another terminal, run:

   ```bash
   cd /d/rent/rentkart/web
   npm run dev
   ```

   Open http://localhost:5173/ (the homepage, not the renter sign-in route).

4. Build the frontend:

   ```bash
   npm run build
   ```

5. Once satisfied, push the targeted changes if your current branch is main:

   ```bash
   cd /d/rent/rentkart
   git add web/src web/public web/index.html src/accounts.ts src/server.ts prisma/seed-demo.ts RENTKART-UPGRADE.md
   git diff --cached --stat
   git commit -m "Upgrade RentKart UI and rental safeguards"
   git push origin main
   ```

   Vercel and Render should redeploy automatically if their Git integrations are still enabled. Do not change your Neon connection string, Vercel API URL or CORS origin.

## Important: email verification

The original backend logs OTPs when Brevo is unconfigured, even on a production service. The updated backend fails closed in production and returns a user-friendly error instead. Ensure Render has your real `BREVO_API_KEY` and a verified sender address as `MAIL_FROM` before inviting users to register. Do not paste these secret values into chat or GitHub. Local development still supports terminal-only test verification. A 60-second per-user resend cooldown was added; codes remain in memory and expire after five minutes. A distributed rate limit and durable verification mechanism are still recommended.

## Optional: see sample listings locally

The live site had no approved listings visible. There is a new optional local-only demo seed which does not create an admin or use a known password. It refuses non-loopback database URLs or production mode, is idempotent, and never runs automatically. Run it **only if you want test records in your local PostgreSQL database**:

```bash
cd /d/rent/rentkart
npx tsx --env-file=.env prisma/seed-demo.ts
```

These items are marked as demo/non-bookable. The script is not intended for Neon or real rentals. Sample imagery has not been invented for these listings; cards show a neutral no-photo state. The original seed script creates demonstration accounts including an administrator and should not be run in production.

## Changes in this overlay

- `web/src/main.tsx`, `index.css`, `shared.tsx`: navigation, mobile menu, brand, footer, reusable cards, loading/error/empty states and wishlist syncing.
- All existing page components, plus the new `Help.tsx`: homepage, discovery, sign in/sign up, lender onboarding, listing form, detailed booking quotes, reviews, dashboards, wishlist and rental guidance.
- `web/public/images/workshop-hero.webp`: original generated hero photography (illustrative, not a listing photo); compressed to WebP.
- `web/index.html`: page title, description, theme colour and system font fallback without the prior external font request.
- `src/accounts.ts`, `src/server.ts`: no production OTP log fallback; resend cooldown; sample listing booking/contact restrictions. Existing real booking and data contracts retained.
- `prisma/seed-demo.ts`: optional local-only sample seed.

## Code review: remaining priority issues

| Priority | Issue and location | Next step |
|---|---|---|
| Critical | `src/accounts.ts` uploads files to local `uploads/`; production ephemeral disk and HTTP/HTTPS URL generation may make pictures disappear or break. | Integrate persistent object storage and validated image handling; keep files private where appropriate. |
| Critical | `src/server.ts` has a listing approval endpoint, but the web app does not have an admin dashboard. Production listings enter PENDING unless auto-approved. | Implement actual admin moderation and listing approval UI. Do not enable unrestricted automatic approval. |
| Critical | `src/accounts.ts`, `src/server.ts`: in-memory OTP storage and limited abuse prevention; no general auth/API throttles. | Durable OTP or verification tokens, distributed rate limiting, expiry and session review. |
| High | `web/src/shared.tsx`, `src/server.ts`: JWT in localStorage. | Review session handling, XSS and consider secure HttpOnly cookie sessions with appropriate CSRF protection. |
| High | `src/accounts.ts`: verified renters can reveal owner phone before booking. | Decide on a privacy policy; introduce consent-based contact sharing or in-app messaging and abuse controls. |
| High | `src/server.ts`, `prisma/schema.prisma`: one unique email and one account type means a person can't easily rent and lend on the same account. | Design a unified account with renter/lender capabilities and a deliberate migration. |
| High | `src/pricing.ts`: claimed cheapest mix of daily/weekly/monthly rates is not always truly cheapest; e.g., 8 days with daily 100 and weekly 600 should consider 600 + 100 rather than 800. | Agree on the intended pricing policy, implement and test consistent quotes and charges. |
| High | `src/manage.ts` has accepted -> completed without an explicit handover/payment/return workflow, although enums exist. | Design a guarded booking lifecycle and audited state transitions. |
| High | No account recovery, phone verification, reporting/dispute support, or dedicated customer support. | Implement verified reset, abuse reporting, moderation and real policies before launch. |
| High | Payment is direct to owner, and commission exists in database but is not collected through a payment service. | Clearly disclose limitations; implement payments only after cancellation/deposit/refund flows and security are ready. |
| Medium | `src/server.ts` and `src/renter.ts`: no search or review pagination; public item endpoints return more data than cards need. | Paginate, select only needed fields, validate limits, add performance monitoring. |
| Medium | Existing README mentions recreating migration constraints. | Do not rewrite applied Prisma migrations. Use migration deploy for production and create new migrations only for schema changes. |

Do not present this development version as a fully verified or payment-protected marketplace. The rental help page explains current limits, not a legal privacy policy or guarantees.

## Verification performed

- Vite production build passed using the project's existing dependency lockfile.
- Frontend TypeScript check passed using temporarily installed React type declarations (no dependency manifest changes).
- Ten DOM smoke-test scenarios against the compiled frontend using mock data: populated home, empty home, search, renter signup/password visibility, lender entry, detail/calendar quote, demo detail, wishlist, dashboard, and help.
- Prisma schema validation and client generation passed; backend and demo seed transpilation passed.
- Mock handler tests passed for missing production email configuration, resend cooldown, OTP verify/single-use, and demo contact rejection. The real Brevo service and Neon were not contacted.
- The original live site was visually inspected, but the upgraded build has not been visually inspected in a real desktop/mobile browser or tested with the live database. Perform local browser and end-to-end testing before redeployment.
