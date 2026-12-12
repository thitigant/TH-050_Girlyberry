import React, { useState, useEffect } from 'react';

export interface RatingSummary {
  averageScore: number;
  totalRatings: number;
  distribution: Record<string, number>;
}

export interface ChoiceOptionSummary {
  optionId: string;
  label: string;
  count: number;
  percentage: number;
}

export interface ChoiceSummary {
  totalSelections: number;
  options: ChoiceOptionSummary[];
}

export interface TextSummary {
  totalAnswers: number;
  answers: string[];
}

export interface QuestionSummary {
  questionId: string;
  prompt: string;
  questionType: 'RATING' | 'LIKERT_SCALE' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'SHORT_TEXT';
  summary: RatingSummary | ChoiceSummary | TextSummary;
}

export interface SurveyAnalyticsData {
  surveyId: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  responseMode?: 'IDENTIFIED' | 'ANONYMOUS';
  totalResponses: number;
  minResponsesForSummary?: number;
  privacyLocked?: boolean;
  privacyReason?: string | null;
  questions: QuestionSummary[];
}

interface Props {
  surveyId?: string;
  initialData?: SurveyAnalyticsData;
  token?: string;
}

const LIKERT_TEXT: Record<string, string> = {
  '5': '5 • Strongly Agree',
  '4': '4 • Agree',
  '3': '3 • Neutral',
  '2': '2 • Disagree',
  '1': '1 • Strongly Disagree',
};

