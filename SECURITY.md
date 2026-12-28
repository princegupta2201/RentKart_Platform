# Security policy

RentKart is an early-stage equipment rental marketplace. Responsible
vulnerability reports are welcome. The application is not a payment processor,
a legal identity-verification service or a guarantee that equipment is genuine.

## Reporting a vulnerability

If private vulnerability reporting is enabled for this repository, open its
**Security** tab and choose **Report a vulnerability**. Otherwise, please contact
the maintainer privately using a contact method available on the maintainer's
GitHub profile. Do not post exploitable findings, credentials or personal data
in a public issue.

A useful report includes:

- The impacted page, API endpoint or feature.
- The affected commit or deployment, if known.
- Reproduction steps using only test accounts and synthetic data you own.
- Expected and observed behavior, impact and any suggested mitigation.
- Redacted screenshots or logs if necessary.

Do not access other users' accounts, extract or retain their data, disrupt the
service or conduct load testing against the public deployment. Report a
suspected exposure without collecting additional sensitive information.

## Maintainer checklist

- Keep real .env files, database connection strings, JWT secrets, Brevo keys,
  OTPs, tokens, database exports and personal user data outside Git.
- Treat suspected leaked credentials as compromised and revoke or rotate them
  promptly; deleting the latest copy alone does not remove historical exposure.
- Review GitHub security alerts and dependencies.
- Confirm authorization in the backend rather than relying on hidden UI buttons.
- Use test accounts and a separate local database for security regression checks.
- When changing contact or verification features, ensure public API responses
  do not include private pickup details or account verification references.
- Configure private vulnerability reporting in the repository settings if available.

## Current limitations

Rule-based listing checks reduce some common moderation risks but are not a
comprehensive fraud detector. Email and phone contact checks do not establish
legal identity or equipment ownership. Rate-limiting, durable OTP storage,
persistent image storage and broader security testing remain areas for improvement.

The project does not currently process or protect online rental payments.

For GitHub reporting guidance, see
[privately reporting vulnerabilities](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately).
