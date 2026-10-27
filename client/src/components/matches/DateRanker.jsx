import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Sparkles, Trophy, Check, ArrowUpDown } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DateRanker({ matchId, candidate, onConsensusReached, onOpenScheduler }) {
  const [activities, setActivities] = useState([]);
  const [rankedIds, setRankedIds] = useState([]);
  const [savedResult, setSavedResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (candidate?.dateActivities) {
      setActivities(candidate.dateActivities);
      setRankedIds(candidate.dateActivities.map(a => a.id));
    }
    loadRankings();
  }, [matchId, candidate]);

  const loadRankings = async () => {
    try {
      const res = await api.getDateActivities(matchId);
      if (res.savedRanking) {
        setSavedResult(res.savedRanking);
      }
    } catch (err) {
      console.error('Failed to load date rankings:', err);
    }
  };

  const moveUp = (index) => {
    if (index === 0) return;
    const newRanked = [...rankedIds];
    const temp = newRanked[index - 1];
    newRanked[index - 1] = newRanked[index];
    newRanked[index] = temp;
    setRankedIds(newRanked);
  };

  const moveDown = (index) => {
    if (index === rankedIds.length - 1) return;
    const newRanked = [...rankedIds];
    const temp = newRanked[index + 1];
    newRanked[index + 1] = newRanked[index];
    newRanked[index] = temp;
    setRankedIds(newRanked);
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const res = await api.submitDateRankings(matchId, rankedIds);
      setSavedResult(res.result);
      if (res.result?.hasConsensus) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#F7E24B', '#1F5F4A', '#7A1F36'],
        });
        if (onConsensusReached) onConsensusReached();
      }
    } catch (err) {
      console.error('Failed to submit rankings:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--surface)',
        borderRadius: 'var(--r-card)',
        padding: '20px',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div>
          <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.15rem', color: 'var(--ink)', margin: 0 }}>
            Curated First Date Ranking
          </h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '2px' }}>
            Rank your preference 1 to 3. If your top picks overlap, a date consensus is unlocked!
          </p>
        </div>
        <div
          style={{
            padding: '6px 12px',
            backgroundColor: 'var(--lemon-tint)',
            color: 'var(--chip-text)',
            borderRadius: 'var(--r-pill)',
            fontSize: '0.75rem',
            fontWeight: 700,
          }}
        >
          Mutual Consensus
        </div>
      </div>

      {/* Consensus Banner if reached (Burgundy Plan-Locked Moment) */}
      {savedResult?.hasConsensus && savedResult.matchedActivity && (
        <div
          style={{
            backgroundColor: 'var(--burg-tint)',
            border: '1.5px solid var(--burg)',
            borderRadius: '14px',
            padding: '14px 16px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'var(--burg)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Trophy size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, color: 'var(--ink)', fontSize: '0.9rem', fontFamily: 'var(--font-headline)' }}>
              Consensus Unlocked: "{savedResult.matchedActivity.title}"
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--burg)' }}>
              Both of you ranked this at the top! Ready to meet in person?
            </div>
          </div>
          {onOpenScheduler && (
            <button
              onClick={() => onOpenScheduler(savedResult.matchedActivity)}
              style={{
                padding: '8px 14px',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: 'var(--shadow-lemon)',
              }}
            >
              Propose Date & Spot 🥂
            </button>
          )}
        </div>
      )}

      {/* Activities List to Rank */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {rankedIds.map((actId, index) => {
          const act = activities.find(a => a.id === actId);
          if (!act) return null;

          return (
            <div
              key={act.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '14px',
                border: index === 0 ? '2px solid var(--lemon)' : '1px solid var(--border)',
                backgroundColor: index === 0 ? 'var(--lemon-tint)' : 'var(--tint)',
              }}
            >
              {/* Rank Position */}
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: index === 0 ? 'var(--lemon)' : 'var(--surface)',
                  color: 'var(--ink)',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: '1px solid var(--border)',
                }}
              >
                #{index + 1}
              </div>

              <span style={{ fontSize: '1.3rem' }}>{act.icon}</span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink)', fontFamily: 'var(--font-headline)' }}>
                  {act.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                  {act.description}
                </div>
              </div>

              {/* Up / Down Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <button
                  onClick={() => moveUp(index)}
                  disabled={index === 0}
                  style={{
                    border: 'none',
                    backgroundColor: 'transparent',
                    cursor: index === 0 ? 'not-allowed' : 'pointer',
                    opacity: index === 0 ? 0.3 : 1,
                    padding: '2px 6px',
                    fontSize: '0.7rem',
                    color: 'var(--ink)',
                  }}
                >
                  ▲
                </button>
                <button
                  onClick={() => moveDown(index)}
                  disabled={index === rankedIds.length - 1}
                  style={{
                    border: 'none',
                    backgroundColor: 'transparent',
                    cursor: index === rankedIds.length - 1 ? 'not-allowed' : 'pointer',
                    opacity: index === rankedIds.length - 1 ? 0.3 : 1,
                    padding: '2px 6px',
                    fontSize: '0.7rem',
                    color: 'var(--ink)',
                  }}
                >
                  ▼
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit / Update Button */}
      <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            padding: '10px 20px',
            borderRadius: 'var(--r-pill)',
            backgroundColor: 'var(--lemon)',
            color: 'var(--ink)',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: 'var(--shadow-lemon)',
          }}
        >
          <Check size={16} />
          <span>{savedResult ? 'Update Preferences' : 'Lock In Date Ranking'}</span>
        </button>
      </div>
    </div>
  );
}
