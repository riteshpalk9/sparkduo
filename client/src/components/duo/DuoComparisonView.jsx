import React, { useState, useEffect } from 'react';
import DuoCard from './DuoCard';
import TraitMathModal from './TraitMathModal';
import { api } from '../../services/api';
import { Clock, Sparkles, ArrowRight, Check, Calendar } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DuoComparisonView({ onNavigateToMatches }) {
  const [drop, setDrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [mathModalCandidate, setMathModalCandidate] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ days: 6, hours: 23, minutes: 54, seconds: 20 });
  const [submitting, setSubmitting] = useState(false);
  const [selectionConfirmed, setSelectionConfirmed] = useState(false);

  useEffect(() => {
    loadDuoDrop();
  }, []);

  const loadDuoDrop = async () => {
    try {
      setLoading(true);
      const res = await api.getDuoDrop();
      setDrop(res.drop);
      if (res.drop?.selectedCandidateId) {
        setSelectedCandidate(res.drop.candidates.find(c => c.id === res.drop.selectedCandidateId));
        setSelectionConfirmed(true);
      }
    } catch (err) {
      console.error('Failed to load duo drop:', err);
    } finally {
      setLoading(false);
    }
  };

  // 1-Week (7-Day) Decay Countdown
  useEffect(() => {
    if (!drop?.expiresAt) return;

    const interval = setInterval(() => {
      const remainingMs = Math.max(0, new Date(drop.expiresAt).getTime() - Date.now());
      const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((remainingMs % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, [drop]);

  const handleSelect = async (candidate) => {
    try {
      setSubmitting(true);
      const res = await api.selectDuoCandidate(candidate.id);
      setSelectedCandidate(candidate);
      setSelectionConfirmed(true);

      // Trigger celebratory burst
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#F7E24B', '#1F5F4A', '#7A1F36'],
      });
    } catch (err) {
      console.error('Failed to select candidate:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--muted)' }}>
        <Sparkles size={32} color="var(--partner)" style={{ animation: 'spin 3s linear infinite', margin: '0 auto 16px' }} />
        <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.4rem', color: 'var(--ink)' }}>
          Curating Your 1-Week Duo Drop...
        </h3>
        <p style={{ marginTop: '8px', fontSize: '0.9rem' }}>
          Evaluating 5-dimension compatibility and weekly contrast equilibrium.
        </p>
      </div>
    );
  }

  const candidates = drop?.candidates || [];

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px 80px' }}>
      {/* 1-Week Timer & Calm Cadence Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          padding: '16px 20px',
          border: '1px solid var(--border)',
          boxShadow: '0 4px 20px rgba(31, 26, 18, 0.04)',
          marginBottom: '28px',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: 'var(--lemon-tint)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--chip-text)',
              flexShrink: 0,
            }}
          >
            <Calendar size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700, letterSpacing: '0.06em' }}>
              Current 1-Week Drop Cycle
            </div>
            <div style={{ fontSize: '0.95rem', color: 'var(--ink)', fontWeight: 700 }}>
              No everyday distraction of checking your phone
            </div>
          </div>
        </div>

        {/* Live Decay Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--tint)',
            padding: '6px 16px',
            borderRadius: 'var(--r-pill)',
            border: '1px solid var(--border)',
            marginLeft: 'auto',
          }}
        >
          <Clock size={15} color="var(--muted)" />
          <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 500 }}>
            Remaining:
          </span>
          <span
            style={{
              fontFamily: 'var(--font-headline)',
              fontSize: '1.15rem',
              fontWeight: 800,
              color: 'var(--partner)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
            {String(timeLeft.hours).padStart(2, '0')}:
            {String(timeLeft.minutes).padStart(2, '0')}:
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Editorial Header */}
      <div style={{ textAlign: 'center', marginBottom: '32px', padding: '0 8px' }}>
        <h2 style={{ fontSize: 'clamp(1.75rem, 4.5vw, 2.4rem)', fontFamily: 'var(--font-headline)', fontWeight: 800, color: 'var(--ink)', marginBottom: '10px', lineHeight: 1.2 }}>
          The Weekly 2-Choice Sweet Spot ($N = 2$)
        </h2>
        <p style={{ maxWidth: '680px', margin: '0 auto', color: 'var(--muted)', fontSize: 'clamp(0.92rem, 2vw, 1.05rem)', lineHeight: 1.6 }}>
          No endless swiping. No compulsive daily app checks. We introduce you to two deeply vetted candidates every 7 days.
          Compare their rhythms and choose with care for your unhurried weekly conversation.
        </p>
      </div>

      {/* Confirmation Callout Banner if selected (Burgundy plan moment styling) */}
      {selectionConfirmed && selectedCandidate && (
        <div
          style={{
            backgroundColor: 'var(--burg-tint)',
            border: '1px solid rgba(122, 31, 54, 0.25)',
            borderRadius: 'var(--r-card)',
            padding: '18px 24px',
            marginBottom: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            animation: 'pop 400ms var(--spring) both',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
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
                fontWeight: 700,
              }}
            >
              <Check size={20} />
            </div>
            <div>
              <strong style={{ color: 'var(--burg-text)', fontSize: '1rem', fontFamily: 'var(--font-headline)' }}>
                Choice Locked In: {selectedCandidate.name}
              </strong>
              <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '2px' }}>
                Your 1-week conversation window is now active. They have been notified!
              </div>
            </div>
          </div>
          <button
            onClick={onNavigateToMatches}
            style={{
              padding: '11px 24px',
              borderRadius: 'var(--r-pill)',
              backgroundColor: 'var(--burg)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(122, 31, 54, 0.25)',
            }}
          >
            <span>Open Chat & Rank Date</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* The 2 Candidate Cards Side-by-Side */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '24px',
          justifyContent: 'center',
          alignItems: 'stretch',
        }}
      >
        {candidates.map((cand) => (
          <DuoCard
            key={cand.id}
            candidate={cand}
            isSelected={selectedCandidate?.id === cand.id}
            onSelect={handleSelect}
            onInspectMath={(c) => setMathModalCandidate(c)}
            disabled={submitting || (selectionConfirmed && selectedCandidate?.id !== cand.id)}
          />
        ))}
      </div>

      {/* Trait Math Modal */}
      {mathModalCandidate && (
        <TraitMathModal
          isOpen={Boolean(mathModalCandidate)}
          onClose={() => setMathModalCandidate(null)}
          candidateId={mathModalCandidate.id}
          candidateName={mathModalCandidate.name}
        />
      )}
    </div>
  );
}
