# RentKart

**Rent smarter. Own less.**

A full-stack equipment rental marketplace for discovering, listing and renting equipment in Bhopal, India. RentKart connects equipment owners with renters, offering transparent prices, availability filters, rental requests and a single account that supports both renting and lending.

[**Live website**](https://rent-kart-platform.vercel.app/) · [**Source code**](https://github.com/princegupta2201/RentKart_Platform) · [**Browse equipment**](https://rent-kart-platform.vercel.app/search)

<p align="center">
  <img src="web/public/images/workshop-hero.webp" alt="Workshop equipment featured on RentKart" width="720" />
</p>

## Project highlights

| Capability | Implementation |
| --- | --- |
| Equipment discovery | 10 equipment categories, search, location, pricing and availability filters |
| Unified accounts | 1 account, 2 experiences: renter and lender |
| Authentication | JWT sessions, bcrypt password hashing and 6-digit email OTP verification |
| Listing moderation | Rule-based approval with 8+ backend checks and pending-listing correction |
| Rental management | Booking requests, owner decisions, rental dates, returns and reviews |
| Deployment | React frontend on Vercel; Express API on Render; PostgreSQL database |

## Features

### Renter experience

- Search and filter equipment by category, price, location and availability.
- View rental rates, refundable deposits, owner contact-check indicators and reviews.
- Save equipment to a wishlist and request rental dates.
- Track booking requests and confirmed rentals from the renter dashboard.

### Lender experience

- Publish listings with equipment photos, pickup details and daily, weekly or monthly rates.
- Receive automated feedback on listings requiring corrections.
- Edit and recheck a pending listing, pause or resume an approved listing, and manage rental requests.
- Accept or reject booking requests and track equipment returns.

### Rule-based listing approval

Listings are checked on the server rather than approved blindly or depending on a paid moderation API.

```mermaid
flowchart TD
    A[Email-verified lender submits listing] --> B[Server validates listing]
    B --> C{All rules pass?}
    C -->|Yes| D[Publish listing]
    C -->|No| E[Keep listing pending]
    E --> F[Show specific validation reasons]
    F --> G[Lender edits or rechecks]
    G --> B
    D --> H[Visible in public search]
```

Checks cover required details, supported categories, pickup information, pricing consistency, uploaded photo format and ownership of the upload, duplicate listings, restricted terms and off-platform contact or links. The platform also retains administrative suspension controls. These are rule-based safeguards, not proof of ownership, identity or comprehensive fraud detection.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React |
| Backend | Node.js, Express.js, TypeScript, REST APIs |
| Database | PostgreSQL, Prisma ORM, Prisma Migrate |
| Authentication | JSON Web Tokens (JWT), bcryptjs, Brevo transactional email |
| Validation and security | Zod, Helmet, CORS, server-side ownership and role checks |
| Deployment and version control | Vercel, Render, GitHub, Git |

## Architecture

```mermaid
flowchart LR
    U[Web browser] --> V[React and TypeScript on Vercel]
    V <-->|HTTPS JSON / REST API| A[Express and Node.js on Render]
    A <-->|Prisma ORM| P[(PostgreSQL)]
    A --> E[Brevo email API]
    A --> I[Server-side image uploads]
    E --> U
```

The frontend and backend are separate applications within one repository. The API handles authentication, business logic, authorization and database operations; the frontend handles navigation, interaction and presentation.

## Repository structure

```text
RentKart_Platform/
├── prisma/
│   ├── migrations/          # Versioned database migrations
│   ├── schema.prisma        # PostgreSQL data model
│   └── seed-demo.ts         # Local-only sample listings
├── src/
│   ├── server.ts            # Express server and principal API routes
│   ├── accounts.ts          # Account verification and uploads
│   ├── listing-review.ts    # Automatic listing approval rules
│   ├── manage.ts            # Profiles, dashboards and listing management
│   ├── renter.ts            # Wishlist and rental reviews
│   ├── pricing.ts           # Rental pricing logic
│   └── verification.ts      # Contact confirmation and admin controls
├── web/
│   ├── public/              # Public assets
│   ├── src/
│   │   ├── pages/           # Application pages
│   │   ├── shared.tsx       # Shared components and API client
│   │   └── main.tsx         # Routes and application entry
│   └── vercel.json          # SPA routing configuration
├── .env.example             # Example environment variable names
├── package.json
└── README.md
```

## Local development

### Requirements

- Node.js 22 and npm (Node 20+ was used for the original API foundation)
- PostgreSQL running locally
- Git

### 1. Clone and configure the backend

```bash
git clone https://github.com/princegupta2201/RentKart_Platform.git
cd RentKart_Platform
npm install
```

Create a new local PostgreSQL database named `rentkart`. Copy `.env.example` to `.env` if one does not already exist, then set your **own local credentials** in that file.

```bash
cp -n .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random authentication secret |
| `CLIENT_URL` | Frontend origin, e.g. `http://localhost:5173` locally |
| `PORT` | API port; local default `4000` |
| `BREVO_API_KEY` | Private Brevo API key (needed for actual verification email delivery) |
| `MAIL_FROM` | Verified Brevo sender email |
| `NODE_ENV` | Set to `production` for production deployments |

Generate a fresh JWT secret locally, if necessary:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Store the generated value in your private `.env` file. Do not share or commit it.

### 2. Initialize the local database and run the API

```bash
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The API is served by default at `http://localhost:4000/api`.

For a local-only development preview, the optional `prisma/seed-demo.ts` script creates clearly labelled demonstration listings. It must not be used with a production database.

```bash
npx tsx --env-file=.env prisma/seed-demo.ts
```

Run that seed in a separate terminal from the repository root, against the configured local database. When Brevo is not configured in local development, the backend prints test OTPs in the backend terminal rather than sending email. Production email verification requires working Brevo credentials.

### 3. Start the frontend

In a second terminal from the repository root:

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

The frontend defaults to the local API. To use a different backend, set `VITE_API_URL` in a local frontend environment file. Only the public API base URL belongs in this variable: never expose secrets in client-side Vite variables.

### 4. Create a production frontend build

```bash
cd web
npm run build
```

Run from the repository root. The frontend build is generated in `web/dist/`.

## Selected REST API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Account creation and sign-in |
| POST | `/api/otp/send`, `/api/otp/verify` | Email verification |
| GET | `/api/equipment` | Search and browse approved listings |
| GET | `/api/equipment/:id` | Equipment details |
| POST | `/api/upload` | Upload an equipment photo |
| POST | `/api/equipment` | Create and automatically review a listing |
| PUT | `/api/listings/:id` | Edit an owned pending listing |
| POST | `/api/listings/:id/recheck` | Recheck an owned pending listing |
| GET | `/api/dashboard` | View account-specific dashboard data |
| POST | `/api/bookings` | Request rental dates |
| PATCH | `/api/bookings/:id/decision` | Owner acceptance or rejection |
| GET | `/api/saved` | View saved equipment |
| POST | `/api/saved/:id` | Toggle saved equipment |

Monetary values in the database and API are represented as integer paise to avoid floating-point currency errors.

## Deployment

- **Frontend:** Vercel (root directory `web`, Vite build, output `dist`).
- **Backend:** Render (Node.js/Express, environment variables stored through the service dashboard).
- **Database:** PostgreSQL, managed through Prisma migrations.
- **Email:** Brevo transactional email.

The production frontend's `VITE_API_URL` points to the deployed API, including the `/api` path. The backend's `CLIENT_URL` matches the public frontend origin. The GitHub production branch can trigger deployments to the connected services.

## Security and current scope

- Passwords are hashed with bcrypt; protected API routes use JWT and server-side authorization.
- Zod validates request input. Helmet and CORS configure web security headers and cross-origin access.
- Verified email is required for protected rental and listing operations. Optional phone contact confirmation is an assisted verification process; it is not SMS OTP or government-ID verification.
- Public listing responses do not expose the full pickup address. Contact and pickup information are shared through the application's access rules.
- Sensitive configuration, generated dependencies and user uploads belong outside version control.
- **Current limitations:** images use local server storage, which may not persist through free-host restart or redeployment; rule-based moderation is not an image-authenticity or legal-identity check; payments are arranged directly between users, not processed or protected by RentKart.

## Development roadmap

- [ ] Durable cloud image storage
- [ ] Improved rate limiting, recovery and verification reliability
- [ ] Additional moderation and reporting controls
- [ ] Booking notifications and rental lifecycle enhancements
- [ ] Secure payment integration after the rental workflow is validated
- [ ] Additional automated tests and CI checks

## Author

**Prince Gupta** — B.Tech, Electronics and Communication Engineering, IIIT Bhopal

[GitHub](https://github.com/princegupta2201) · [LinkedIn](https://www.linkedin.com/in/prince-gupta-459b28274/)

Built as a full-stack engineering project to explore marketplace design, secure APIs, relational data modeling, automated moderation and cloud deployment.
