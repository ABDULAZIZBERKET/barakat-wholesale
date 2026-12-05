# Barakat Wholesale | B2B E-Commerce Platform & Admin Dashboard

[![CI](https://github.com/ABDULAZIZBERKET/barakat-wholesale/actions/workflows/ci.yml/badge.svg)](https://github.com/ABDULAZIZBERKET/barakat-wholesale/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-barakat--wholesale.vercel.app-000000?logo=vercel&logoColor=white)](https://barakat-wholesale.vercel.app/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![.NET 9](https://img.shields.io/badge/.NET-9.0%20Web%20API-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose%20Ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A production **Full-Stack B2B Wholesale E-Commerce Platform** built for wholesale winter jacket distribution using a **16-piece series (Sariya / السارية)** ordering model, paired with a real-time **Admin Dashboard** for sales analytics, inventory control, coupons, and order fulfillment.

**Live Storefront:** [https://barakat-wholesale.vercel.app/](https://barakat-wholesale.vercel.app/)

---

## Live Preview

### Arabic Storefront Hero (RTL)
![Barakat Wholesale Storefront Hero](docs/screenshots/storefront-hero.png)

### English B2B Wholesale Catalog (LTR — 16-Piece Series Ordering & Filters)
![Barakat Wholesale English Catalog](docs/screenshots/storefront-catalog.png)

---

## Architecture Overview

```mermaid
flowchart LR
    Client["Next.js 15 + React 19 Frontend\n(TypeScript, Tailwind CSS v4, Framer Motion, Recharts)"]
    API[".NET 9 REST API\n(JWT Auth, EF Core, Swagger, Static Uploads)"]
    PG[("Cloud PostgreSQL\n(Production via DATABASE_URL)")]
    SQLite[("SQLite\n(Zero-Config Local Dev)")]
    Media["Uploaded Product Media\n(/uploads)"]

    Client -- "HTTPS / REST + JWT Bearer" --> API
    API -- "Production" --> PG
    API -- "Local Dev Fallback" --> SQLite
    API --> Media
```

---

## Key Features

### Wholesale Storefront
- **16-Piece Series (Sariya) Ordering System:** Purpose-built B2B catalog, variant sizing, and wholesale cart workflow.
- **Responsive Modern UI:** Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and smooth **Framer Motion** interactions.
- **Coupon & Translation Support:** Built-in promo code validation and multilingual product translation support.
- **Direct WhatsApp & Store Integration:** Configurable store contact and wholesale ordering settings.

### Admin Dashboard (`/admin`)
- **Analytics & Revenue Charts:** Interactive business insights powered by **Recharts** (`AnalyticsController`).
- **Catalog & Media Management:** Full CRUD for winter jacket products with image uploads served from `/uploads` (`JacketsController`, `UploadsController`).
- **Order & Coupon Management:** Track wholesale order lifecycles and manage discount codes (`OrdersController`, `CouponsController`).
- **JWT-Protected Administration:** Secured with **JWT Bearer authentication** and configurable store credentials/settings (`AuthController`, `SettingsController`).

### Backend Engineering Highlights
- **Dual-Database Provider Switching:** Automatically connects to **PostgreSQL (Neon / Cloud)** when `DATABASE_URL` is configured (with built-in `postgres://` URI parsing), and falls back seamlessly to **SQLite** for instant zero-config local development.
- **Auto-Seeding on Startup:** `DbSeeder` initializes database schema and baseline store configuration on first run.
- **Containerized Full-Stack Setup:** Separate Dockerfiles for `backend` and `frontend` orchestrated via `docker-compose.yml`.

---

## API Modules (`backend/Controllers`)

| Controller | Responsibility |
| :--- | :--- |
| `AuthController` | Admin authentication & JWT Bearer token issuance |
| `JacketsController` | Wholesale jacket catalog, series details & inventory CRUD |
| `OrdersController` | Wholesale order creation, status updates & fulfillment tracking |
| `AnalyticsController` | Dashboard KPIs, sales trends & inventory analytics |
| `CouponsController` | Promotional coupon creation and validation |
| `UploadsController` | Product image upload handling & static media delivery |
| `SettingsController` | Store profile, WhatsApp number & admin configuration |
| `TranslateController` | Product content translation support |

---

## Project Structure

```text
.
├── backend/                 # ASP.NET Core 9 Web API
│   ├── Controllers/         # REST endpoints (Auth, Jackets, Orders, Analytics, Coupons, Uploads, Settings, Translate)
│   ├── Data/                # EF Core AppDbContext & DbSeeder
│   ├── DTOs/                # Request & Response DTOs
│   ├── Models/              # Domain entities
│   ├── Services/            # AuthService (JWT & password handling)
│   ├── Program.cs           # Dual DB setup (PostgreSQL/SQLite), CORS, JWT & Swagger
│   └── Dockerfile
├── frontend/                # Next.js 15 + React 19 + TypeScript App
│   ├── src/                 # App Router pages, components, context & API client
│   ├── public/              # Manifest & static assets
│   └── Dockerfile
├── docker-compose.yml       # Full-stack Docker orchestration
└── DEPLOY_FREE.md           # Deployment guide (Vercel + Cloud API + Neon PostgreSQL)
```

---

## Getting Started

### Option 1: Run with Docker Compose (Recommended)

```bash
git clone https://github.com/ABDULAZIZBERKET/barakat-wholesale.git
cd barakat-wholesale
docker compose up --build
```

> **Security Note:** Before deploying to production, replace `Jwt__Key`, `ALLOWED_ORIGINS`, and `DATABASE_URL` in `docker-compose.yml` or your hosting provider's environment variables with strong production secrets.

### Option 2: Run Locally Without Docker

#### 1. Backend (.NET 9 Web API)
```bash
cd backend
dotnet restore
dotnet run
```
- **API Base URL:** `http://localhost:5050`
- **Swagger UI:** `http://localhost:5050/swagger`

#### 2. Frontend (Next.js 15)
```bash
cd frontend
npm install
npm run dev
```
- **Storefront:** `http://localhost:3000`
- **Admin Dashboard:** `http://localhost:3000/admin`

### Environment Variables

| Variable | Service | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Backend | Optional PostgreSQL connection URL (falls back to local SQLite if omitted) |
| `Jwt__Key` | Backend | Secret key used to sign JWT Bearer tokens (set a strong random secret in production) |
| `ALLOWED_ORIGINS` | Backend | Comma-separated allowed CORS origins (defaults to `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | Frontend | Base URL of the `.NET 9` API (defaults to `http://localhost:5050`) |

> **Admin Access:** For local development, initial seeded admin credentials are defined in `backend/Data/DbSeeder.cs` and can be updated immediately from the **Store Settings** tab inside `/admin`. Never keep default development passwords in production.