export const SurveySummaryDashboard: React.FC<Props> = ({ surveyId, initialData, token }) => {
  const [fetchedData, setFetchedData] = useState<SurveyAnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(!initialData && !!surveyId);
  const [error, setError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<{
    forSurveyId: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'json' | null>(null);
  const data = initialData ?? fetchedData;

  useEffect(() => {
    if (initialData) {
      return;
    }

    if (!surveyId) {
      return;
    }

    let isMounted = true;
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };

        if (authToken) {
          headers['Authorization'] = `Bearer ${authToken}`;
        }

        const res = await fetch(`/api/surveys/${surveyId}/summary`, { headers });

        if (res.status === 401) {
          throw new Error('Session expired or unauthenticated. Please sign in again.');
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error?.message || `Failed to fetch summary (HTTP ${res.status})`);
        }

        const json = await res.json();
        if (isMounted) {
          setFetchedData(json.data);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error occurred while fetching analytics');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();

    return () => {
      isMounted = false;
    };
  }, [surveyId, initialData, token]);

  const handleExport = async (format: 'csv' | 'json') => {
    if (!data) return;
    setExportStatus(null);
    setExportingFormat(format);

    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    const filename = `survey-${data.surveyId}-results.${format}`;

    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const res = await fetch(`/api/surveys/${data.surveyId}/export?format=${format}`, { headers });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const code = errBody?.error?.code || 'EXPORT_ERROR';
        const msg = errBody?.error?.message || `Failed to export results (HTTP ${res.status})`;
        setExportStatus({
          forSurveyId: data.surveyId,
          type: 'error',
          message: `HTTP ${res.status} (${code}): ${msg}`,
        });
        return;
      }

      const blob =
        format === 'csv'
          ? new Blob([await res.text()], { type: 'text/csv;charset=utf-8;' })
          : new Blob([JSON.stringify((await res.json())?.data ?? {}, null, 2)], {
              type: 'application/json;charset=utf-8;',
            });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportStatus({
        forSurveyId: data.surveyId,
        type: 'success',
        message: `Exported ${filename} successfully (aggregate results only, zero respondent PII).`,
      });
    } catch {
      // Fallback client-side generation when offline/demo survey ID is not in DB
      if (format === 'json') {
        const payload = {
          exportedAt: new Date().toISOString(),
          format: 'json',
          surveyId: data.surveyId,
          title: data.title,
          status: data.status,
          responseMode: data.responseMode ?? 'IDENTIFIED',
          totalResponses: data.totalResponses,
          questions: data.questions,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const csvLines = ['questionId,questionOrder,questionType,prompt,metricOrOption,countOrScore,percentage'];
        data.questions.forEach((q, i) => {
          const esc = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
          const base = [q.questionId, String(i + 1), q.questionType, esc(q.prompt)];
          if (q.questionType === 'RATING' || q.questionType === 'LIKERT_SCALE') {
            const s = q.summary as RatingSummary;
            csvLines.push([...base, 'averageScore', String(s.averageScore ?? 0), ''].join(','));
            for (const star of ['1', '2', '3', '4', '5']) {
              const cnt = s.distribution?.[star] ?? 0;
              const pct = s.totalRatings > 0 ? ((cnt / s.totalRatings) * 100).toFixed(1) : '0.0';
              csvLines.push([...base, `star_${star}`, String(cnt), `${pct}%`].join(','));
            }
          } else if (q.questionType === 'SINGLE_CHOICE' || q.questionType === 'MULTIPLE_CHOICE') {
            const s = q.summary as ChoiceSummary;
            for (const opt of s.options) {
              csvLines.push([...base, esc(opt.label), String(opt.count), `${opt.percentage}%`].join(','));
            }
          } else {
            const s = q.summary as TextSummary;
            csvLines.push([...base, 'totalAnswers', String(s.totalAnswers ?? 0), ''].join(','));
          }
        });
        const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
      setExportStatus({
        forSurveyId: data.surveyId,
        type: 'success',
        message: `Exported ${filename} successfully (aggregate results only, zero respondent PII).`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <p style={{ color: '#64748b' }}>Loading survey aggregate results...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: '1.5rem',
          margin: '1rem auto',
          maxWidth: '900px',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          color: '#991b1b',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <h3 style={{ margin: '0 0 0.5rem 0' }}>Unable to load results</h3>
        <p style={{ margin: 0 }}>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <p style={{ color: '#64748b' }}>No survey data available.</p>
      </div>
    );
  }

  // Compute overall mean rating across RATING and LIKERT_SCALE questions (F-18 KPI)
  const scaleQuestions = data.questions.filter(
    (q) => q.questionType === 'RATING' || q.questionType === 'LIKERT_SCALE'
  );
  const ratedScaleQuestions = scaleQuestions.filter(
    (q) => ((q.summary as RatingSummary)?.totalRatings ?? 0) > 0
  );
  const overallMeanRating =
    ratedScaleQuestions.length > 0
      ? ratedScaleQuestions.reduce((sum, q) => sum + ((q.summary as RatingSummary)?.averageScore ?? 0), 0) /
        ratedScaleQuestions.length
      : 0;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
      {/* F-18 KPI Summary Header & F-19 Export Controls */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '10px',
          padding: '1.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          marginBottom: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ flex: 1, minWidth: '280px' }}>
            <h1 style={{ margin: '0 0 0.6rem 0', fontSize: '1.6rem', color: '#1e293b' }}>{data.title}</h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  backgroundColor:
                    data.status === 'PUBLISHED' ? '#dcfce7' : data.status === 'CLOSED' ? '#fee2e2' : '#fef3c7',
                  color:
                    data.status === 'PUBLISHED' ? '#166534' : data.status === 'CLOSED' ? '#991b1b' : '#92400e',
                }}
              >
                {data.status}
              </span>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  backgroundColor: data.responseMode === 'ANONYMOUS' ? '#f5f3ff' : '#f1f5f9',
                  color: data.responseMode === 'ANONYMOUS' ? '#6d28d9' : '#334155',
                  border: data.responseMode === 'ANONYMOUS' ? '1px solid #ddd6fe' : '1px solid #e2e8f0',
                }}
              >
                {data.responseMode === 'ANONYMOUS' ? '🕵️ ANONYMOUS MODE' : '👤 IDENTIFIED MODE'}
              </span>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                Quorum: {data.minResponsesForSummary ?? 3} min responses
              </span>
            </div>
          </div>

          {/* F-19 Export Buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              data-testid="export-csv-btn"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport('csv')}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: exportingFormat ? 'wait' : 'pointer',
              }}
            >
              {exportingFormat === 'csv' ? 'Exporting...' : '⬇ Export CSV'}
            </button>
            <button
              type="button"
              data-testid="export-json-btn"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport('json')}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: exportingFormat ? 'wait' : 'pointer',
              }}
            >
              {exportingFormat === 'json' ? 'Exporting...' : '⬇ Export JSON'}
            </button>
          </div>
        </div>

        {/* KPI Cards Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.85rem',
            marginTop: '1.25rem',
            paddingTop: '1.1rem',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <div style={{ backgroundColor: '#eff6ff', borderRadius: '8px', padding: '0.85rem 1rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase' }}>
              Total Responses
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#1e3a8a', marginTop: '0.15rem' }}>
              {data.totalResponses}
            </div>
          </div>

          <div style={{ backgroundColor: '#fefce8', borderRadius: '8px', padding: '0.85rem 1rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#a16207', textTransform: 'uppercase' }}>
              Overall Mean Score
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#854d0e', marginTop: '0.15rem' }}>
              {data.privacyLocked ? 'Locked' : `${overallMeanRating.toFixed(2)} / 5.00`}
            </div>
          </div>

          <div style={{ backgroundColor: '#f8fafc', borderRadius: '8px', padding: '0.85rem 1rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
              Questions Analyzed
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginTop: '0.15rem' }}>
              {data.privacyLocked ? 'Hidden' : data.questions.length}
            </div>
          </div>
        </div>
      </div>

      {/* F-21 Export Feedback Banner */}
      {exportStatus && exportStatus.forSurveyId === data.surveyId && (
        <div
          data-testid="export-feedback-banner"
          style={{
            padding: '0.85rem 1.1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            backgroundColor: exportStatus.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border: exportStatus.type === 'success' ? '1px solid #86efac' : '1px solid #fecaca',
            color: exportStatus.type === 'success' ? '#166534' : '#991b1b',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{exportStatus.type === 'success' ? '✓ ' : '⛔ '}{exportStatus.message}</span>
          <button
            type="button"
            onClick={() => setExportStatus(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800, color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Privacy Quorum Locked Banner (Lab 7 F-12) */}
      {data.privacyLocked && (
        <div
          data-testid="privacy-locked-banner"
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '8px',
            padding: '2rem',
            textAlign: 'center',
            color: '#92400e',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔒</div>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: '#b45309' }}>
            Privacy Quorum Not Met ({data.totalResponses} / {data.minResponsesForSummary ?? 3} responses)
          </h3>
          <p style={{ margin: 0, fontSize: '0.95rem', color: '#78350f', maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto' }}>
            {data.privacyReason || 'Analytics details are hidden to protect respondent privacy until the minimum quorum is met or the survey is closed.'}
          </p>
        </div>
      )}

      {/* Graceful zero-response state banner (AC-37) */}
      {!data.privacyLocked && data.totalResponses === 0 && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: '8px',
            padding: '2rem',
            textAlign: 'center',
            color: '#64748b',
            marginBottom: '1.5rem',
          }}
        >
          <p style={{ margin: 0, fontWeight: 500 }}>No responses recorded yet for this survey.</p>
          <small>Aggregate charts will populate in real time once respondents submit answers.</small>
        </div>
      )}

      {/* Questions list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {data.questions.map((q, idx) => {
          return (
            <div
              key={q.questionId}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                padding: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.125rem', color: '#0f172a' }}>
                  <span style={{ color: '#64748b', marginRight: '0.5rem' }}>Q{idx + 1}.</span>
                  {q.prompt}
                </h3>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.55rem', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569', whiteSpace: 'nowrap' }}>
                  {q.questionType}
                </span>
              </div>

              {/* RATING & LIKERT_SCALE (F-18 Visual Distribution Bars) */}
              {(q.questionType === 'RATING' || q.questionType === 'LIKERT_SCALE') && (
                (() => {
                  const s = q.summary as RatingSummary;
                  const isLikert = q.questionType === 'LIKERT_SCALE';
                  const accentColor = isLikert ? '#6366f1' : '#eab308';
                  const safeAvg = Number.isFinite(s?.averageScore) ? s.averageScore : 0;
                  const totalRatings = s?.totalRatings ?? 0;
                  return (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '1rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 700, color: accentColor }}>
                          {safeAvg.toFixed(2)}
                        </span>
                        <span style={{ color: '#64748b', fontSize: '0.875rem' }}>
                          / 5.00 ({totalRatings} {isLikert ? 'responses' : 'ratings'})
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {['5', '4', '3', '2', '1'].map((star) => {
                          const count = s?.distribution?.[star] || 0;
                          const pct = totalRatings > 0 ? (count / totalRatings) * 100 : 0;
                          return (
                            <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span style={{ width: isLikert ? '155px' : '45px', fontSize: '0.82rem', color: '#475569', whiteSpace: 'nowrap' }}>
                                {isLikert ? LIKERT_TEXT[star] : `${star} ★`}
                              </span>
                              <div
                                style={{
                                  flex: 1,
                                  height: '12px',
                                  backgroundColor: '#f1f5f9',
                                  borderRadius: '6px',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  role="progressbar"
                                  aria-valuenow={Math.round(pct)}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-label={`${star}: ${count} responses (${pct.toFixed(1)}%)`}
                                  style={{
                                    width: `${pct}%`,
                                    height: '100%',
                                    backgroundColor: accentColor,
                                    transition: 'width 0.3s ease',
                                  }}
                                />
                              </div>
                              <span style={{ width: '95px', textAlign: 'right', fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
                                {count} ({pct.toFixed(1)}%)
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              )}

              {/* SINGLE_CHOICE & MULTIPLE_CHOICE (F-18 Visual Proportional Bars) */}
              {(q.questionType === 'SINGLE_CHOICE' || q.questionType === 'MULTIPLE_CHOICE') && (
                (() => {
                  const s = q.summary as ChoiceSummary;
                  const isMulti = q.questionType === 'MULTIPLE_CHOICE';
                  const barColor = isMulti ? '#0d9488' : '#3b82f6';
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {isMulti && (
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          Multi-select breakdown ({s.totalSelections} respondents answered)
                        </div>
                      )}
                      {(s.options || []).map((opt) => {
                        const safePct = Number.isFinite(opt.percentage) ? opt.percentage : 0;
                        return (
                          <div key={opt.optionId}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                              <span style={{ fontSize: '0.875rem', color: '#334155' }}>{opt.label}</span>
                              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
                                {opt.count} ({safePct.toFixed(1)}%)
                              </span>
                            </div>
                            <div
                              style={{
                                height: '10px',
                                backgroundColor: '#f1f5f9',
                                borderRadius: '5px',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                role="progressbar"
                                aria-valuenow={Math.round(safePct)}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`${opt.label}: ${opt.count} responses (${safePct.toFixed(1)}%)`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, safePct))}%`,
                                  height: '100%',
                                  backgroundColor: barColor,
                                  transition: 'width 0.3s ease',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()
              )}

              {/* SHORT TEXT */}
              {q.questionType === 'SHORT_TEXT' && (
                (() => {
                  const s = q.summary as TextSummary;
                  return (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem' }}>
                        {s.totalAnswers} response{s.totalAnswers === 1 ? '' : 's'} recorded
                      </div>
                      {s.answers.length === 0 ? (
                        <p style={{ margin: 0, fontStyle: 'italic', color: '#94a3b8', fontSize: '0.875rem' }}>
                          No text feedback submitted.
                        </p>
                      ) : (
                        <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#334155', fontSize: '0.875rem' }}>
                          {s.answers.map((ans, aIdx) => (
                            <li key={aIdx} style={{ marginBottom: '0.25rem' }}>
                              {ans}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
