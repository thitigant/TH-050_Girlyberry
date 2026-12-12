# Final Requirements-to-Verification Traceability Matrix (Part C)
**Course:** CPE 334 Introduction to Software Engineering in the Age of AI Agents (Semester 1/2026)  
**Theme 10:** Review, Feedback, and Survey System (**UniPulse**)  
**Team:** TH-050 Girlyberry (`@thitigant` `67070505214`, `@Ponatinylilbug` `67070505210`)  
**Document Version:** 2.0.0 (Final Released Verification Baseline — Sprints 1–3, Lab 5–7)  

---

## 1. Traceability Overview
This matrix provides complete, end-to-end bi-directional traceability across all **46 active baseline requirements** (**21** Functional Requirements `FR-01`–`FR-21`, **13** active Business Rules `BR-01`–`BR-08` & `BR-10`–`BR-14` with `BR-09` withdrawn under `CP-02`, and **12** Non-Functional Requirements `NFR-01`–`NFR-12`) to their realizing features (`F-01`–`F-21`), sprint/lab deliveries, numbered Acceptance Criteria (`AC-01`–`AC-43` & `AC-L7-01`–`04`), planned STS test IDs (`TEST-01`–`TEST-64`), actual executable test files/measurements, and final verified outcomes.

---

## 2. Functional Requirements Traceability (`FR-01` to `FR-21`)

