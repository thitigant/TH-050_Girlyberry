# Feature Inventory (Part B & Final Delivery Part C)
**Course:** CPE 334 Introduction to Software Engineering in the Age of AI Agents  
**Theme 10:** Review, Feedback, and Survey System (**UniPulse**)  
**Team:** TH-050 Girlyberry (`@thitigant` `67070505214`, `@Ponatinylilbug` `67070505210`)  
**Document Version:** 2.0.0 (Final Release Baseline — 100% Delivered Across Sprints 1–3)  

---

## 1. Feature Catalog Overview
This catalog enumerates all 20 active system features (`F-01` to `F-21`, with `F-11` consolidated into `F-03`/`F-04` during Sprint 1 baseline review) spanning Sprints 1, 2, and 3, together with Lab 6 UAT defect resolutions (`#41`, `#42`) and Lab 7 maintenance evolution (`#35`). Every feature is **Complete & Released** on `main` and deployed to Google Cloud Run.

---

## 2. Sprint 1 Feature Inventory (Engineering Baseline & Vertical Slice)

| Feature ID | Feature Title | Target Sprint | Primary Actor | Associated Requirements | Final Released Scope & Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | User Authentication & Session Lifecycle | Sprint 1 | All Actors | `FR-01`–`FR-04`, `BR-01`, `BR-11`, `NFR-02`, `NFR-05` | **Complete:** Credential login with bcrypt (cost 12), HS256 JWT issuance (`60m`), `/api/auth/me` profile check, and DB-backed logout revocation via `RevokedToken`. |
| **F-02** | Role & Ownership Authorization Guards | Sprint 1 | All Actors | `BR-01`, `BR-07`, `BR-08`, `BR-10`, `NFR-02` | **Complete:** Server-side `requireAuth` and `requireRole` middleware plus resource-ownership checks (`401 UNAUTHORIZED`, `403 FORBIDDEN_ROLE`, `403 FORBIDDEN_OWNERSHIP`). |
| **F-03** | Create Draft Survey with Validation Limits | Sprint 1 (Rev. Lab 6 & 7) | Survey Owner | `FR-05`, `BR-02`, `BR-03`, `NFR-03` | **Complete:** Draft creation (`POST /api/surveys`) enforcing trimmed title `5–150` chars (`#41`), max `30` questions, and configurable `minResponsesForSummary` (`1..20`, default `3`, `#35`). |
| **F-04** | Survey Question Authoring & Draft Deletion | Sprint 1 (Rev. Lab 6) | Survey Owner | `FR-06`, `FR-07`, `BR-02`–`BR-04`, `BR-12`–`BR-14` | **Complete:** Ordered question authoring (`RATING`, `SINGLE_CHOICE`, `SHORT_TEXT`) in `DRAFT` status and `DRAFT`-only cascade deletion (`DELETE /api/surveys/:id`, `#42`). |
| **F-05** | Survey Lifecycle Management (Publish & Close) | Sprint 1 | Survey Owner | `FR-08`, `FR-09`, `BR-02`, `BR-04`, `BR-05`, `BR-10` | **Complete:** Atomic `DRAFT` → `PUBLISHED` (requires `>= 1` question, `422 EMPTY_SURVEY_CANNOT_PUBLISH`) and `PUBLISHED` → `CLOSED` transitions locking structural edits. |
| **F-06** | Browse Published Surveys Catalog | Sprint 1 | Respondent | `FR-10`, `BR-05`, `NFR-06`, `NFR-11` | **Complete:** Respondent catalog (`GET /api/surveys`) returning active `PUBLISHED` non-expired surveys with `hasSubmitted` indicator and zero draft leakage. |
| **F-07** | Survey Details & Question Rendering | Sprint 1 | Respondent | `FR-11`, `BR-05`, `NFR-06`, `NFR-11` | **Complete:** Detail view (`GET /api/surveys/:id`) rendering ordered questions/options while returning `404 SURVEY_NOT_FOUND` for non-owners querying `DRAFT` surveys. |
| **F-08** | Response Submission & Persistence | Sprint 1 | Respondent | `FR-12`, `FR-13`, `BR-05`, `BR-07`, `BR-12`, `BR-13`, `NFR-01`, `NFR-04` | **Complete:** Validated atomic PostgreSQL write (`POST /api/surveys/:id/responses`) blocking owner self-responses (`403 OWNER_CANNOT_RESPOND`) and out-of-range/empty answers (`422`). |
| **F-09** | Duplicate Submission Prevention | Sprint 1 | Respondent | `FR-14`, `BR-06`, `NFR-03` | **Complete:** Pre-flight check + database composite unique index `@@unique([surveyId, respondentId])` rejecting repeat or concurrent submissions with `409 DUPLICATE_SUBMISSION`. |
| **F-10** | Personal Submission History & Receipts | Sprint 1 | Respondent | `FR-15`, `BR-08`, `NFR-02` | **Complete:** Scoped receipt lookup (`GET /api/surveys/:id/responses/me` & `GET /api/responses/:id`) isolating each respondent's answers (`404` on cross-user access). |
| **F-12** | Aggregate Results Summary & Privacy Quorum | Sprint 1 (Rev. Lab 7) | Survey Owner | `FR-16`, `FR-17`, `BR-10`, `NFR-04`, `NFR-12` | **Complete:** Owner-only SQL/Prisma summary (`GET /api/surveys/:id/summary`) with zero PII and Lab 7 k-anonymity quorum lock (`privacyLocked` while `PUBLISHED` below threshold, unlocked at quorum or `CLOSED`). |

