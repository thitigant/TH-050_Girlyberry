# UniPulse — Campus Feedback & Course Survey Platform

> **CPE 334: Introduction to Software Engineering in the Age of AI Agents (Semester 1/2026)**  
> **Section 1 | Team:** `TH-050 Girlyberry` (`@thitigant` `67070505214`, `@Ponatinylilbug` `67070505210`)  
> **Theme 10:** Review, Feedback, and Survey System  
> **Live GCP Cloud Run Deployment:** https://s17b15028-4d7hbszvwq-as.a.run.app

---

## 1. Project Overview

**UniPulse** is a full-stack academic survey and feedback platform delivering all 21 planned features (`F-01` through `F-21`) across Sprints 1–3, plus Lab 6 UAT defect resolutions (`#41`, `#42`) and Lab 7 k-anonymity privacy quorum controls (`minResponsesForSummary`). Educators (`SURVEY_OWNER`) can author rich surveys (`RATING`, `LIKERT_SCALE`, `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `SHORT_TEXT`), configure `IDENTIFIED` or `ANONYMOUS` response modes, enforce scheduled closing deadlines (`closesAt`) and cohort eligibility (`accessCode`, `allowedEmailDomain`), clone templates, inspect visual distribution charts, and export aggregate results in `CSV` and `JSON` with zero respondent PII leakage. Students (`RESPONDENT`) can browse active published surveys, submit verified responses with database-enforced duplicate prevention, and review personal submission receipts.

---

## 2. Engineering Documentation Index (Sprints 1–3)

| Artifact | Scope & Contents | Path |
| :--- | :--- | :--- |
| **Software Requirements Specification (SRS)** | Problem context, actors, `FR-01`–`FR-21`, `BR-01`–`BR-14`, `NFR-01`–`NFR-12`, Decisions `D-01`–`D-10` | [`docs/srs.md`](docs/srs.md) |
| **Feature Inventory & Traceability Matrix** | Complete feature catalog (`F-01`–`F-21`) and requirements-to-verification traceability | [`docs/features.md`](docs/features.md), [`docs/traceability.md`](docs/traceability.md) |
| **System-Level Software Design Specification (SDS)** | Modular monolith architecture, Prisma/PostgreSQL ERD, REST API & RBAC matrix, Cloud Run topology | [`docs/system-sds.md`](docs/system-sds.md) |
| **Three-Sprint Plan & Product DoD** | Sprint 1–3 feature allocations, dependencies, exit criteria, and Product Definition of Done | [`docs/sprints/plan.md`](docs/sprints/plan.md), [`docs/sprints/sprint-1/dod.md`](docs/sprints/sprint-1/dod.md) |
| **Sprint 1 Feature Contracts & STS** | `F-01`–`F-12` (`AC-01`–`AC-22`, `TEST-01`–`TEST-34`) + Lab 7 quorum maintenance | [`docs/sprints/sprint-1/features-sds.md`](docs/sprints/sprint-1/features-sds.md), [`docs/sprints/sprint-1/sts.md`](docs/sprints/sprint-1/sts.md) |
| **Sprint 2 Feature Contracts & STS** | `F-13`–`F-17` (`AC-23`–`AC-35`, `TEST-35`–`TEST-54`) | [`docs/sprints/sprint-2/features-sds.md`](docs/sprints/sprint-2/features-sds.md), [`docs/sprints/sprint-2/sts.md`](docs/sprints/sprint-2/sts.md) |
| **Sprint 3 Feature Contracts & STS** | `F-18`–`F-21` (`AC-36`–`AC-43`, `TEST-55`–`TEST-64`) | [`docs/sprints/sprint-3/features-sds.md`](docs/sprints/sprint-3/features-sds.md), [`docs/sprints/sprint-3/sts.md`](docs/sprints/sprint-3/sts.md) |

---

## 3. Technology Stack & Cloud Architecture

- **Frontend (`client/`):** React 19, Vite 8, TypeScript (Strict Mode), Oxlint
- **Backend (`server/`):** Node.js 24, Express 4, TypeScript (Strict Mode), Zod validation
- **Database & ORM:** PostgreSQL 16 (Google Cloud SQL in production), Prisma ORM 6
- **Authentication & Security:** Bcrypt password hashing (cost 12), HS256 JWT with DB-backed `RevokedToken` logout revocation, strict server-side RBAC and resource-ownership guards
- **Automated Verification:** Vitest + Supertest integration, boundary, calculation, and RBAC/ownership suites (`TEST-01`–`TEST-64` + Lab 6/7 regression tests)
- **CI/CD & Hosting:** Multi-stage `Dockerfile`, GitHub Actions (`ci-docker.yml` & `deploy.yml`), Google Artifact Registry, Google Cloud Run (`asia-southeast1`) + Cloud SQL Auth Proxy

---

## 4. Reproducible Local Setup, Testing & Deployment

### 4.1 Prerequisites
- **Node.js** `>= 20` (Node 24 recommended) and **npm**
- **PostgreSQL 16** (local service or Docker container on port `5432`)

### 4.2 Environment Configuration (No Secrets Committed)
Copy `server/.env.example` to `server/.env` and configure placeholder local values:

```bash
DATABASE_URL="postgresql://<DB_USER>:<DB_PASSWORD>@127.0.0.1:5432/survey?schema=public"
JWT_SECRET="<YOUR_LOCAL_DEV_JWT_SECRET>"
JWT_EXPIRES_IN="60m"
PORT=4000
NODE_ENV="development"
```

### 4.3 Install Dependencies, Push Schema & Seed Database
```bash
npm --prefix server ci
npm --prefix client ci

npm run prisma:generate
npm run prisma:db:push
npm run prisma:seed
```

### 4.4 Run Automated Tests, Typecheck & Production Builds
```bash
# Run full backend Vitest + Supertest suite against PostgreSQL
npm run test:server

# Run frontend TypeScript check + Oxlint
npm run test:client

# Compile backend TypeScript and bundle frontend SPA
npm run build:server
npm run build:client
```

### 4.5 Run Locally or via Unified Production Docker Image
```bash
# Start backend API (http://localhost:4000) and Vite dev client
npm --prefix server run dev
npm --prefix client run dev

# Or build and run the unified multi-stage Docker container
docker build -t unipulse:local .
docker run -p 8080:8080 --env-file server/.env unipulse:local
```

### 4.6 Observability & Readiness Probes (`F-20`)
- Liveness probe: `GET /api/health` → `{ "status": "ok", "service": "unipulse-server", "uptimeSeconds": ..., "timestamp": "..." }`
- Database readiness probe: `GET /api/ready` → `{ "status": "ready", "database": "connected", "dbLatencyMs": ... }`

---

## 5. Git Branching & Release Workflow

1. **Issue-Driven Work:** Every feature, defect fix, or maintenance change starts from a tracked GitHub Issue.
2. **Feature Branches:** Branched off `staging` (`feat/...`, `fix/...`, `docs/...`) with atomic commits referencing the Issue ID.
3. **Peer Review & CI Gate:** Pull Requests into `staging` require passing `CI and Docker Build` (`ci-docker.yml`) and teammate approval (no self-approval).
4. **Production Release:** Reviewed release PRs (`main ← staging`) trigger `.github/workflows/deploy.yml`, pushing the container to Artifact Registry, syncing Prisma schema against Cloud SQL, and deploying a new Cloud Run revision.

---

## 6. Seed Demo Accounts (Local & Grading Verification)

| Account | Email | Demo Password | Role | Primary Use |
| :--- | :--- | :--- | :--- | :--- |
| **Owner 1 (Alice)** | `owner1@unipulse.edu` | `Password123!` | `SURVEY_OWNER` | Authoring, publishing, closing, cloning, analytics & CSV/JSON export |
| **Owner 2 (Bob)** | `owner2@unipulse.edu` | `Password123!` | `SURVEY_OWNER` | Cross-owner `403 FORBIDDEN_OWNERSHIP` isolation testing |
| **Student 1 (Charlie)** | `student1@unipulse.edu` | `Password123!` | `RESPONDENT` | Catalog discovery, multi-choice/Likert/cohort submissions & receipts |
| **Student 2 (David)** | `student2@unipulse.edu` | `Password123!` | `RESPONDENT` | Multi-respondent quorum & independent submission verification |
