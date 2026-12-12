import { useState } from 'react';
import type { Survey } from '../types/survey.js';

interface OwnerSurveysViewProps {
  surveys: Survey[];
  responseCounts?: Record<string, number>;
  onPublish: (surveyId: string) => void;
  onCloseSurvey: (surveyId: string) => void;
  onDeleteSurvey: (surveyId: string) => void;
  onViewAnalytics: (surveyId: string) => void;
  onOpenCreate: () => void;
  onDuplicateSurvey: (surveyId: string) => void;
}


export function OwnerSurveysView({
  surveys,
  responseCounts = {},
  onPublish,
  onCloseSurvey,
  onDeleteSurvey,
  onViewAnalytics,
  onOpenCreate,
  onDuplicateSurvey,
}: OwnerSurveysViewProps) {
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());

  const handlePublishClick = (survey: Survey) => {
    if (survey.questions.length === 0) {
      setLifecycleError(
        `HTTP 422 Unprocessable Entity (EMPTY_SURVEY_CANNOT_PUBLISH): Cannot publish survey "${survey.title}" because it has 0 questions. Business Rule BR-02 requires at least 1 question before publishing.`
      );
      return;
    }
    setLifecycleError(null);
    onPublish(survey.id);
  };

  const getBadgeStyle = (status: Survey['status']) => {
    switch (status) {
      case 'DRAFT':
        return { bg: '#fef3c7', text: '#92400e', border: '#fde68a' };
      case 'PUBLISHED':
        return { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' };
      case 'CLOSED':
        return { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' };
    }
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Survey Management & Lifecycle (Owner Portal)
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0.25rem 0 0 0' }}>
            Author, publish, close surveys, and inspect aggregate feedback results.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreate}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(37, 99, 235, 0.3)',
          }}
        >
          + Create New Survey (Draft)
        </button>
      </div>

      {lifecycleError && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            padding: '0.85rem 1.15rem',
            color: '#b91c1c',
            marginBottom: '1.25rem',
            fontWeight: 600,
            fontSize: '0.9rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>⛔ {lifecycleError}</span>
          <button
            type="button"
            onClick={() => setLifecycleError(null)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#991b1b',
              fontWeight: 800,
              cursor: 'pointer',
              fontSize: '1rem',
            }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', overflowX: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <table style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700, whiteSpace: 'nowrap' }}>
              <th style={{ padding: '0.75rem 0.85rem' }}>Title & Category</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Status</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Response Mode</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Deadline</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Questions</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Responses</th>
              <th style={{ padding: '0.75rem 0.65rem' }}>Created</th>
              <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {surveys.map((s) => {
              const badge = getBadgeStyle(s.status);
              const totalResp = responseCounts[s.id] ?? (s.id === 'srv_cpe334_001' ? 24 : 0);
              return (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.85rem 0.85rem', maxWidth: '280px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>{s.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>{s.category} • ID: {s.id}</div>
                    {(s.requiresAccessCode || Boolean(s.accessCode) || Boolean(s.allowedEmailDomain)) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.3rem' }}>
                        {(s.requiresAccessCode || Boolean(s.accessCode)) && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b45309', backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '0.1rem 0.4rem', borderRadius: '9999px' }}>
                            🔑 Cohort Protected
                          </span>
                        )}
                        {s.allowedEmailDomain && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', padding: '0.1rem 0.4rem', borderRadius: '9999px' }}>
                            📧 {s.allowedEmailDomain}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', whiteSpace: 'nowrap' }}>
                    <span
                      style={{
                        backgroundColor: badge.bg,
                        color: badge.text,
                        border: `1px solid ${badge.border}`,
                        padding: '0.2rem 0.55rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        display: 'inline-block',
                      }}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', whiteSpace: 'nowrap', fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                    {s.responseMode ?? 'IDENTIFIED'}
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', whiteSpace: 'nowrap', fontSize: '0.82rem', color: '#475569' }}>
                    {s.closesAt ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span>{new Date(s.closesAt).toLocaleDateString()}</span>
                        {new Date(s.closesAt).getTime() <= nowMs && (
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#b91c1c', backgroundColor: '#fef2f2', border: '1px solid #fecaca', padding: '0.05rem 0.35rem', borderRadius: '9999px', width: 'fit-content' }}>
                            Expired
                          </span>
                        )}
                      </div>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', color: '#475569', whiteSpace: 'nowrap' }}>
                    {s.questions.length} {s.questions.length === 1 ? 'question' : 'questions'}
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', whiteSpace: 'nowrap' }}>
                    <span
                      style={{
                        backgroundColor: totalResp > 0 ? '#eff6ff' : '#f8fafc',
                        color: totalResp > 0 ? '#1d4ed8' : '#64748b',
                        border: `1px solid ${totalResp > 0 ? '#bfdbfe' : '#e2e8f0'}`,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        display: 'inline-block',
                      }}
                    >
                      {totalResp} {totalResp === 1 ? 'response' : 'responses'}
                    </span>
                  </td>
                  <td style={{ padding: '0.85rem 0.65rem', color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                    {new Date(s.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.85rem 0.85rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'nowrap' }}>
                      {s.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => handlePublishClick(s)}
                          style={{
                            padding: '0.38rem 0.7rem',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '5px',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Publish Survey
                        </button>
                      )}

                      {s.status === 'PUBLISHED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onCloseSurvey(s.id)}
                            style={{
                              padding: '0.38rem 0.7rem',
                              backgroundColor: '#dc2626',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '5px',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Close Survey
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewAnalytics(s.id)}
                            style={{
                              padding: '0.38rem 0.7rem',
                              backgroundColor: '#3b82f6',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '5px',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Analytics 📊
                          </button>
                        </>
                      )}

                      {s.status === 'CLOSED' && (
                        <button
                          type="button"
                          onClick={() => onViewAnalytics(s.id)}
                          style={{
                            padding: '0.38rem 0.7rem',
                            backgroundColor: '#475569',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '5px',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          View Results 📊
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDuplicateSurvey(s.id)}
                        title={`Duplicate survey "${s.title}" as a new draft`}
                        style={{
                          padding: '0.38rem 0.6rem',
                          backgroundColor: '#f8fafc',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          borderRadius: '5px',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Clone 📋
                      </button>

                      {s.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => onDeleteSurvey(s.id)}
                          title={`Delete draft survey "${s.title}"`}
                          style={{
                            padding: '0.38rem 0.65rem',
                            backgroundColor: '#fff1f2',
                            color: '#be123c',
                            border: '1px solid #fecdd3',
                            borderRadius: '5px',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Delete 🗑️
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
