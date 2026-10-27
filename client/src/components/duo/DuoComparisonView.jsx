import React, { useState, useEffect } from 'react';
import DuoCard from './DuoCard';
import TraitMathModal from './TraitMathModal';
import { api } from '../../services/api';
import { Clock, Sparkles, AlertCircle, ArrowRight, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DuoComparisonView({ onNavigateToMatches }) {
  const [drop, setDrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [mathModalCandidate, setMathModalCandidate] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 47, minutes: 54, seconds: 20 });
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

  // 48-Hour Decay Countdown
  useEffect(() => {
    if (!drop?.expiresAt) return;

    const interval = setInterval(() => {
      const remainingMs = Math.max(0, new Date(drop.expiresAt).getTime() - Date.now());
      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((remainingMs % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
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
        colors: ['#D45D43', '#E2A03F', '#507255'],
      });
    } catch (err) {
      console.error('Failed to select candidate:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#63646B' }}>
        <Sparkles size={32} color="#D45D43" style={{ animation: 'spin 3s linear infinite', margin: '0 auto 16px' }} />
        <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.4rem', color: '#1A1B20' }}>
          Curating Your 48-Hour Duo Drop...
        </h3>
        <p style={{ marginTop: '8px', fontSize: '0.9rem' }}>
          Evaluating 5-dimension compatibility and contrast equilibrium.
        </p>
      </div>
    );
  }

  const candidates = drop?.candidates || [];

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '20px 14px 80px' }}>
      {/* 48-Hour Timer & Scarcity Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          padding: '14px 18px',
          border: '1px solid #E5DFD5',
          boxShadow: '0 4px 20px rgba(26, 27, 32, 0.04)',
          marginBottom: '24px',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(226, 160, 63, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#B87820',
              flexShrink: 0,
            }}
          >
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#63646B', fontWeight: 700, letterSpacing: '0.05em' }}>
              Current 48-Hour Drop Cycle
            </div>
            <div style={{ fontSize: '0.92rem', color: '#1A1B20', fontWeight: 600 }}>
              Intentional Mutual Scarcity: Choose with Care
            </div>
          </div>
        </div>

        {/* Live Decay Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#F7F4EE',
            padding: '6px 14px',
            borderRadius: '9999px',
            border: '1px solid #E5DFD5',
            marginLeft: 'auto',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: '#63646B', fontWeight: 500 }}>
            Remaining:
          </span>
          <span
            style={{
              fontFamily: 'Fraunces, serif',
              fontSize: '1.15rem',
              fontWeight: 700,
              color: '#D45D43',
            }}
          >
            {String(timeLeft.hours).padStart(2, '0')}:
            {String(timeLeft.minutes).padStart(2, '0')}:
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Editorial Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px', padding: '0 8px' }}>
        <h2 style={{ fontSize: 'clamp(1.5rem, 4.5vw, 2.2rem)', fontFamily: 'Fraunces, Georgia, serif', color: '#1A1B20', marginBottom: '8px', lineHeight: 1.25 }}>
          The 2-Choice Sweet Spot <span style={{ color: '#D45D43' }}>($N = 2$)</span>
        </h2>
        <p style={{ maxWidth: '650px', margin: '0 auto', color: '#63646B', fontSize: 'clamp(0.88rem, 2vw, 1rem)', lineHeight: 1.55 }}>
          No endless swiping. No decision fatigue. We introduce you to two vetted, multi-dimensional individuals.
          Compare their creative rhythms and pick the one you’d like to focus on for the next 48 hours.
        </p>
      </div>

      {/* Confirmation Callout Banner if selected */}
      {selectionConfirmed && selectedCandidate && (
        <div
          style={{
            backgroundColor: 'rgba(80, 114, 85, 0.1)',
            border: '1.5px solid #507255',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#507255',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Check size={18} />
            </div>
            <div>
              <strong style={{ color: '#1A1B20', fontSize: '0.95rem' }}>
                Choice Locked In: {selectedCandidate.name}
              </strong>
              <div style={{ fontSize: '0.82rem', color: '#507255' }}>
                Your conversation window is now active. They have been notified!
              </div>
            </div>
          </div>
          <button
            onClick={onNavigateToMatches}
            style={{
              padding: '10px 20px',
              borderRadius: '9999px',
              backgroundColor: '#507255',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(80, 114, 85, 0.25)',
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
