# Nirmaan One Platform

Nirmaan One Platform is a hackathon demo solution that unifies a beneficiary journey across:

- School Adoption
- Skill Development
- Impact Hiring

It includes two connected applications:

- Programme Management Portal (source/mock operational system)
- Unified Beneficiary Tracker (integrated lifecycle, analytics, alerts, recommendations)

## Architecture

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Integration: Webhooks + REST pull for authoritative sync
- Charts: Recharts
- Auth: JWT (simple role-based access)

## Prerequisites

- Node.js 18+
- npm 9+
- MongoDB running locally or cloud URI

## Environment Variables

The backend currently reads from `backend/.env`.

Required values:

```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/nirmaan
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

Frontend values (`frontend/.env`):

```env
VITE_API_BASE_URL=http://localhost:5001/api
```

## Local Setup

### 1) Install dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2) Seed base programmes

```bash
npm --prefix backend run seed:programs
```

### 3) Start applications

```bash
npm --prefix backend run dev
npm --prefix frontend run dev
```

Backend: `http://localhost:5001`  
Frontend: `http://localhost:5173` (or next available Vite port)

## Demo Seed Data

To load a full fictional demo dataset (beneficiaries, enrollments, events, alerts, recommendations, failed integration sample):

```bash
npm --prefix backend run seed:demo
```

Seed includes:

- 13 beneficiaries
- 16 enrollments across all three programmes
- one end-to-end lifecycle journey
- recommendation examples
- alert examples
- failed webhook/integration event for monitor + retry demo
- lifecycle edge states including `REGISTERED`, `ELIGIBLE`, `ONBOARDED`, and `NOT_ELIGIBLE`

## Authentication and Demo Users

Simple JWT auth is enabled.

Demo users:

- `admin` (ADMIN)
- `operator` (PROGRAMME_OPERATOR)
- `steward` (DATA_STEWARD)
- `viewer` (TRACKER_VIEWER)

Demo password for all users:

- `Nirmaan@123`

## Test Commands

### Backend tests

```bash
npm --prefix backend test
```

Backend integration tests cover core and corner cases for:

- auth and route protection
- beneficiary validation and duplicate detection
- enrollment creation and duplicate active enrollment prevention
- status transition validation and override behavior
- webhook secret validation and idempotency
- integration-event retry flow

### Frontend tests

```bash
npm --prefix frontend test
```

### Frontend production build

```bash
npm --prefix frontend run build
```

## Core API Endpoints

Health:

- `GET /api/health`

Auth:

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Tracker integration:

- `POST /api/tracker/webhooks/programme-events`
- `GET /api/tracker/integration-events`
- `POST /api/tracker/integration-events/:eventId/retry`
- `POST /api/tracker/reconciliation/run`

## Suggested Deployment (Hackathon)

- Frontend: Vercel or Azure Static Web Apps
- Backend: Render / Azure App Service / Azure Container Apps
- Database: MongoDB Atlas

Set production-specific environment values and secrets before deployment.

## API Documentation

Current API is documented via route structure and payload examples in code and README.

Planned enhancement:

- Swagger/OpenAPI endpoint (recommended as post-hackathon hardening step)

## Known Limitations

- Current auth uses in-memory demo users (not persistent user management).
- Internal service secret is configuration-based for server-to-server trusted calls.
- Recharts bundle size is high for production optimization.
- Swagger/OpenAPI UI is not yet wired.
- Retry/reconciliation are designed for hackathon demonstrability, not large-scale throughput.
