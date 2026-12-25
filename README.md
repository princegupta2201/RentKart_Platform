# RentKart (temporary name): API foundation

## Run (Node 20+, PostgreSQL)
    npm install
    cp .env.example .env      # then edit it
    npx prisma migrate dev --name init --create-only
    cat prisma/constraints.sql >> prisma/migrations/*_init/migration.sql
    npx prisma migrate dev
    npm run seed
    npm run dev

## Endpoints
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/equipment?search=&category=&city=&min=&max=&sort= | public |
| POST | /api/equipment | logged in |
| PATCH | /api/admin/equipment/:id | admin |
| POST | /api/bookings | logged in |
| PATCH | /api/bookings/:id/decision | owner |

Money is stored in paise (min/max filters too). Commission defaults to 15% of rent; the deposit is excluded.

## Plan
1. API foundation: auth, listings, booking requests (this stage)
2. React + TypeScript + Tailwind: design system, home, discovery, details, auth
3. Listing wizard with Cloudinary, listing edit/pause/delete, owner and renter dashboards
4. Razorpay test payments, deposits, handover/return, reviews
5. Admin dashboard, disputes, verification, password reset, maps, full seed data
