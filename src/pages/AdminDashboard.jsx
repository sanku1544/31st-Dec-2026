import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getAnswers, deleteAnswer, deleteAllAnswers } from '../services/jsonbin';
import AmbientBackground from '../components/AmbientBackground';

const FILTERS = [
  { id: 'all', label: 'All Replies' },
  { id: 'q1', label: 'GF Proposal' },
  { id: 'q2', label: 'Only Friends' },
  { id: 'q3', label: 'Own Opinion' },
];

const getDefaultEmoji = (ans) => {
  if (ans.emoji) return ans.emoji;
  if (ans.questionId === 'q1') return ans.choice === 'No' ? '🥺' : '💖';
  if (ans.questionId === 'q2') return ans.choice === 'More Than Friends' ? '😏' : '🤝';
  if (ans.questionId === 'q3') return '💭';
  return '💌';
};

const getBadgeClass = (ans) => {
  if (ans.questionId === 'q1') {
    if (ans.choice === 'Yes') return 'choice-badge choice-yes';
    if (ans.choice === 'No') return 'choice-badge choice-no';
    return 'choice-badge choice-yes';
  }
  if (ans.questionId === 'q2') {
    if (ans.choice === 'More Than Friends') return 'choice-badge choice-more';
    return 'choice-badge choice-friends';
  }
  return 'choice-badge choice-opinion';
};

const getQuoteClass = (ans) => {
  if (ans.questionId === 'q1' && ans.choice === 'No') return 'response-quote quote-no';
  if (ans.questionId === 'q2') {
    return ans.choice === 'More Than Friends'
      ? 'response-quote quote-more'
      : 'response-quote quote-friends';
  }
  if (ans.questionId === 'q3') return 'response-quote quote-opinion';
  return 'response-quote';
};