---

## 3. Sprint 2 Feature Inventory (Core Expansion)

| Feature ID | Feature Title | Target Sprint | Primary Actor | Associated Requirements | Final Released Scope & Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-13** | Anonymous Response Mode | Sprint 2 | Both Roles | `FR-18`, `BR-06`, `BR-08`, `NFR-12` | **Complete:** `responseMode: "ANONYMOUS"` redacting `respondentId` (`null`, `isAnonymous: true`) in receipts, summaries, and exports while keeping single-vote duplicate protection (`TEST-35`–`TEST-38`). |
| **F-14** | Advanced Question Types (`MULTIPLE_CHOICE`, `LIKERT_SCALE`) | Sprint 2 | Both Roles | `FR-06`, `FR-07`, `FR-13`, `BR-03`, `BR-12` | **Complete:** Multi-select checkbox authoring/taking/aggregation (`selectedOptionIds`, `2–10` unique options) and 5-point Likert agreement scales (`1..5`) across UI and API (`TEST-39`–`TEST-43`). |
| **F-15** | Scheduled Expiry & Automatic Closure (`closesAt`) | Sprint 2 | Survey Owner | `FR-20`, `BR-05`, `NFR-03` | **Complete:** Optional ISO-8601 `closesAt` deadline automatically excluding elapsed surveys from respondent catalog and rejecting late submissions with `400 SURVEY_NOT_ACCEPTING_RESPONSES` (`TEST-44`–`TEST-46`). |
| **F-16** | Respondent Eligibility & Cohort Access Control | Sprint 2 | Both Roles | `FR-19`, `BR-08`, `NFR-02` | **Complete:** Optional `accessCode` (`3–32` chars, hidden from respondent GET DTOs via `requiresAccessCode`) and `allowedEmailDomain` filter enforcing `403 COHORT_ACCESS_DENIED` (`TEST-47`–`TEST-50`). |
| **F-17** | Survey Duplication & Template Cloning | Sprint 2 | Survey Owner | `FR-05`, `FR-07`, `BR-02`, `BR-04`, `BR-10` | **Complete:** Atomic deep-copy cloning (`POST /api/surveys/:id/duplicate`) into a fresh `DRAFT` (`"Copy of ..."` truncated to 150 chars) with `Clone` button in Owner Portal (`TEST-51`–`TEST-54`). |

---

## 4. Sprint 3 Feature Inventory (Analytics, Export, Observability & Hardening)

