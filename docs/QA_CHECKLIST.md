# RentKart QA checklist

Use this checklist before merging an application change into main. Run the full
workflow against your local PostgreSQL database and test accounts you control.
Do not create fake listings, bookings or accounts on the public marketplace.

## Automated checks

From the project root:

```bash
node --import tsx --test tests/pricing.test.ts
npm run build --prefix web
```

The pricing suite covers integer paise, daily rates, optional weekly/monthly
packages and month boundaries. One future improvement is marked TODO:
optimizing combinations of weekly packages and remaining daily rates.

## Manual regression cases

Record each case as Pass, Fail, or Not tested. A checked box means it was
actually exercised for this release, not that the feature merely exists.

### Accounts and verification

- [ ] Register with a new local test email; correct validation errors are shown.
- [ ] Sign in with an existing account and open both renter and lender dashboards.
- [ ] Wrong-password login is rejected without leaking credentials.
- [ ] An unverified account cannot create an equipment listing or request a booking.
- [ ] Request an email verification code. With Brevo configured, confirm delivery;
  in local development without Brevo, use the code shown in the backend terminal.
- [ ] An incorrect or expired code fails. Repeated requests respect the resend cooldown.
- [ ] A correct code verifies the account and verification persists after sign-out.
- [ ] Optional phone confirmation remains separate from email verification.
- [ ] A normal user cannot access the admin verification page or privileged API routes.

### Listings and moderation

- [ ] Publish a valid local listing with a JPG or PNG image and valid prices.
- [ ] Verify the approved listing appears in Browse equipment.
- [ ] Use a distinct test listing with inconsistent weekly/monthly pricing.
  It must stay pending with an actionable reason.
- [ ] Edit the pending listing and rerun the checks; confirm publication only after passing.
- [ ] Try a duplicate from the same owner; automatic approval must not publish it.
- [ ] Use another account to attempt a pending-listing edit or recheck;
  verify the API refuses it.
- [ ] Pause an approved listing and confirm it disappears from public search.
- [ ] Confirm a suspended listing cannot be re-approved by its owner.
- [ ] Confirm public responses do not include the full pickup address.

### Renter and lender workflow

- [ ] Category, price, locality and availability filters produce the expected results.
- [ ] Save and remove an item from a wishlist.
- [ ] Request valid future rental dates and verify the quoted price.
- [ ] Confirm that demo listings and one's own equipment cannot be booked.
- [ ] Verify a second account cannot accept an unrelated booking request.
- [ ] Accept or reject a request from the equipment owner's dashboard.
- [ ] Confirm contact and pickup information are available only under the permitted rules.
- [ ] Complete a local test rental, then submit a review.

### UI and deployment

- [ ] Homepage, browsing, detail, account and dashboard pages render on desktop.
- [ ] Repeat the main flows at approximately 375 px and 768 px viewport widths.
- [ ] Confirm loading, empty, error and retry states are understandable.
- [ ] Verify the browser's production API requests target the deployed backend,
  not localhost.
- [ ] Verify both deployed services use the intended commit.

## Recording a failure

Capture the release commit, page, steps to reproduce, expected result, actual
result and relevant non-sensitive console/network status. Mask email addresses,
phone numbers, tokens, OTPs and pickup addresses from shared screenshots and logs.

Do not mark a check as passed until the observed result supports it.
