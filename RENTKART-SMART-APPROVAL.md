# RentKart: rule-based automatic listing approval

This patch is designed for the existing RentKart premium UI, universal renter/lender accounts and email/phone verification upgrade. It changes only listing submission, pending-listing editing/rechecks, photo upload validation and related UI. It does not change registration, login, OTP delivery, database schema, or deployment environment variables.

## Install safely

1. In Git Bash, go to `/d/rent/rentkart`. Run `git status --short` to make sure any current local work is backed up/committed before overwriting files. Use the branch you normally deploy from (usually main).
2. Stop both development servers with Ctrl+C in their respective terminals.
3. Extract the ZIP **contents** to `D:\rent\rentkart`, replacing the matching files. The two folders must merge with your existing `src` and `web` folders. Do not copy the ZIP itself into your repository. No .env, uploads or database are included.
4. Backend terminal:
   ```bash
   cd /d/rent/rentkart
   npm run dev
   ```
5. Frontend terminal:
   ```bash
   cd /d/rent/rentkart/web
   npm run dev
   ```
6. Visit http://localhost:5173/lender and sign in with an email-verified account.

No additional package installation, Prisma migration, Prisma client generation, paid API or new Render environment variables are required for this patch.

## What the server checks

All required fields and types must be valid. Malformed or incomplete input is rejected with validation messages. A structurally valid listing is saved as APPROVED only if every rule passes, otherwise as PENDING, which is not publicly searchable.

- Verified account email (enforced before accepting uploads or listing requests).
- Meaningful title and description (basic heuristics), accepted category and plausible pickup locality, address and six-digit PIN format. No actual address verification.
- Daily rental rate ₹10–₹50,000; refundable deposit up to ₹2,00,000; consistent weekly/monthly price bounds. These are initial adjustable business rules, not assessed market values. A weekly rate must be at least the daily rate and no more than seven times daily; monthly must be at least the weekly rate (if supplied), otherwise daily, and at most 30 days' daily rent.
- A JPG/PNG photo uploaded by that account through RentKart, with validated file signature, size up to 3 MB, server-controlled URL and owner-bound signed filename. External, missing and unsigned legacy photo URLs fail. This is not image content or equipment ownership verification.
- Simple duplicate check against the same owner's other pending, published and paused non-demo listings (normalized title/category/locality, same photo URL). It does not detect all lookalike photos or cross-account fraud.
- Basic restricted-term and public contact/link checks. This is a keyword screen, not comprehensive moderation; legitimate terms may be flagged and prohibited content could evade the rules.

All decisions are made in the API, not in the browser. The old AUTO_APPROVE flag cannot bypass these checks, even if set to true. No new flag is needed. Only owners of pending, non-demo listings with a verified email can edit or recheck them. Suspended listings cannot be self-approved. Admins retain their existing explicit approval/suspension endpoint. Previously published items retain their status.

The policy lives in src/listing-review.ts.

## Try it

- Good example: "Cordless drill", "Working drill in good condition. Includes charger, battery and drill bits.", Power Tools, an accurate pickup address in Bhopal, actual PIN, ₹250 daily, ₹1,000 deposit, ₹1,500 weekly, real JPG/PNG image.
- Deliberately enter an inconsistent weekly price (e.g., ₹3,000 weekly with ₹250 daily), using a separate test listing. It must stay private and show the reason. Fix the weekly price and submit again.
- For old pending listings, open Dashboard > Lending > My listings > Run automatic checks. If a check fails, choose Edit listing and fix details. Older unsigned or missing photos need to be uploaded again. Save and recheck.
- In a private browser window, browse equipment. Only published listings should appear. Don't use fabricated listings on the live marketplace.

## Deploy once local testing succeeds

From the project root, on your production branch (usually main):
```bash
git status
git add src/accounts.ts src/listing-review.ts src/server.ts web/src/pages/Account.tsx web/src/pages/ListingForm.tsx web/src/pages/Dashboard.tsx web/src/pages/Home.tsx RENTKART-SMART-APPROVAL.md
git diff --cached --stat
git commit -m "Add rule-based automatic listing approval"
git push origin main
```
If not on main, don't push main before merging your changes into it. Check that both Render and Vercel deploy the new commit, then test the live lender dashboard. Leave DATABASE_URL, JWT_SECRET, BREVO_API_KEY, MAIL_FROM, CLIENT_URL and VITE_API_URL unchanged. The automatic approval rules use Render's built-in RENDER_EXTERNAL_URL for photo links; localhost defaults to the API port. An optional PUBLIC_API_ORIGIN is only needed for nonstandard API hosting.

## Current limitations

Render's free service has ephemeral storage: uploaded files can disappear on service restart/redeployment, including older listings. This patch checks that the photo exists when approval occurs, but does not make files persistent. Persistent image storage is a separate recommended next upgrade. Rotating JWT_SECRET also means old signed photos must be reuploaded for future rechecks. Rule-based checks alone are not proof of identity, physical ownership, image authenticity, legality or equipment safety; keep reporting and admin suspension available.

Tested against the supplied project copy: frontend production build and frontend type check; automated API tests with mocked database, and browser-DOM smoke tests covering existing accounts, verification, listing editing and rechecks. The live Render service, real PostgreSQL and your local Windows installation were not modified or tested. Full standalone backend TypeScript checking requires the project's missing Node type declarations; the current tsx runtime path was exercised via mocked handler tests.
