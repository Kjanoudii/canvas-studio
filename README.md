# Canvas Studio

A full-stack creative studio platform — workshop bookings, a product shop, private event management, and a comprehensive admin CMS.

> This is a generalised rebuild of production patterns with mock data, built to demonstrate architecture and implementation approach.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS, TypeScript |
| Backend | .NET 9 Web API, EF Core 9 |
| Database | PostgreSQL 17 |
| Payments | UPayments (KNET, Visa, credit card) |
| Infrastructure | Docker Compose |

## Features

- Workshop sessions with capacity management and online booking
- Product shop with categories, stock tracking, and discount codes
- Gift card purchase and redemption
- Private event booking with admin approval flow
- Walk-in revenue tracking
- Role-based admin CMS (Admin, Manager, Employee)
- Colour-coded audit log
- Invoice PDF generation (orders and bookings)
- Transactional email (booking confirmations, order confirmations, gift card issuance)
- Website content management (homepage sections editable from admin)

## Quick Start

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Git

### 1. Clone and configure

```bash
git clone https://github.com/Kjanoudii/canvas-studio.git
cd canvas-studio
cp .env.example .env
```

Edit `.env` and fill in:
- `JWT_SECRET` — any random string, 32+ characters
- `UPAYMENTS_API_KEY` / `UPAYMENTS_SECRET_KEY` — UPayments sandbox credentials (or leave blank to skip payment flows)
- SMTP credentials — any SMTP provider (Resend, Mailgun, etc.), or leave blank to skip emails

### 2. Start the stack

```bash
docker compose up --build -d
```

This starts the database, runs all migrations automatically, and starts both the backend and frontend.

| Service | URL |
|---|---|
| Frontend | http://localhost:3100 |
| Backend API | http://localhost:3101 |
| Swagger | http://localhost:3101/swagger |

### 3. Seed demo data

```bash
docker compose exec backend dotnet Canvas Studio.dll --seed
```

This creates:
- An admin account (`admin@canvasstudio.com` / `Admin1234!`)
- Sample workshops, sessions, and instructors
- Sample products and categories
- Sample orders and bookings with realistic mock data
- Placeholder images

### 4. Log into the admin

Go to [http://localhost:3100/admin](http://localhost:3100/admin) and log in with the seeded admin credentials.

## Project Structure

```
canvas-studio/
├── frontend/          # Next.js 15 app
│   ├── src/
│   │   ├── app/       # App Router pages (site + admin)
│   │   ├── components/
│   │   └── lib/
│   └── public/
├── backend/           # .NET 9 Web API
│   ├── Controllers/
│   ├── Models/
│   ├── Data/          # DbContext + seeders
│   ├── Services/      # Email, invoice, payment
│   └── Migrations/
├── docker-compose.yml
└── .env.example
```

## Architecture Notes

- **Auth:** JWT with role claims (`Admin`, `Manager`, `Employee`, `Customer`). Tokens are issued at `/api/auth/login` and expected as `Authorization: Bearer <token>` on protected routes.
- **Payments:** UPayments HMAC-signed payload. The backend initiates a redirect URL and handles both the browser callback and server-side webhook to confirm payment — idempotent by `PaymentReference`.
- **Gift cards:** Codes in `CVSS-XXXX-XXXX` format, issued automatically on payment confirmation for products in the "Gift Cards" category. Balance deducted at payment confirmation, not order creation, to avoid burning balance on abandoned carts.
- **Media:** Uploaded files stored in a Docker volume at `/app/uploads`, served via `/api/media/{filename}`.
- **Migrations:** Applied automatically on backend startup via `context.Database.MigrateAsync()`.
