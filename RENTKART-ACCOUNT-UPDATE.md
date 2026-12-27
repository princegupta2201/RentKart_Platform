# RentKart — Universal Account Update

Apply this overlay after the premium RentKart upgrade. It updates eight source files, not your entire project.

## What's changed
- Existing accounts can sign in from either /renter or /lender, with their existing email and password.
- An authenticated, email-verified account can rent and list equipment. Existing accountType values are only the default dashboard preference.
- The shared dashboard has Renting and Lending views. Rentals and listings remain scoped to the authenticated user.
- A duplicate email remains blocked. Users are directed to sign in with their existing account rather than creating a second one.
- Email verification, password checking, administrator checks, ownership checks and the ban on self-booking remain.
- This patch does not add phone verification or merge separate accounts.

## Apply locally
1. Keep any local modifications backed up (check git status).
2. Extract the ZIP into D:\rent\rentkart, the folder containing src and web. Allow replacement of the eight source files. Do not replace your whole project.
3. Restart your existing backend and frontend development processes. In one Git Bash terminal run:
   cd /d/rent/rentkart
   npm run dev
   In another terminal run:
   cd /d/rent/rentkart/web
   npm run dev
4. On localhost:5173, sign in with your existing renter account. Click List equipment. You should see the listing form if your email is verified.
5. Open My rentals and My listings in the account menu; switch the Renting and Lending tabs. Both views should work using the same session.
6. Sign out and sign in via the lender page with the same credentials. Do not register a second account.
7. Try the reverse with an existing lender account. Attempting to create a duplicate email should display a sign-in message.

No dependency installation, environment-variable changes, database reset, Prisma migration, or re-seeding is required. Existing credentials and database records are not included or changed by this ZIP.

## Test results
Production frontend build and TypeScript frontend check passed. Fifteen simulated browser smoke tests passed, including cross-role entry, login, dashboard tab switching, duplicate registration, and the existing page checks. Backend handlers passed mock-database tests for both initial roles, wrong passwords, duplicate signup, verified/unverified permissions, dashboard scoping and self-booking denial. The live database, live email delivery and production deployment were not tested or modified. Test with your own local account before publishing the update.