export default function AdminDashboard({ onLogout }) {
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const navigate = useNavigate();

  const loadAnswers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const data = await getAnswers();
      setAnswers([...data].reverse()); // Newest first without mutating original array
    } catch (err) {
      setError(err?.message || 'Could not load replies right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchInitial = async () => {
      try {
        const data = await getAnswers();
        if (active) {
          setAnswers([...data].reverse());
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Could not load replies right now. Please check your connection and try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchInitial();

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      const saved = await deleteAnswer(id);
      setAnswers([...saved].reverse());
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err?.message || 'Failed to delete that reply. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    setError('');
    try {
      await deleteAllAnswers();
      setAnswers([]);
      setConfirmClearAll(false);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err?.message || 'Failed to clear all replies. Please try again.');
    } finally {
      setClearingAll(false);
    }
  };

  const latestByQ = useMemo(() => {
    const map = {};
    for (const item of answers) {
      if (!map[item.questionId]) {
        map[item.questionId] = item; // answers is already newest-first
      }
    }
    return map;
  }, [answers]);

  const filteredAnswers = useMemo(() => {
    if (activeFilter === 'all') return answers;
    return answers.filter((a) => a.questionId === activeFilter);
  }, [answers, activeFilter]);

  const adminMood = useMemo(() => {
    const q1 = latestByQ.q1;
    if (q1?.choice === 'Yes') return 'yes';
    if (q1?.choice === 'No') return 'no';
    return 'default';
  }, [latestByQ]);

  const counts = useMemo(() => {
    return {
      all: answers.length,
      q1: answers.filter((a) => a.questionId === 'q1').length,
      q2: answers.filter((a) => a.questionId === 'q2').length,
      q3: answers.filter((a) => a.questionId === 'q3').length,
    };
  }, [answers]);

  return (
    <>
      <AmbientBackground mood={adminMood} />

      <div className="page-shell">
        <div className="container-wide">
          {/* Header Card */}
          <motion.header
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card admin-header-card"
          >
            <div>
              <h1 className="admin-title">Admin Dashboard 🕵️‍♂️</h1>
              <p className="admin-subtitle">
                Private view of every honest reply she sent you.
              </p>
            </div>

            <div className="topbar-actions" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {answers.length > 0 && (
                confirmClearAll ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      disabled={clearingAll}
                      className="btn btn-ghost btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={clearingAll}
                      className="btn btn-danger-solid"
                    >
                      {clearingAll ? 'Clearing…' : 'Confirm Clear All'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    disabled={loading || refreshing || clearingAll}
                    className="btn btn-danger-ghost"
                  >
                    Clear All
                  </button>
                )
              )}
              <button
                onClick={() => loadAnswers(true)}
                disabled={loading || refreshing}
                className="btn btn-primary btn-sm"
              >
                <span className={refreshing ? 'anim-spin' : ''} aria-hidden="true">
                  ↻
                </span>
                <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
              </button>
              <button
                onClick={() => {
                  onLogout();
                  navigate('/');
                }}
                className="btn btn-ghost btn-sm"
              >
                Logout
              </button>
            </div>
          </motion.header>

          {/* Summary KPI Grid */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="kpi-grid"
          >
            <div className="glass-card kpi-card">
              <div className="kpi-icon">💌</div>
              <div className="kpi-label">Total Replies</div>
              <div className="kpi-value">{answers.length}</div>
            </div>

            <div className="glass-card kpi-card">
              <div className="kpi-icon">
                {latestByQ.q1 ? getDefaultEmoji(latestByQ.q1) : '💍'}
              </div>
              <div className="kpi-label">GF Proposal</div>
              <div className="kpi-value">
                {latestByQ.q1 ? latestByQ.q1.choice || 'Replied' : 'Waiting…'}
              </div>
            </div>

            <div className="glass-card kpi-card">
              <div className="kpi-icon">
                {latestByQ.q2 ? getDefaultEmoji(latestByQ.q2) : '🤝'}
              </div>
              <div className="kpi-label">Only Friends?</div>
              <div className="kpi-value">
                {latestByQ.q2 ? latestByQ.q2.choice || 'Replied' : 'Waiting…'}
              </div>
            </div>

            <div className="glass-card kpi-card">
              <div className="kpi-icon">
                {latestByQ.q3 ? getDefaultEmoji(latestByQ.q3) : '💭'}
              </div>
              <div className="kpi-label">Own Opinion</div>
              <div className="kpi-value">
                {latestByQ.q3 ? latestByQ.q3.choice || 'Shared' : 'Waiting…'}
              </div>
            </div>
          </motion.section>

          {/* Error Banner */}
          {error && (
            <div
              className="glass-card"
              style={{
                padding: '16px 20px',
                marginBottom: '20px',
                borderColor: 'rgba(239,68,68,0.45)',
                background: 'rgba(254,242,242,0.92)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
              role="alert"
            >
              <span style={{ color: '#b91c1c', fontWeight: 700 }}>{error}</span>
              <button
                onClick={() => loadAnswers(true)}
                className="btn btn-danger-ghost"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <nav className="filter-tabs" aria-label="Filter replies by question">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-tab ${activeFilter === f.id ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.id)}
              >
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </nav>

          {/* Content */}
          {loading ? (
            <div>
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ) : filteredAnswers.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card empty-card"
            >
              <div style={{ fontSize: '3rem', marginBottom: '10px' }}>💭</div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  color: 'var(--plum-700)',
                  marginBottom: '8px',
                }}
              >
                {answers.length === 0
                  ? 'No replies yet!'
                  : 'No replies in this category yet'}
              </h2>
              <p style={{ color: 'var(--plum-500)' }}>
                {answers.length === 0
                  ? 'She might be reading your letter right now — check back in a moment. 💌'
                  : 'Try switching filter tabs to view her other answers.'}
              </p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredAnswers.map((ans, index) => (
                <motion.article
                  key={ans.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ delay: Math.min(index * 0.05, 0.3) }}
                  className="glass-card response-card"
                >
                  <div className="response-head">
                    <div className="response-title-wrap">
                      <div className="response-emoji-circle" aria-hidden="true">
                        {getDefaultEmoji(ans)}
                      </div>
                      <div>
                        <h3 className="response-q-title">{ans.questionTitle}</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                          {ans.choice && (
                            <span className={getBadgeClass(ans)}>
                              {getDefaultEmoji(ans)} {ans.choice}
                            </span>
                          )}
                          {ans.senderName && (
                            <span className="name-badge">
                              👤 {ans.senderName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="response-meta-right">
                      <span className="timestamp-pill">{ans.timestamp}</span>
                    </div>
                  </div>

                  <div className={getQuoteClass(ans)}>
                    “{ans.response}”
                  </div>

                  <div className="response-foot">
                    {confirmDeleteId === ans.id ? (
                      <>
                        <span
                          style={{
                            fontSize: '0.84rem',
                            color: '#b91c1c',
                            fontWeight: 700,
                            marginRight: '4px',
                          }}
                        >
                          Delete this reply?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === ans.id}
                          className="btn btn-ghost btn-sm"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ans.id)}
                          disabled={deletingId === ans.id}
                          className="btn btn-danger-solid"
                        >
                          {deletingId === ans.id ? 'Deleting…' : 'Confirm Delete'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ans.id)}
                        className="btn btn-danger-ghost"
                      >
                        Delete 🗑️
                      </button>
                    )}
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </>
  );
}