| Req ID | Requirement Summary | Feature(s) | Sprint / Lab | Acceptance Criteria | Planned Test ID(s) | Actual Test File / Verification Method | Final Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Institutional user account provisioning & role assignment | `F-01` | Sprint 1 | `AC-01` | `TEST-01` | `server/prisma/seed.ts` & `server/tests/auth.test.ts` (`POST /api/auth/login` seeded role check) | **PASS** |
| **FR-02** | Credential authentication issuing signed HS256 JWT | `F-01` | Sprint 1 | `AC-01`, `AC-02` | `TEST-01`–`TEST-03` | `server/tests/auth.test.ts` (`TEST-01` valid login, `TEST-02` wrong password `401`, `TEST-03` unknown email `401`) | **PASS** |
| **FR-03** | Authenticated profile & role retrieval (`/api/auth/me`) | `F-01` | Sprint 1 | `AC-03` | `TEST-04`, `TEST-05` | `server/tests/auth.test.ts` (`TEST-04` valid Bearer token, `TEST-05` missing/forged token `401`) | **PASS** |
| **FR-04** | Session logout & DB `RevokedToken` blacklisting | `F-01` | Sprint 1 | `AC-04` | `TEST-06` | `server/tests/auth.test.ts` (`TEST-06` `POST /api/auth/logout` → immediate reuse rejected `401 TOKEN_REVOKED`) | **PASS** |
| **FR-05** | Create draft survey header & configurable privacy quorum | `F-03`, `F-17` | Sprint 1, Lab 6/7, Sprint 2 | `AC-07`, `AC-34`, `AC-L7-01` | `TEST-11`, `TEST-12`, `TEST-51`, `TEST-L7-01` | `server/tests/survey.test.ts`, `server/tests/lab6-defects.test.ts`, `server/tests/analytics.test.ts`, `server/tests/sprint2-batch1.test.ts` | **PASS** |
| **FR-06** | Author ordered questions (`RATING`, `LIKERT_SCALE`, `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `SHORT_TEXT`) | `F-04`, `F-14` | Sprint 1 & Sprint 2 | `AC-08`, `AC-26` | `TEST-11`, `TEST-12`, `TEST-39`, `TEST-40` | `server/tests/survey.test.ts` (`TEST-11..12`) & `server/tests/sprint3-final.test.ts` (`TEST-39..40`) | **PASS** |
| **FR-07** | Draft metadata configuration & deep-copy template cloning | `F-04`, `F-17` | Sprint 1 & Sprint 2 | `AC-08`, `AC-34`, `AC-35` | `TEST-11`, `TEST-51`–`TEST-54` | `server/tests/sprint2-batch1.test.ts` (`TEST-51..54` `POST /api/surveys/:id/duplicate`) | **PASS** |
| **FR-08** | Publish draft survey (`DRAFT` → `PUBLISHED`) | `F-05` | Sprint 1 | `AC-12`, `AC-13` | `TEST-15`, `TEST-16` | `server/tests/lifecycle.test.ts` (`TEST-15` non-null `publishedAt`, `TEST-16` empty draft `422`) | **PASS** |
| **FR-09** | Manually close active survey (`PUBLISHED` → `CLOSED`) | `F-05` | Sprint 1 (`CP-01`) | `AC-14` | `TEST-18` | `server/tests/lifecycle.test.ts` (`TEST-18` `POST /api/surveys/:id/close` non-null `closedAt`) | **PASS** |
| **FR-10** | Browse active published surveys catalog with `hasSubmitted` | `F-06` | Sprint 1 | `AC-10` | `TEST-10` | `server/tests/browse.test.ts` (`TEST-10` `GET /api/surveys` ordering, projection & `hasSubmitted`) | **PASS** |
| **FR-11** | Inspect published/closed survey details & ordered questions | `F-07` | Sprint 1 | `AC-11` | `TEST-11` | `server/tests/browse.test.ts` (`TEST-11` `GET /api/surveys/:id` ordered `Question` & `QuestionOption`) | **PASS** |
| **FR-12** | Submit authenticated response to published survey | `F-08`, `F-14` | Sprint 1 & Sprint 2 | `AC-15`, `AC-27` | `TEST-26`, `TEST-41` | `server/tests/response.test.ts` (`TEST-26`) & `server/tests/sprint3-final.test.ts` (`TEST-41`) | **PASS** |
| **FR-13** | Server validation of required answers, scales & options | `F-08`, `F-14`, `F-21` | Sprint 1–3 | `AC-19`, `AC-27`, `AC-43` | `TEST-31`, `TEST-32`, `TEST-42`, `TEST-64` | `server/tests/response.test.ts` (`TEST-31..32`) & `server/tests/sprint3-final.test.ts` (`TEST-42`, `TEST-64`) | **PASS** |
| **FR-14** | Single-submission duplicate detection & `409` rejection | `F-09`, `F-13` | Sprint 1 & Sprint 2 | `AC-17`, `AC-24` | `TEST-14`, `TEST-37` | `server/tests/response.test.ts` (`TEST-14` sequential & parallel race) & `server/tests/sprint2-batch1.test.ts` (`TEST-37`) | **PASS** |
| **FR-15** | View personal confirmation receipt & submitted answers | `F-10` | Sprint 1 | `AC-15` | `TEST-28` | `server/tests/response.test.ts` (`GET /api/surveys/:id/responses/me` & `GET /api/responses/:id`) | **PASS** |
| **FR-16** | Owner aggregate analytics dashboard & k-anonymity quorum | `F-12`, `F-18` | Sprint 1, Lab 7, Sprint 3 | `AC-20`–`AC-22`, `AC-36`, `AC-L7-02`–`04` | `TEST-29`, `TEST-55`, `TEST-L7-03`–`05` | `server/tests/analytics.test.ts` & `server/tests/sprint3-final.test.ts` (`TEST-55..56`) | **PASS** |
| **FR-17** | Authoritative mean score, 1–5 distribution & option % calc | `F-12`, `F-14`, `F-18` | Sprint 1–3 | `AC-20`, `AC-28`, `AC-36`, `AC-37` | `TEST-34`, `TEST-43`, `TEST-55`, `TEST-56` | `server/tests/analytics.test.ts` (`TEST-34`) & `server/tests/sprint3-final.test.ts` (`TEST-43`, `TEST-55..56`) | **PASS** |
| **FR-18** | Anonymous response mode (`respondentId: null` redaction) | `F-13` | Sprint 2 | `AC-23`–`AC-25` | `TEST-35`–`TEST-38` | `server/tests/sprint2-batch1.test.ts` (`TEST-35..38` creation, redacted receipt, `409` guard, zero-PII summary) | **PASS** |
| **FR-19** | Cohort access control (`accessCode` & `allowedEmailDomain`) | `F-16` | Sprint 2 | `AC-31`–`AC-33` | `TEST-47`–`TEST-50` | `server/tests/sprint3-final.test.ts` (`TEST-47` code redaction, `TEST-48..50` `403 COHORT_ACCESS_DENIED` & valid pass) | **PASS** |
| **FR-20** | Scheduled closing deadline (`closesAt`) cutoff & filtering | `F-15` | Sprint 2 | `AC-29`, `AC-30` | `TEST-44`–`TEST-46` | `server/tests/sprint2-batch1.test.ts` (`TEST-44..46` ISO timestamp, catalog exclusion & `400` late rejection) | **PASS** |
| **FR-21** | Aggregated results export in `CSV` (RFC-4180) and `JSON` | `F-19` | Sprint 3 | `AC-38`–`AC-40` | `TEST-57`–`TEST-60` | `server/tests/sprint3-final.test.ts` (`TEST-57` JSON, `TEST-58` CSV escaping, `TEST-59` `400` xml, `TEST-60` `401/403`) | **PASS** |

---

## 3. Business Rules Traceability (`BR-01` to `BR-14`)

| Rule ID | Business Rule Summary | Feature(s) | Sprint / Lab | Acceptance Criteria | Planned Test ID(s) | Actual Test File / Verification Method | Final Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BR-01** | Strict role enforcement (`SURVEY_OWNER`, `RESPONDENT`) | `F-01`, `F-02` | Sprint 1 | `AC-05`, `AC-08`, `AC-09` | `TEST-08`, `TEST-09` | `server/tests/authorization.test.ts` (`TEST-08..09` `403 FORBIDDEN_ROLE`) | **PASS** |
| **BR-02** | Trimmed title `5–150` chars & `>= 1` question to publish | `F-03`, `F-05` | Sprint 1 & Lab 6 (`#41`) | `AC-07`, `AC-13` | `TEST-12`, `TEST-16`, `TEST-UAT-01..02` | `server/tests/lab6-defects.test.ts`, `server/tests/survey.test.ts` (`TEST-12`), `server/tests/lifecycle.test.ts` (`TEST-16`) | **PASS** |
| **BR-03** | `1–30` questions max; `2–10` unique choice options | `F-03`, `F-04`, `F-14` | Sprint 1 & Sprint 2 | `AC-08`, `AC-26` | `TEST-12`, `TEST-40` | `server/tests/survey.test.ts` (`TEST-12` 31 questions `400`) & `server/tests/sprint3-final.test.ts` (`TEST-40`) | **PASS** |
| **BR-04** | Immutability of `PUBLISHED` / `CLOSED` survey structure | `F-05`, `F-17` | Sprint 1 & Sprint 2 | `AC-12`, `AC-14`, `AC-34` | `TEST-15`, `TEST-18`, `TEST-51` | `server/tests/lifecycle.test.ts` (invalid state transitions `400`) & `server/tests/sprint2-batch1.test.ts` (`TEST-51`) | **PASS** |
| **BR-05** | Responses accepted only while `PUBLISHED` and before `closesAt` | `F-05`, `F-08`, `F-15` | Sprint 1 & Sprint 2 | `AC-16`, `AC-30` | `TEST-19`, `TEST-20`, `TEST-46` | `server/tests/response.test.ts` (`TEST-19..20`) & `server/tests/sprint2-batch1.test.ts` (`TEST-46`) | **PASS** |
| **BR-06** | At most one submission per `(surveyId, respondentId)` (`409`) | `F-09`, `F-13` | Sprint 1 & Sprint 2 | `AC-17`, `AC-24` | `TEST-14`, `TEST-37` | `server/tests/response.test.ts` (`TEST-14` sequential + parallel `Promise.all`) & `server/tests/sprint2-batch1.test.ts` | **PASS** |
| **BR-07** | Survey Owner cannot respond to their own survey (`403`) | `F-02`, `F-08` | Sprint 1 | `AC-18` | `TEST-21`, `TEST-27` | `server/tests/response.test.ts` (`TEST-21 & TEST-27` `403 OWNER_CANNOT_RESPOND`) | **PASS** |
| **BR-08** | Respondent receipt isolation (`404` on cross-user access) | `F-02`, `F-10`, `F-16` | Sprint 1 & Sprint 2 | `AC-10`, `AC-23`, `AC-31` | `TEST-28`, `TEST-47` | `server/tests/response.test.ts` (`TEST-28`), `server/tests/authorization.test.ts`, `server/tests/sprint3-final.test.ts` | **PASS** |
| **BR-09** | *(Withdrawn under Change Proposal `CP-02`)* | — | — | — | — | Replaced by manual closure (`FR-09`) and `closesAt` (`FR-20`). | **N/A (CP-02)** |
| **BR-10** | Owner-only management/analytics/export + Lab 7 quorum gate | `F-02`, `F-12`, `F-17`, `F-19` | Sprint 1–3 & Lab 7 (`#35`) | `AC-06`, `AC-22`, `AC-35`, `AC-40`, `AC-L7-02..04` | `TEST-29`, `TEST-53`, `TEST-60`, `TEST-L7-03..06` | `server/tests/analytics.test.ts` (`TEST-29`, `TEST-L7-03..06`), `server/tests/sprint2-batch1.test.ts` (`TEST-53`), `server/tests/sprint3-final.test.ts` (`TEST-60`) | **PASS** |
| **BR-11** | Bcrypt password hashing (cost factor 12) | `F-01` | Sprint 1 | `AC-01`, `AC-02` | `TEST-01`, `TEST-02` | `server/prisma/seed.ts` (`bcrypt.hash(..., 12)`) & `server/tests/auth.test.ts` | **PASS** |
| **BR-12** | `RATING` and `LIKERT_SCALE` bounded to integers `[1, 5]` | `F-08`, `F-14` | Sprint 1 & Sprint 2 | `AC-19`, `AC-27` | `TEST-31`, `TEST-42` | `server/tests/response.test.ts` (`TEST-31`) & `server/tests/sprint3-final.test.ts` (`TEST-42` `0` & `6` → `422`) | **PASS** |
| **BR-13** | Required trimmed text non-empty (`422`), max `2000` chars (`400`) | `F-08`, `F-21` | Sprint 1 & Sprint 3 | `AC-19`, `AC-43` | `TEST-32`, `TEST-64` | `server/tests/response.test.ts` (`TEST-32`) & `server/tests/sprint3-final.test.ts` (`TEST-64` 2001 chars & whitespace) | **PASS** |
| **BR-14** | Only `DRAFT` surveys deletable (`400 SURVEY_NOT_DRAFT`) + cascade | `F-04`, `F-21` | Sprint 1, Lab 6 (`#42`), Sprint 3 | `AC-43` | `TEST-64` + UAT Retest | `server/tests/sprint3-final.test.ts` (`TEST-64` `DELETE /api/surveys/:id`) & `OwnerSurveysView.tsx` (`s.status === 'DRAFT'`) | **PASS** |

---

## 4. Non-Functional Requirements Traceability & Measurements (`NFR-01` to `NFR-12`)

| NFR ID | Category & Quantitative Target | Feature(s) | Sprint / Lab | Planned Test / Probe | Actual Verification Method & Measured Result | Final Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **NFR-01** | **API Latency:** Health, survey read, and submission endpoints respond within `<= 500 ms` | `F-08`, `F-20` | Sprint 1–3 | `TEST-61` & Live Cloud Run probe | `server/tests/sprint3-final.test.ts` (`TEST-61` asserts `elapsedMs < 500`); live Cloud Run `/api/health` & `/api/ready` respond in `< 150 ms` (`dbLatencyMs` `2–25 ms`). | **PASS** |
| **NFR-02** | **100% Server Authorization:** Unauthenticated → `401`; wrong role/owner/cohort → `403` | `F-01`, `F-02`, `F-16`, `F-17`, `F-19` | Sprint 1–3 | `TEST-05`–`09`, `TEST-29`, `TEST-48`, `TEST-50`, `TEST-52`–`53`, `TEST-60` | Verified across `auth.test.ts`, `authorization.test.ts`, `lifecycle.test.ts`, `analytics.test.ts`, `sprint2-batch1.test.ts`, and `sprint3-final.test.ts`. | **PASS** |
| **NFR-03** | **Uniform JSON Envelope:** `{ data }` on 2xx and `{ error: { code, message } }` on 4xx/5xx | `F-01`–`F-21` | Sprint 1–3 | `TEST-12`, `TEST-63`, `TEST-64` | Verified across all 10 Supertest suites including `TEST-63` (`GET /api/unknown-endpoint-999` → `404 NOT_FOUND` envelope). | **PASS** |
| **NFR-04** | **Relational Persistence:** Zero data loss across container restarts & Cloud Run redeployments | `F-03`–`F-10`, `F-20` | Lab 5–7 & Sprint 3 | `TEST-62` & Redeployment check | PostgreSQL 16 (Cloud SQL) verified across Cloud Run revisions `00001` through latest release; pre-existing surveys & responses persist intact. | **PASS** |
| **NFR-05** | **Credential Security:** Bcrypt cost 12; zero plaintext passwords or secrets leaked | `F-01`, `F-20` | Sprint 1 & Sprint 3 | `TEST-01`, `TEST-61` | `seed.ts` uses `bcrypt.hash(..., 12)`; `TEST-61` verifies zero `JWT_SECRET` / `DATABASE_URL` exposure; `.env` git-ignored. | **PASS** |
| **NFR-06** | **Explicit UI States:** Loading, Empty, Error, Privacy-Locked, and Receipt/Export confirmation states | `F-06`–`F-21` | Sprint 1–3 | UI inspection & Partner UAT | Verified across `BrowseSurveysView`, `CreateSurveyView`, `SurveyTakingView`, `OwnerSurveysView`, and `SurveySummaryDashboard` on live Cloud Run. | **PASS** |
| **NFR-07** | **Strict TypeScript & Lint Cleanliness:** `0` compiler errors and `0` Oxlint warnings/errors | `F-01`–`F-21` | Sprint 1–3 | CI `test:client`, `build:server`, `build:client` | `tsc` (server + tests), `tsc -b && oxlint` (client: `0 warnings, 0 errors`), and `vite build` pass in GitHub Actions `ci-docker.yml`. | **PASS** |
| **NFR-08** | **Container Readiness:** Multi-stage production `Dockerfile` builds reproducibly | `F-20` | Lab 5 & Sprint 3 | CI `docker build` step | Verified on every PR/push in `.github/workflows/ci-docker.yml` (`docker build --tag unipulse-ci:$GITHUB_SHA .`). | **PASS** |
| **NFR-09** | **Cloud Deployability:** Automated CD to Google Cloud Run + Cloud SQL | `F-20` | Lab 5–7 & Sprint 3 | `.github/workflows/deploy.yml` | Automated Artifact Registry push + Prisma schema sync + Cloud Run deploy live at `https://s17b15028-4d7hbszvwq-as.a.run.app`. | **PASS** |
| **NFR-10** | **Deterministic Seed Reproducibility:** Idempotent `npm run prisma:seed` | `F-01`, `F-03` | Sprint 1–3 | CI database seed step | Executed automatically on clean `postgres:16-alpine` container in every GitHub Actions CI run prior to Vitest execution. | **PASS** |
| **NFR-11** | **Zero Draft Leakage:** Unreleased `DRAFT` surveys hidden from catalog and return `404` to non-owners | `F-06`, `F-07`, `F-08` | Sprint 1 | `TEST-10`, `TEST-20` | `server/tests/browse.test.ts` (`GET /api/surveys` & `GET /api/surveys/:id` → `404`) and `server/tests/response.test.ts` (`TEST-20`). | **PASS** |
| **NFR-12** | **Respondent Privacy & k-Anonymity:** Zero PII in summaries/exports + quorum lock below `minResponsesForSummary` | `F-12`, `F-13`, `F-19` | Sprint 1–3 & Lab 7 (`#35`) | `TEST-38`, `TEST-57`, `TEST-58`, `TEST-L7-03..05` | `analytics.test.ts`, `sprint2-batch1.test.ts` (`TEST-38`), and `sprint3-final.test.ts` (`TEST-57..58`) assert zero emails/IDs in JSON & CSV payloads. | **PASS** |

---

## 5. Final Verification Summary
- **Functional Requirements (`FR-01`–`FR-21`):** **21 / 21 Verified & Passing (100%)**
- **Active Business Rules (`BR-01`–`BR-08`, `BR-10`–`BR-14`):** **13 / 13 Verified & Passing (100%)** *(with `BR-09` formally retired via `CP-02`)*
- **Non-Functional Requirements (`NFR-01`–`NFR-12`):** **12 / 12 Verified & Passing (100%)**
- **Automated Test Files (`server/tests/*.test.ts`):** **10 Suites (`TEST-01`–`TEST-64` + `TEST-UAT-01..02` + `TEST-L7-01..06`) — 100% Green in CI**
