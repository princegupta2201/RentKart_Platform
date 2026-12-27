# RentKart: Trust & Verification update

This overlay builds on the premium UI and universal-account update. One account continues to rent and lend. Existing accounts do not have to register again.

## What's included

- A private Trust & verification page at /verification, reachable from the account menu and dashboard.
- The existing email verification flow, with a clear status and no needless new email code for an already verified account.
- Optional staff-assisted mobile confirmation. A user explicitly requests a callback and receives a dedicated eight-character reference. A verified admin calls the saved mobile number and enters the reference read by the signed-in user. The admin must attest to making the callback. Calling and verifying must actually occur; the app cannot verify a real-world call itself.
- A pending/confirmed/declined administrator queue at /admin/verification, including cancellation, rejection and revocation. The backend checks the current database role and email verification, not simply the role in a token. Admins cannot approve their own account.
- Callback requests persist in the database, expire after seven days, have five reference attempts, and are limited to one request per account per 24 hours. Changing the mobile number invalidates its existing confirmation or pending request.
- Public listing and item pages show only genuine email/contact status, and booking participants see contact-check badges in their own dashboard. No private callback reference, mobile number, or email address is added to the public listing API.
- No collection of Aadhaar, government ID, bank documents, or uploaded identity proofs. Contact checks are NOT legal identity checks or proof of equipment ownership.

## 1. Apply locally

1. Back up any local modifications and the database if it contains important data. Stop the running backend/frontend (Ctrl+C).
2. Extract the ZIP into D:\rent\rentkart, the project root containing prisma, src and web. Replace the listed existing source files only.
3. Open Git Bash in the root. Check privately that your .env points to the LOCAL development database. This command prints only its hostname, not the password:

   cd /d/rent/rentkart
   node --env-file=.env -e "console.log('Database host:', new URL(process.env.DATABASE_URL).hostname)"

   Expect localhost or 127.0.0.1 for a local installation. If the host is remote, do not run the migration from your local terminal until the target is intentionally confirmed.

4. From the root, apply the included, additive migration and regenerate the Prisma client:

   npx prisma migrate deploy && npx prisma generate

   This applies pending migrations; it does not reset the database. Stop and report any error, and do not run migrate reset or db push --force-reset. The new migration adds six columns, an enum and an index; it does not delete existing account or rental data.

5. Start your backend in one Git Bash terminal:

   cd /d/rent/rentkart
   npm run dev

   Start your frontend in another:

   cd /d/rent/rentkart/web
   npm run dev

6. Sign in and open http://localhost:5173/verification. Existing email verification persists; request a callback only if you agree to be contacted. Mobile confirmation is optional; sending a request does not create a verified badge.

## 2. Test the admin flow

Use two accounts: your own email-verified operations account and a separate ordinary test account. Do NOT use a demo seed account or promote an arbitrary account. To intentionally promote your existing email-verified local operator account, from the project root run:

   npx tsx --env-file=.env prisma/promote-admin.ts "YOUR_OWN_ADMIN_EMAIL" --confirm

Replace the placeholder privately; don't share credentials. The script refuses non-local databases unless an explicit remote flag is provided. Never expose an admin-grant command as a website endpoint. Sign out and sign back in to the operator account. Visit http://localhost:5173/admin/verification (also in the account menu for verified admins).

With your ordinary test account, request a callback. On the operator account, call the requested number only with consent and enter the dedicated callback reference that the signed-in user reads. Do not ask for passwords, email OTPs, payment or documents. Reviewers must actually make the call; marking a number confirmed without it defeats the trust system. A reviewer cannot confirm their own account. Check the ordinary account's Trust & verification page and the owner's equipment listing afterwards. Also test changing the number in the profile and refreshing verification: the badge should disappear.

## 3. Production later, after local tests

No additional npm package, SMS API, or environment variable is required. Ordinary call costs and staff time may apply. Before any push that triggers deployment, ensure the backend's deployment process applies pending Prisma migrations and generates the Prisma client against the intended production environment. Back up production first. Keep your current working Render build/start arrangement and add the migration step if it does not already have one. Deploy the backend before the updated frontend. Do not use a local .env file containing production credentials to troubleshoot an inaccessible remote database. Do not use the demo seeder to create a production admin. For production operator provisioning use an authorized production terminal and intentionally verified account; do not publish credentials or make a web-based role-grant endpoint.

## Checks performed

- Prisma 6 schema validation and generation passed; migration SQL generated by Prisma diff and reviewed for additive-only operations.
- Frontend production build and frontend TypeScript check passed.
- 21 simulated browser smoke checks passed, including the previous universal-account flows and new consent, request, cancellation, confirmed status, signed-out and authorized/unauthorized admin pages.
- Backend bundle compiled. Mock API route tests passed for consent, verification requirement, callback request isolation, reference match/attempt cap, current database admin role, self-review denial, expiry, revocation, phone-change invalidation, and public response minimization.
- A full backend TypeScript check is not clean in the existing project (missing Node type declarations and existing API type errors). Runtime build and mocked route tests passed.
- No real database, production account, email provider or phone call tested or changed. The migration must be applied and verified on your local database before deployment. This is an early-pilot contact verification flow, not automated SMS verification, KYC, document verification, or a comprehensive security audit.
