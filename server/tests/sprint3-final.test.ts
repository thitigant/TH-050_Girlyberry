import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/db/prisma.js';
import { signToken } from '../src/utils/jwt.js';

describe('Sprint 2 Batch 2 & Sprint 3 Complete Verification Suite (Issue #47: TEST-39..43, TEST-47..50, TEST-55..64)', () => {
  let owner1Token: string;
  let owner2Token: string;
  let student1Token: string;
  let student2Token: string;
  let student1Id: string;
  let student2Id: string;

  const createdSurveyIds: string[] = [];

  beforeAll(async () => {
    const owner1 = await prisma.user.findUnique({ where: { email: 'owner1@unipulse.edu' } });
    const owner2 = await prisma.user.findUnique({ where: { email: 'owner2@unipulse.edu' } });
    const student1 = await prisma.user.findUnique({ where: { email: 'student1@unipulse.edu' } });
    const student2 = await prisma.user.findUnique({ where: { email: 'student2@unipulse.edu' } });

    if (!owner1 || !owner2 || !student1 || !student2) {
      throw new Error('Seed accounts missing. Run npm run db:seed first.');
    }

    student1Id = student1.id;
    student2Id = student2.id;

    owner1Token = signToken(owner1).token;
    owner2Token = signToken(owner2).token;
    student1Token = signToken(student1).token;
    student2Token = signToken(student2).token;
  });

  afterAll(async () => {
    if (createdSurveyIds.length > 0) {
      await prisma.answer.deleteMany({
        where: { Response: { surveyId: { in: createdSurveyIds } } },
      });
      await prisma.response.deleteMany({
        where: { surveyId: { in: createdSurveyIds } },
      });
      await prisma.survey.deleteMany({
        where: { id: { in: createdSurveyIds } },
      });
    }
    await prisma.$disconnect();
  });

  // ===========================================================================
  // F-14: Advanced Question Types — MULTIPLE_CHOICE & LIKERT_SCALE (AC-26..28)
  // ===========================================================================
  describe('F-14 Advanced Question Types (MULTIPLE_CHOICE & LIKERT_SCALE)', () => {
    let f14SurveyId: string;
    let multiQuestionId: string;
    let multiOptionIds: string[] = [];
    let likertQuestionId: string;

    it('TEST-39 (AC-26): Owner creates draft survey with MULTIPLE_CHOICE (3 options) and LIKERT_SCALE questions', async () => {
      const res = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Sprint 3 Tooling & Agreement Survey',
          description: 'Evaluates multi-select tool preferences and Likert agreement.',
          minResponsesForSummary: 1,
          questions: [
            {
              text: 'Which DevOps tools did you use directly in Sprint 2/3?',
              type: 'MULTIPLE_CHOICE',
              isRequired: true,
              options: ['Docker', 'GitHub Actions', 'Cloud Run'],
            },
            {
              text: 'The pre-implementation STS improved our defect detection.',
              type: 'LIKERT_SCALE',
              isRequired: true,
            },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.Question).toHaveLength(2);
      expect(res.body.data.Question[0].type).toBe('MULTIPLE_CHOICE');
      expect(res.body.data.Question[0].QuestionOption).toHaveLength(3);
      expect(res.body.data.Question[1].type).toBe('LIKERT_SCALE');

      f14SurveyId = res.body.data.id;
      createdSurveyIds.push(f14SurveyId);
      multiQuestionId = res.body.data.Question[0].id;
      multiOptionIds = res.body.data.Question[0].QuestionOption.map((o: any) => o.id);
      likertQuestionId = res.body.data.Question[1].id;

      const pubRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/publish`)
        .set('Authorization', `Bearer ${owner1Token}`);
      expect(pubRes.status).toBe(200);
    });

    it('TEST-40 (AC-26): Rejects MULTIPLE_CHOICE question with < 2 options, > 10 options, or duplicate labels with 400 INVALID_PAYLOAD', async () => {
      const tooFewRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Invalid Multi Choice Too Few',
          questions: [
            { text: 'Pick tools', type: 'MULTIPLE_CHOICE', isRequired: true, options: ['OnlyOne'] },
          ],
        });
      expect(tooFewRes.status).toBe(400);
      expect(tooFewRes.body.error.code).toBe('INVALID_PAYLOAD');

      const tooManyRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Invalid Multi Choice Too Many',
          questions: [
            {
              text: 'Pick tools',
              type: 'MULTIPLE_CHOICE',
              isRequired: true,
              options: Array.from({ length: 11 }, (_, i) => `Opt ${i + 1}`),
            },
          ],
        });
      expect(tooManyRes.status).toBe(400);
      expect(tooManyRes.body.error.code).toBe('INVALID_PAYLOAD');

      const dupRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Invalid Multi Choice Duplicate',
          questions: [
            {
              text: 'Pick tools',
              type: 'MULTIPLE_CHOICE',
              isRequired: true,
              options: ['Docker', 'docker'],
            },
          ],
        });
      expect(dupRes.status).toBe(400);
      expect(dupRes.body.error.code).toBe('INVALID_PAYLOAD');
    });

    it('TEST-41 (AC-27): Respondent submits multiple selectedOptionIds and Likert score 1..5', async () => {
      const res = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: [multiOptionIds[0], multiOptionIds[1]] },
            { questionId: likertQuestionId, ratingValue: 4 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.answersRecorded).toBe(2);
    });

    it('TEST-42 (AC-27): Rejects empty required MULTIPLE_CHOICE, invalid option ID, and out-of-range Likert scores (0, 6) with 422', async () => {
      // 1. Empty selectedOptionIds: []
      const emptyMultiRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: [] },
            { questionId: likertQuestionId, ratingValue: 4 },
          ],
        });
      expect(emptyMultiRes.status).toBe(422);
      expect(emptyMultiRes.body.error.code).toBe('EMPTY_REQUIRED_ANSWER');

      // 2. Foreign/invalid option ID
      const badOptRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: ['opt_nonexistent_999'] },
            { questionId: likertQuestionId, ratingValue: 4 },
          ],
        });
      expect(badOptRes.status).toBe(422);
      expect(badOptRes.body.error.code).toBe('INVALID_OPTION_SELECTED');

      // 3. Likert score 0
      const lowLikertRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: [multiOptionIds[0]] },
            { questionId: likertQuestionId, ratingValue: 0 },
          ],
        });
      expect(lowLikertRes.status).toBe(422);
      expect(lowLikertRes.body.error.code).toBe('RATING_OUT_OF_RANGE');

      // 4. Likert score 6
      const highLikertRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: [multiOptionIds[0]] },
            { questionId: likertQuestionId, ratingValue: 6 },
          ],
        });
      expect(highLikertRes.status).toBe(422);
      expect(highLikertRes.body.error.code).toBe('RATING_OUT_OF_RANGE');

      // Now submit valid second response from student2 to verify multi-respondent aggregation in TEST-43
      const validSecondRes = await request(app)
        .post(`/api/surveys/${f14SurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: multiQuestionId, selectedOptionIds: [multiOptionIds[0], multiOptionIds[2]] },
            { questionId: likertQuestionId, ratingValue: 5 },
          ],
        });
      expect(validSecondRes.status).toBe(201);
    });

    it('TEST-43 (AC-28): Summary accurately aggregates MULTIPLE_CHOICE option percentages and LIKERT_SCALE mean/distribution', async () => {
      const res = await request(app)
        .get(`/api/surveys/${f14SurveyId}/summary`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalResponses).toBe(2);
      expect(res.body.data.privacyLocked).toBe(false);

      const multiSummary = res.body.data.questions[0].summary;
      expect(multiSummary.totalSelections).toBe(2);
      expect(multiSummary.options[0]).toMatchObject({ label: 'Docker', count: 2, percentage: 100 });
      expect(multiSummary.options[1]).toMatchObject({ label: 'GitHub Actions', count: 1, percentage: 50 });
      expect(multiSummary.options[2]).toMatchObject({ label: 'Cloud Run', count: 1, percentage: 50 });

      const likertSummary = res.body.data.questions[1].summary;
      expect(likertSummary.totalRatings).toBe(2);
      expect(likertSummary.averageScore).toBe(4.5);
      expect(likertSummary.distribution).toEqual({
        '1': 0,
        '2': 0,
        '3': 0,
        '4': 1,
        '5': 1,
      });
    });
  });

  // ===========================================================================
  // F-16: Respondent Eligibility & Cohort Access Control (AC-31..33)
  // ===========================================================================
  describe('F-16 Respondent Eligibility & Cohort Access Control', () => {
    let cohortSurveyId: string;
    let cohortQuestionId: string;

    it('TEST-47 (AC-31): Hides plaintext accessCode from Respondent GET payloads while exposing requiresAccessCode = true', async () => {
      const createRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'CPE 334 Section 1 Cohort Survey',
          accessCode: 'CPE334-S2',
          allowedEmailDomain: '@unipulse.edu',
          questions: [{ text: 'Rate lab pacing (1-5)', type: 'RATING', isRequired: true }],
        });

      expect(createRes.status).toBe(201);
      cohortSurveyId = createRes.body.data.id;
      cohortQuestionId = createRes.body.data.Question[0].id;
      createdSurveyIds.push(cohortSurveyId);

      await request(app)
        .post(`/api/surveys/${cohortSurveyId}/publish`)
        .set('Authorization', `Bearer ${owner1Token}`);

      // Owner can still view their configured accessCode
      const ownerDetail = await request(app)
        .get(`/api/surveys/${cohortSurveyId}`)
        .set('Authorization', `Bearer ${owner1Token}`);
      expect(ownerDetail.status).toBe(200);
      expect(ownerDetail.body.data.requiresAccessCode).toBe(true);
      expect(ownerDetail.body.data.accessCode).toBe('CPE334-S2');

      // Respondent sees requiresAccessCode: true & allowedEmailDomain, but raw accessCode is omitted
      const studentDetail = await request(app)
        .get(`/api/surveys/${cohortSurveyId}`)
        .set('Authorization', `Bearer ${student1Token}`);
      expect(studentDetail.status).toBe(200);
      expect(studentDetail.body.data.requiresAccessCode).toBe(true);
      expect(studentDetail.body.data.allowedEmailDomain).toBe('@unipulse.edu');
      expect(studentDetail.body.data.accessCode).toBeUndefined();

      const studentCatalog = await request(app)
        .get('/api/surveys')
        .set('Authorization', `Bearer ${student1Token}`);
      expect(studentCatalog.status).toBe(200);
      const item = studentCatalog.body.data.find((s: any) => s.id === cohortSurveyId);
      expect(item).toBeDefined();
      expect(item.requiresAccessCode).toBe(true);
      expect(item.accessCode).toBeUndefined();
    });

    it('TEST-48 (AC-32): Rejects submission without accessCode or with wrong accessCode with 403 COHORT_ACCESS_DENIED', async () => {
      const missingCodeRes = await request(app)
        .post(`/api/surveys/${cohortSurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [{ questionId: cohortQuestionId, ratingValue: 5 }],
        });
      expect(missingCodeRes.status).toBe(403);
      expect(missingCodeRes.body.error.code).toBe('COHORT_ACCESS_DENIED');

      const wrongCodeRes = await request(app)
        .post(`/api/surveys/${cohortSurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          accessCode: 'WRONG-CODE',
          answers: [{ questionId: cohortQuestionId, ratingValue: 5 }],
        });
      expect(wrongCodeRes.status).toBe(403);
      expect(wrongCodeRes.body.error.code).toBe('COHORT_ACCESS_DENIED');
    });

    it('TEST-49 (AC-32): Accepts submission when Respondent provides matching accessCode', async () => {
      const okRes = await request(app)
        .post(`/api/surveys/${cohortSurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          accessCode: 'CPE334-S2',
          answers: [{ questionId: cohortQuestionId, ratingValue: 5 }],
        });

      expect(okRes.status).toBe(201);
      expect(okRes.body.data.surveyId).toBe(cohortSurveyId);
    });

    it('TEST-50 (AC-33): Rejects submission when Respondent email domain does not match allowedEmailDomain', async () => {
      const createRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'KMUTT External Cohort Survey',
          allowedEmailDomain: '@kmutt.ac.th',
          questions: [{ text: 'Q1', type: 'SHORT_TEXT', isRequired: true }],
        });
      expect(createRes.status).toBe(201);
      const kmuttSurveyId = createRes.body.data.id;
      const kmuttQId = createRes.body.data.Question[0].id;
      createdSurveyIds.push(kmuttSurveyId);

      await request(app)
        .post(`/api/surveys/${kmuttSurveyId}/publish`)
        .set('Authorization', `Bearer ${owner1Token}`);

      // student1@unipulse.edu does not end with @kmutt.ac.th
      const subRes = await request(app)
        .post(`/api/surveys/${kmuttSurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [{ questionId: kmuttQId, textValue: 'Attempt from unipulse.edu' }],
        });
      expect(subRes.status).toBe(403);
      expect(subRes.body.error.code).toBe('COHORT_ACCESS_DENIED');
    });
  });

  // ===========================================================================
  // F-18 & F-19: Visual Analytics Breakdown & CSV/JSON Results Export (AC-36..40)
  // ===========================================================================
  describe('F-18 Visual Analytics Distribution & F-19 CSV/JSON Export', () => {
    let exportSurveyId: string;
    let zeroRespSurveyId: string;

    beforeAll(async () => {
      const createRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Sprint 3 Analytics & Export Evaluation',
          responseMode: 'ANONYMOUS',
          minResponsesForSummary: 1,
          questions: [
            { text: 'Overall platform reliability', type: 'RATING', isRequired: true },
            {
              text: 'Preferred export format, CSV or JSON?',
              type: 'SINGLE_CHOICE',
              isRequired: true,
              options: ['CSV Spreadsheet', 'JSON Payload'],
            },
            { text: 'Final remarks', type: 'SHORT_TEXT', isRequired: false },
          ],
        });

      exportSurveyId = createRes.body.data.id;
      createdSurveyIds.push(exportSurveyId);
      const qRating = createRes.body.data.Question[0].id;
      const qChoice = createRes.body.data.Question[1].id;
      const optCsv = createRes.body.data.Question[1].QuestionOption[0].id;
      const optJson = createRes.body.data.Question[1].QuestionOption[1].id;
      const qText = createRes.body.data.Question[2].id;

      await request(app)
        .post(`/api/surveys/${exportSurveyId}/publish`)
        .set('Authorization', `Bearer ${owner1Token}`);

      await request(app)
        .post(`/api/surveys/${exportSurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [
            { questionId: qRating, ratingValue: 5 },
            { questionId: qChoice, selectedOptionId: optCsv },
            { questionId: qText, textValue: 'Clean visual charts!' },
          ],
        });

      await request(app)
        .post(`/api/surveys/${exportSurveyId}/responses`)
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          answers: [
            { questionId: qRating, ratingValue: 3 },
            { questionId: qChoice, selectedOptionId: optJson },
          ],
        });

      // Zero-response DRAFT survey for AC-37 boundary test
      const zeroRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Zero Response Boundary Survey',
          questions: [
            { text: 'Unanswered Rating', type: 'RATING', isRequired: true },
            {
              text: 'Unanswered Choice',
              type: 'SINGLE_CHOICE',
              isRequired: true,
              options: ['Option A', 'Option B'],
            },
          ],
        });
      zeroRespSurveyId = zeroRes.body.data.id;
      createdSurveyIds.push(zeroRespSurveyId);
    });

    it('TEST-55 (AC-36): Returns normalized 1..5 frequency distribution and rounded averageScore for visual charts', async () => {
      const res = await request(app)
        .get(`/api/surveys/${exportSurveyId}/summary`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalResponses).toBe(2);
      const ratingSummary = res.body.data.questions[0].summary;
      expect(ratingSummary.averageScore).toBe(4);
      expect(ratingSummary.totalRatings).toBe(2);
      expect(ratingSummary.distribution).toEqual({
        '1': 0,
        '2': 0,
        '3': 1,
        '4': 0,
        '5': 1,
      });
    });

    it('TEST-56 (AC-37): Zero-response survey returns zeroed distribution buckets and averageScore = 0 without NaN', async () => {
      const res = await request(app)
        .get(`/api/surveys/${zeroRespSurveyId}/summary`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalResponses).toBe(0);
      expect(res.body.data.privacyLocked).toBe(false);

      const ratingSummary = res.body.data.questions[0].summary;
      expect(ratingSummary.averageScore).toBe(0);
      expect(Number.isNaN(ratingSummary.averageScore)).toBe(false);
      expect(ratingSummary.distribution).toEqual({
        '1': 0,
        '2': 0,
        '3': 0,
        '4': 0,
        '5': 0,
      });

      const choiceSummary = res.body.data.questions[1].summary;
      expect(choiceSummary.totalSelections).toBe(0);
      expect(choiceSummary.options.every((o: any) => o.count === 0 && o.percentage === 0)).toBe(true);
    });

    it('TEST-57 (AC-38): Owner exports survey results in JSON format with attachment header and zero respondent PII', async () => {
      const res = await request(app)
        .get(`/api/surveys/${exportSurveyId}/export?format=json`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-disposition']).toContain(`survey-${exportSurveyId}-results.json`);
      expect(res.body.data.format).toBe('json');
      expect(res.body.data.surveyId).toBe(exportSurveyId);
      expect(res.body.data.totalResponses).toBe(2);
      expect(res.body.data.questions).toHaveLength(3);

      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('student1@unipulse.edu');
      expect(serialized).not.toContain('student2@unipulse.edu');
      expect(serialized).not.toContain(student1Id);
      expect(serialized).not.toContain(student2Id);
      expect(serialized).not.toContain('respondentId');
    });

    it('TEST-58 (AC-39): Owner exports survey results in RFC-4180 CSV format with proper escaping and zero respondent PII', async () => {
      const res = await request(app)
        .get(`/api/surveys/${exportSurveyId}/export?format=csv`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain(`survey-${exportSurveyId}-results.csv`);

      const lines = res.text.trim().split(/\r?\n/);
      expect(lines[0]).toBe(
        'questionId,questionOrder,questionType,prompt,metricOrOption,countOrScore,percentage'
      );
      // Prompt containing comma ("Preferred export format, CSV or JSON?") must be RFC-4180 double-quoted
      expect(res.text).toContain('"Preferred export format, CSV or JSON?"');
      expect(res.text).toContain('averageScore,4,');
      expect(res.text).toContain('star_5,1,50.0%');
      expect(res.text).not.toContain('student1@unipulse.edu');
      expect(res.text).not.toContain(student1Id);
    });

    it('TEST-59 (AC-40): Rejects unsupported export format (?format=xml) with 400 INVALID_EXPORT_FORMAT', async () => {
      const res = await request(app)
        .get(`/api/surveys/${exportSurveyId}/export?format=xml`)
        .set('Authorization', `Bearer ${owner1Token}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_EXPORT_FORMAT');
    });

    it('TEST-60 (AC-40): Enforces role and ownership isolation on /export (401 guest, 403 Respondent, 403 non-owning Owner)', async () => {
      const guestRes = await request(app).get(`/api/surveys/${exportSurveyId}/export?format=csv`);
      expect(guestRes.status).toBe(401);

      const respondentRes = await request(app)
        .get(`/api/surveys/${exportSurveyId}/export?format=csv`)
        .set('Authorization', `Bearer ${student1Token}`);
      expect(respondentRes.status).toBe(403);
      expect(respondentRes.body.error.code).toBe('FORBIDDEN_ROLE');

      const foreignOwnerRes = await request(app)
        .get(`/api/surveys/${exportSurveyId}/export?format=csv`)
        .set('Authorization', `Bearer ${owner2Token}`);
      expect(foreignOwnerRes.status).toBe(403);
      expect(foreignOwnerRes.body.error.code).toBe('FORBIDDEN_OWNERSHIP');
    });
  });

  // ===========================================================================
  // F-20 & F-21: Health/Readiness Probes & Error/Input Boundary Hardening
  // ===========================================================================
  describe('F-20 Health & Readiness Probes & F-21 Boundary Resilience', () => {
    it('TEST-61 (AC-41): GET /api/health responds within < 500ms with status = ok and zero secrets', async () => {
      const start = Date.now();
      const res = await request(app).get('/api/health');
      const elapsedMs = Date.now() - start;

      expect(res.status).toBe(200);
      expect(elapsedMs).toBeLessThan(500);
      expect(res.body.status).toBe('ok');
      expect(typeof res.body.uptimeSeconds).toBe('number');
      expect(typeof res.body.timestamp).toBe('string');

      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('JWT_SECRET');
      expect(serialized).not.toContain('DATABASE_URL');
      expect(serialized).not.toContain('postgresql://');
    });

    it('TEST-62 (AC-42): GET /api/ready verifies active PostgreSQL connectivity and reports numeric dbLatencyMs', async () => {
      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ready');
      expect(res.body.database).toBe('connected');
      expect(typeof res.body.dbLatencyMs).toBe('number');
      expect(res.body.dbLatencyMs).toBeGreaterThanOrEqual(0);
    });

    it('TEST-63 (AC-43): Unmatched API route returns uniform 404 NOT_FOUND error envelope', async () => {
      const res = await request(app).get('/api/unknown-endpoint-999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        },
      });
    });

    it('TEST-64 (AC-43): Deterministically rejects oversized (>2000 char) text, whitespace-only required text, and non-DRAFT deletion without 500 errors', async () => {
      const createRes = await request(app)
        .post('/api/surveys')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Input Boundary Resilience Survey',
          questions: [{ text: 'Required detailed reflection', type: 'SHORT_TEXT', isRequired: true }],
        });
      expect(createRes.status).toBe(201);
      const boundarySurveyId = createRes.body.data.id;
      const textQId = createRes.body.data.Question[0].id;
      createdSurveyIds.push(boundarySurveyId);

      await request(app)
        .post(`/api/surveys/${boundarySurveyId}/publish`)
        .set('Authorization', `Bearer ${owner1Token}`);

      // 1. Oversized text answer (> 2000 chars) -> 400 INVALID_PAYLOAD
      const oversizedRes = await request(app)
        .post(`/api/surveys/${boundarySurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [{ questionId: textQId, textValue: 'A'.repeat(2001) }],
        });
      expect(oversizedRes.status).toBe(400);
      expect(oversizedRes.body.error.code).toBe('INVALID_PAYLOAD');

      // 2. Whitespace-only required text answer -> 422 EMPTY_REQUIRED_ANSWER
      const whitespaceRes = await request(app)
        .post(`/api/surveys/${boundarySurveyId}/responses`)
        .set('Authorization', `Bearer ${student1Token}`)
        .send({
          answers: [{ questionId: textQId, textValue: '       ' }],
        });
      expect(whitespaceRes.status).toBe(422);
      expect(whitespaceRes.body.error.code).toBe('EMPTY_REQUIRED_ANSWER');

      // 3. Deleting PUBLISHED survey rejected per BR-14 -> 400 SURVEY_NOT_DRAFT
      const delPublishedRes = await request(app)
        .delete(`/api/surveys/${boundarySurveyId}`)
        .set('Authorization', `Bearer ${owner1Token}`);
      expect(delPublishedRes.status).toBe(400);
      expect(delPublishedRes.body.error.code).toBe('SURVEY_NOT_DRAFT');
    });
  });
});
