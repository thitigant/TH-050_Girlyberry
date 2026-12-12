# Product Definition of Done (DoD) — Final Release Verification
**Course:** CPE 334 Introduction to Software Engineering in the Age of AI Agents (Semester 1/2026)  
**Theme 10:** Review, Feedback, and Survey System (**UniPulse**)  
**Team:** TH-050 Girlyberry (`@thitigant` `67070505214`, `@Ponatinylilbug` `67070505210`)  
**Document Version:** 2.0.0 (Final Project Delivery Review — Sprints 1–3, Lab 5–7)  

---

## 1. Product Definition of Done Overview
A feature, defect fix, or sprint release in **UniPulse** is accepted as **DONE** only when every item below is backed by executable automated tests, peer-reviewed Pull Requests, continuous integration checks, and live Google Cloud Run verification—never by unverified claim alone.

---

## 2. Final Product DoD Review Checklist (Sprints 1–3)

### 2.1 Feature & End-to-End Behavioral Completeness (`F-01`–`F-21`)
- [x] **Sprint 1 Baseline (`F-01`–`F-10`, `F-12`):** Full authentication/revocation lifecycle, RBAC & ownership guards, draft authoring, `DRAFT → PUBLISHED → CLOSED` state machine, respondent catalog, submission persistence, composite duplicate prevention (`409`), personal receipts, and SQL/Prisma aggregate summary implemented and verified.
- [x] **Lab 6 Partner UAT Defect Resolutions (`#41`, `#42`):** Enforced minimum 5-character title validation (`BR-02`) in client & server and restricted survey deletion UI & `DELETE /api/surveys/:id` endpoint strictly to `DRAFT` status (`BR-14`); re-tested and accepted by Team TH-011 SoftCookie.
- [x] **Lab 7 Controlled Evolution (`#35`):** Implemented configurable `minResponsesForSummary` (`1..20`, default `3`) k-anonymity privacy quorum locking `PUBLISHED` analytics below threshold while unlocking at quorum or `CLOSED`.
- [x] **Sprint 2 Core Expansion (`F-13`–`F-17`):** Implemented `ANONYMOUS` response mode (`respondentId: null` across receipts/summaries/exports), `MULTIPLE_CHOICE` (multi-select checkboxes) & `LIKERT_SCALE` (1–5 agreement scale) question workflows, scheduled `closesAt` expiry cutoff, `accessCode` & `allowedEmailDomain` cohort access control (`403 COHORT_ACCESS_DENIED`), and one-click `DRAFT` template cloning (`POST /api/surveys/:id/duplicate`).
- [x] **Sprint 3 Analytics, Export, Observability & Hardening (`F-18`–`F-21`):** Implemented visual KPI & 1–5 frequency/percentage distribution charts (with 0-response NaN guard), RFC-4180 `CSV` & `JSON` aggregate export (`GET /api/surveys/:id/export`), `/api/health` & `/api/ready` live PostgreSQL latency probes, and uniform error/boundary hardening (`404 NOT_FOUND`, `2000`-char/whitespace validation).

### 2.2 Automated Verification & TDD Discipline
- [x] **100% Automated STS Coverage (`TEST-01`–`TEST-64` + Lab 6 & Lab 7 Suites):** All 10 Vitest + Supertest test files in `server/tests/` execute against real PostgreSQL 16 in GitHub Actions CI (`ci-docker.yml`) with **0 failures, 0 skipped tests, and 0 mocked DB shortcuts**.
- [x] **Multi-Level Verification:** Covers pure unit calculation (`computeRatingSummary`), Zod input boundary validation, relational database persistence/constraints, calculation accuracy, and RBAC/ownership (`401`/`403`) across Sprint 1–3 endpoints.
- [x] **TDD Red-to-Green Evidence:** Recorded across Sprint 1 domain rules, Lab 6 defect regression tests (`#41`, `#42`), Lab 7 quorum boundary tests (`TEST-L7-01..06`), and Sprint 2/3 feature contracts.

### 2.3 Security, Privacy & Relational Data Integrity
- [x] Passwords hashed with `bcryptjs` cost factor 12 (`NFR-05`); zero secrets or credentials committed to Git.
- [x] HS256 JWT authentication with immediate `RevokedToken` database blacklist check on every protected request.
- [x] Plaintext `accessCode` stripped from respondent `GET /api/surveys` and `GET /api/surveys/:id` responses (`requiresAccessCode` boolean exposed instead).
- [x] Zero respondent PII (`email`, `name`, `respondentId`) leaked in `/summary`, `/analytics`, or `/export?format=csv|json` (`NFR-12`).
- [x] PostgreSQL relational integrity enforced via `@@unique([surveyId, respondentId])`, `@@unique([responseId, questionId])`, and `ON DELETE CASCADE` on draft questions/options.

### 2.4 Git Workflow, Peer Review & Static Code Health
- [x] Issue → Branch (`feat/*`, `fix/*`, `docs/*`) → PR into `staging` → Passing `CI and Docker Build` + substantive teammate review (zero self-approvals) → Reviewed Release PR (`main ← staging`).
- [x] `npm run build:server` (`tsc` strict mode), `npm run test:client` (`tsc -b && oxlint`), and `npm run build:client` (`vite build`) pass with **0 errors and 0 warnings**.

### 2.5 Cloud Deployment, Persistence & Reproducible Documentation
- [x] Unified multi-stage `Dockerfile` built, pushed to Google Artifact Registry, and deployed automatically via `.github/workflows/deploy.yml` to **Google Cloud Run** (`https://s17b15028-4d7hbszvwq-as.a.run.app`) connected to **Google Cloud SQL (PostgreSQL 16)**.
- [x] Durable relational data verified across container redeployments on Cloud Run (`GET /api/ready` confirms active Cloud SQL connection).
- [x] Complete final SRS, Feature Inventory, System SDS, Sprint 1–3 Feature Contracts & STS, Traceability Matrix, and reproducible `README.md` synchronized with the released codebase.

---

## 3. Honest Residual Limitations & Future Engineering Scope
- **In-App Creation of Surveys Without Editing Published Questions:** By design (`BR-04`), once a survey transitions to `PUBLISHED` or `CLOSED`, questions are locked to preserve statistical validity; owners modify recurring surveys by clicking **`Clone 📋`** (`F-17`) to generate a fresh editable `DRAFT`.
- **Comparative Cross-Question Filtering:** `F-18` delivers full visual frequency/percentage distribution charts and KPI summaries per question; multi-dimensional cross-tabulation filtering (e.g., filtering Q2 breakdown by respondents who rated Q1 = 5) is intentionally excluded to prevent k-anonymity re-identification on small cohorts.
- **External Email / SSO Integration:** Per SRS Section 3.2, institutional OAuth/SAML SSO and SMTP email invitations remain out of scope; cohort eligibility is enforced deterministically via authenticated `@domain` checks and `accessCode` passcodes (`F-16`).
