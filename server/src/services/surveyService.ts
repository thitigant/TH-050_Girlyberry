import crypto from 'crypto';
import { prisma } from '../db/prisma.js';
import { CreateSurveyInput } from '../validators/surveyValidator.js';
import { SurveyStatus, ResponseMode } from '@prisma/client';
import { AppError } from '../utils/errors.js';

export class SurveyService {
  async createDraftSurvey(ownerId: string, input: CreateSurveyInput) {
    const surveyId = `srv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

    // Build nested questions data
    const questionsData = (input.questions || []).map((q, qIndex) => {
      const questionId = `qst_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const optionsData = (q.options || []).map((optLabel, optIndex) => ({
        id: `opt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
        label: optLabel,
        displayOrder: optIndex + 1,
      }));

      return {
        id: questionId,
        text: q.text,
        type: q.type,
        isRequired: q.isRequired ?? true,
        displayOrder: q.displayOrder ?? qIndex + 1,
        QuestionOption: {
          create: optionsData,
        },
      };
    });

    const survey = await prisma.survey.create({
      data: {
        id: surveyId,
        ownerId,
        title: input.title,
        description: input.description,
        status: SurveyStatus.DRAFT,
        responseMode: (input.responseMode as ResponseMode) || ResponseMode.IDENTIFIED,
        minResponsesForSummary: input.minResponsesForSummary ?? 3,
        closesAt: input.closesAt ? new Date(input.closesAt) : null,
        accessCode: (input as any).accessCode ?? null,
        allowedEmailDomain: (input as any).allowedEmailDomain ?? null,
        updatedAt: new Date(),
        Question: {
          create: questionsData,
        },
      },
      include: {
        Question: {
          orderBy: { displayOrder: 'asc' },
          include: {
            QuestionOption: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });

    return survey;
  }

  async getOwnerSurveys(ownerId: string) {
    return prisma.survey.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            Question: true,
            Response: true,
          },
        },
      },
    });
  }

  async getPublishedSurveysForRespondent(respondentId: string) {
    const now = new Date();
    const surveys = await prisma.survey.findMany({
      where: {
        status: SurveyStatus.PUBLISHED,
        // Exclude surveys whose deadline has elapsed if closesAt is configured
        OR: [
          { closesAt: null },
          { closesAt: { gt: now } },
        ],
      },
      orderBy: {
        publishedAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        responseMode: true,
        allowedEmailDomain: true,
        accessCode: true,
        publishedAt: true,
        closesAt: true,
        _count: {
          select: {
            Question: true,
          },
        },
        Response: {
          where: {
            respondentId,
          },
          select: {
            id: true,
          },
        },
      },
    });

    return surveys.map((survey) => {
      const { Response, accessCode, ...rest } = survey;
      return {
        ...rest,
        requiresAccessCode: Boolean(accessCode),
        hasSubmitted: Response.length > 0,
      };
    });
  }

  async getSurveyById(surveyId: string, userId?: string) {
    // Single query fetching survey details, ordered questions/options, and user submission status
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        Question: {
          orderBy: { displayOrder: 'asc' },
          include: {
            QuestionOption: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
        ...(userId
          ? {
              Response: {
                where: { respondentId: userId },
                select: { id: true },
              },
            }
          : {}),
      },
    });

    if (!survey) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    // Zero Draft Leakage (NFR-11):
    // DRAFT surveys are private to the survey owner. Non-owners and respondents receive 404
    // to prevent disclosing the existence or contents of unreleased drafts.
    if (survey.status === SurveyStatus.DRAFT && (!userId || survey.ownerId !== userId)) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    // Note on CLOSED surveys:
    // CLOSED surveys remain readable by ID for authenticated users to view questions or submission
    // receipts (F-10 / FR-15). Response submissions to CLOSED surveys are rejected by BR-05 (HTTP 400).

    const { Response, accessCode, ...rest } = survey as any;
    const hasSubmitted = Array.isArray(Response) ? Response.length > 0 : false;
    const requiresAccessCode = Boolean(accessCode);
    const isOwner = Boolean(userId && survey.ownerId === userId);

    return {
      ...rest,
      ...(isOwner ? { accessCode } : {}),
      requiresAccessCode,
      hasSubmitted,
    };
  }

  async publishSurvey(surveyId: string, ownerId: string) {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        _count: {
          select: { Question: true },
        },
      },
    });

    if (!survey) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    if (survey.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
    }

    if (survey.status !== SurveyStatus.DRAFT) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot publish survey with status '${survey.status}'. Must be DRAFT.`
      );
    }

    if (survey._count.Question === 0) {
      throw new AppError(
        422,
        'EMPTY_SURVEY_CANNOT_PUBLISH',
        'Cannot publish a survey with zero questions. Add at least 1 question.'
      );
    }

    const now = new Date();
    // Atomic state transition to prevent concurrent race conditions
    const updateResult = await prisma.survey.updateMany({
      where: {
        id: surveyId,
        ownerId,
        status: SurveyStatus.DRAFT,
      },
      data: {
        status: SurveyStatus.PUBLISHED,
        publishedAt: now,
        updatedAt: now,
      },
    });

    if (updateResult.count === 0) {
      const current = await prisma.survey.findUnique({ where: { id: surveyId } });
      if (!current) {
        throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
      }
      if (current.ownerId !== ownerId) {
        throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
      }
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot publish survey with status '${current.status}'. Must be DRAFT.`
      );
    }

    return prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        Question: {
          orderBy: { displayOrder: 'asc' },
          include: {
            QuestionOption: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });
  }

  async closeSurvey(surveyId: string, ownerId: string) {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    if (survey.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
    }

    if (survey.status !== SurveyStatus.PUBLISHED) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot close survey with status '${survey.status}'. Only PUBLISHED surveys can be closed.`
      );
    }

    const now = new Date();
    // Atomic state transition
    const updateResult = await prisma.survey.updateMany({
      where: {
        id: surveyId,
        ownerId,
        status: SurveyStatus.PUBLISHED,
      },
      data: {
        status: SurveyStatus.CLOSED,
        closedAt: now,
        updatedAt: now,
      },
    });

    if (updateResult.count === 0) {
      const current = await prisma.survey.findUnique({ where: { id: surveyId } });
      if (!current) {
        throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
      }
      if (current.ownerId !== ownerId) {
        throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
      }
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot close survey with status '${current.status}'. Only PUBLISHED surveys can be closed.`
      );
    }

    return prisma.survey.findUnique({
      where: { id: surveyId },
    });
  }

  async deleteSurvey(surveyId: string, ownerId: string) {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    if (survey.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
    }

    // BR-14: Only DRAFT surveys can be deleted
    if (survey.status !== SurveyStatus.DRAFT) {
      throw new AppError(400, 'SURVEY_NOT_DRAFT', 'Only DRAFT surveys can be deleted.');
    }

    await prisma.survey.delete({
      where: { id: surveyId },
    });

    return { id: surveyId, deleted: true };
  }

  async duplicateSurvey(surveyId: string, requestingUserId: string) {
    // Fetch source survey with all questions and options ordered by displayOrder
    const source = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        Question: {
          orderBy: { displayOrder: 'asc' },
          include: {
            QuestionOption: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });

    if (!source) {
      throw new AppError(404, 'SURVEY_NOT_FOUND', 'Survey not found');
    }

    if (source.ownerId !== requestingUserId) {
      throw new AppError(403, 'FORBIDDEN_OWNERSHIP', 'Access denied. You do not own this survey.');
    }

    // Truncate "Copy of <title>" to 150 chars (AC-34)
    const cloneTitle = `Copy of ${source.title}`.slice(0, 150);
    const newSurveyId = `srv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

    const questionsData = source.Question.map((q) => {
      const newQId = `qst_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const optionsData = q.QuestionOption.map((opt) => ({
        id: `opt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
        label: opt.label,
        displayOrder: opt.displayOrder,
      }));

      return {
        id: newQId,
        text: q.text,
        type: q.type,
        isRequired: q.isRequired,
        displayOrder: q.displayOrder,
        QuestionOption: {
          create: optionsData,
        },
      };
    });

    // Atomic nested write — fresh DRAFT, no publishedAt/closedAt/closesAt
    const clone = await prisma.survey.create({
      data: {
        id: newSurveyId,
        ownerId: requestingUserId,
        title: cloneTitle,
        description: source.description,
        responseMode: source.responseMode,
        allowedEmailDomain: source.allowedEmailDomain,
        accessCode: source.accessCode,
        closesAt: null,
        status: SurveyStatus.DRAFT,
        publishedAt: null,
        closedAt: null,
        updatedAt: new Date(),
        Question: {
          create: questionsData,
        },
      },
      include: {
        Question: {
          orderBy: { displayOrder: 'asc' },
          include: {
            QuestionOption: {
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });

    return clone;
  }
}

export const surveyService = new SurveyService();