| Feature ID | Feature Title | Target Sprint | Primary Actor | Associated Requirements | Final Released Scope & Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-18** | Visual Analytics & Distribution Charts | Sprint 3 | Survey Owner | `FR-16`, `FR-17`, `BR-10`, `NFR-06` | **Complete:** KPI summary header (Total Responses, Overall Mean Score, Status & Response Mode badges) and visual 1–5 frequency/percentage bars for all scale and choice types with 0-response NaN protection (`TEST-55`–`TEST-56`). |
| **F-19** | Survey Results Export (`CSV` / `JSON`) | Sprint 3 | Survey Owner | `FR-21`, `BR-10`, `NFR-02`, `NFR-12` | **Complete:** Authenticated owner-only `GET /api/surveys/:id/export?format=csv|json` generating RFC-4180 CSV and JSON attachments with zero respondent PII and dashboard download controls (`TEST-57`–`TEST-60`). |
| **F-20** | Health Check & System Observability Probe | Sprint 3 | System / Cloud Run | `NFR-01`, `NFR-04`, `NFR-08`, `NFR-09` | **Complete:** Sub-500ms `GET /api/health` liveness probe and `GET /api/ready` live PostgreSQL `SELECT 1` readiness probe reporting `dbLatencyMs` with zero secret exposure (`TEST-61`–`TEST-62`). |
| **F-21** | Error Resilience, Input Boundary Hardening & UX Polish | Sprint 3 | All Actors | `NFR-01`, `NFR-03`, `NFR-06`, `NFR-07` | **Complete:** Uniform `404 NOT_FOUND` API envelope, trimmed string/2000-char boundary enforcement, responsive `1240px` Owner table, export feedback banners, and zero-warning strict TypeScript/Oxlint builds (`TEST-63`–`TEST-64`). |

---

## 5. Scope Governance & Approved Change Log

| Proposal / Issue | Target Item | Description of Change | Rationale | Status |
| :--- | :--- | :--- | :--- | :--- |
| **CP-01** | `F-05` / `FR-09` | Moved manual Survey Closure (`POST /api/surveys/:id/close`) into Sprint 1. | Enabled full end-to-end verification of `DRAFT` → `PUBLISHED` → `CLOSED` lifecycle and `BR-05` in Sprint 1. | **Approved & Released** |
| **CP-02** | `BR-09` | Withdrew automatic response-count quota closure from Sprint 1. | Replaced by explicit manual owner closure (`FR-09`) and Sprint 2 scheduled `closesAt` deadline (`FR-20` / `F-15`). | **Approved & Released** |
| **CP-03** | `BR-02` / `BR-03` | Standardized survey title upper bound at `150` chars (`5–150`), text answer bound at `2000` chars, and question cap at `30` questions (`2–10` options). | Accommodates `"Copy of ..."` template cloning (`F-17`) and detailed academic reflections while bounding payload sizes. | **Approved & Released** |
| **CP-04 (Lab 7 #35)** | `F-03` / `F-12` / `BR-10` | Added `minResponsesForSummary` (`1..20`, default `3`) k-anonymity privacy quorum & `CLOSED` lifecycle override. | Prevents inference of individual student feedback when response counts are small while `PUBLISHED`. | **Approved & Released** |
| **Lab 6 Fixes (#41, #42)** | `F-03` / `F-04` / `BR-02` / `BR-14` | Enforced minimum 5-char title validation in `CreateSurveyView` and restricted `Delete` button & `DELETE /api/surveys/:id` strictly to `DRAFT` surveys. | Resolved both incoming partner UAT findings verified by Team TH-011 SoftCookie. | **Verified & Released** |

### Note on Feature ID Sequence (`F-11` Reconciliation)
In the initial baseline inventory, `F-11` was drafted as *Survey Question Editing in Draft Status*. During Sprint 1 baseline consolidation, draft question configuration was unified into `F-03` and `F-04` so draft creation and question ordering execute atomically. Identifier `F-11` was intentionally retired rather than renumbered to preserve auditability across Sprint 1–3 artifacts.
