import React, { useState, useEffect } from 'react';
import Badge from '../common/Badge';
import CalibrationMeter from './CalibrationMeter';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCandidates, recordSwipe } from '../../slices/candidatesSlice';
import { X, Heart, Star, Sparkles, MapPin, CheckCircle, RotateCcw, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

import { api } from '../../services/api';

export default function SwipeDeck({ onNavigateToMatches, onNavigateToDuo }) {
  const dispatch = useDispatch();
  const reduxCandidates = useSelector((state) => state.candidates?.items) || [];
  const reduxCalibration = useSelector((state) => state.candidates?.calibration);
  const reduxLoading = useSelector((state) => state.candidates?.loading);

  const [candidates, setCandidates] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [calibration, setCalibration] = useState({ progress: 88, swipesCount: 7 });
  const [swipeAnimation, setSwipeAnimation] = useState(null); // 'left' | 'right' | 'up'
  const [matchedCandidate, setMatchedCandidate] = useState(null);

  useEffect(() => {
    loadDeck();
  }, []);

  const loadDeck = async () => {
    try {
      setLoading(true);
      const res = await dispatch(fetchCandidates()).unwrap();
      if (res?.candidates) {
        setCandidates(res.candidates);
      }
      if (res?.calibration) {
        setCalibration(res.calibration);
      }
    } catch (err) {
      console.error('Failed to load swipe candidates via Redux:', err);
      try {
        const res = await api.getCandidates();
        setCandidates(res.candidates);
        setCalibration(res.calibration);
      } catch (e) {
        console.error('Failed fallback fetch:', e);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (action) => {
    if (currentIndex >= candidates.length || swipeAnimation) return;

    const currentCandidate = candidates[currentIndex];
    setSwipeAnimation(action === 'pass' ? 'left' : action === 'like' ? 'right' : 'up');

    try {
      let res;
      try {
        res = await dispatch(recordSwipe({ candidateId: currentCandidate.id, action })).unwrap();
      } catch (e) {
        res = await api.recordSwipe(currentCandidate.id, action);
      }

      if (res?.calibration) {
        setCalibration(res.calibration);
      }

      if (res?.match) {
        setMatchedCandidate(res.match.candidate);
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#F7E24B', '#1F5F4A', '#7A1F36'],
        });
      }
    } catch (err) {
      console.error('Failed to record swipe:', err);
    }

    setTimeout(() => {
      setSwipeAnimation(null);
      setCurrentIndex((prev) => prev + 1);
    }, 320);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (matchedCandidate) return;
      if (e.key === 'ArrowLeft') handleSwipe('pass');
      if (e.key === 'ArrowRight') handleSwipe('like');
      if (e.key === 'ArrowUp') handleSwipe('super_spark');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, candidates, matchedCandidate, swipeAnimation]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--muted)' }}>
        <Sparkles size={28} color="var(--partner)" style={{ animation: 'spin 2s linear infinite', margin: '0 auto 12px' }} />
        <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)' }}>
          Loading Calibration Deck...
        </h4>
      </div>
    );
  }

  const currentCandidate = candidates[currentIndex];
  const isDeckFinished = !currentCandidate;

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '16px 14px 84px' }}>
      {/* Taste Calibration Progress */}
      <CalibrationMeter progress={calibration.progress} swipesCount={calibration.swipesCount} />

      {/* Match Modal Notification */}
      {matchedCandidate && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(31, 26, 18, 0.75)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--surface)',
              borderRadius: 'var(--r-card)',
              padding: '32px 24px',
              maxWidth: '440px',
              width: '100%',
              textAlign: 'center',
              boxShadow: 'var(--shadow-card)',
              border: '2px solid var(--lemon)',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'var(--lemon-tint)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                color: 'var(--ink)',
              }}
            >
              <Heart size={32} fill="var(--lemon)" color="var(--ink)" />
            </div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.8rem', color: 'var(--ink)', marginBottom: '8px' }}>
              Mutual Spark!
            </h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '20px' }}>
              You and <strong>{matchedCandidate.name}</strong> both value intentional conversation. Your 7-day unhurried conversation window is now open.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setMatchedCandidate(null)}
                className="btn-press"
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--r-pill)',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Continue Calibrating
              </button>
              <button
                onClick={() => {
                  setMatchedCandidate(null);
                  onNavigateToMatches();
                }}
                className="btn-press"
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  backgroundColor: 'var(--lemon)',
                  color: 'var(--ink)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-lemon)',
                }}
              >
                Say Hello
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeckFinished ? (
        <div
          style={{
            backgroundColor: 'var(--surface)',
            borderRadius: 'var(--r-card)',
            padding: '48px 24px',
            textAlign: 'center',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'var(--lemon-tint)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: 'var(--ink)',
            }}
          >
            <Sparkles size={32} />
          </div>
          <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.6rem', color: 'var(--ink)', marginBottom: '8px' }}>
            Calibration Round Complete
          </h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
            You've reviewed today's calibration set! Your implicit taste vectors are fully primed for your next 1-Week Smart Duo Drop.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={onNavigateToDuo}
              style={{
                padding: '14px 24px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: 'var(--shadow-lemon)',
              }}
            >
              <span>Go to Smart Duo (N=2)</span>
              <ArrowRight size={18} />
            </button>
            <button
              onClick={() => setCurrentIndex(0)}
              style={{
                padding: '12px 20px',
                borderRadius: '9999px',
                backgroundColor: 'transparent',
                color: '#63646B',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <RotateCcw size={16} />
              <span>Review Deck Again</span>
            </button>
          </div>
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          {/* Main Intentional Calibration Card */}
          <div
            className="bento-card"
            style={{
              padding: 0,
              backgroundColor: 'var(--surface)',
              borderRadius: 'var(--r-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-card)',
              overflow: 'hidden',
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease',
              transform:
                swipeAnimation === 'left'
                  ? 'translateX(-90px) rotate(-5deg)'
                  : swipeAnimation === 'right'
                  ? 'translateX(90px) rotate(5deg)'
                  : swipeAnimation === 'up'
                  ? 'translateY(-90px) scale(0.97)'
                  : 'none',
              opacity: swipeAnimation ? 0 : 1,
            }}
          >
            {/* Card Image */}
            <div style={{ position: 'relative', height: 'clamp(270px, 40vh, 380px)', width: '100%' }}>
              <img
                src={currentCandidate.photo}
                alt={currentCandidate.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(26, 27, 32, 0.85) 0%, transparent 60%)',
                }}
              />

              {/* Compatibility Score Tag */}
              <div
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  backgroundColor: 'var(--lemon)',
                  padding: '6px 14px',
                  borderRadius: 'var(--r-pill)',
                  fontWeight: 700,
                  fontFamily: 'var(--font-headline)',
                  fontSize: '0.95rem',
                  color: 'var(--ink)',
                  boxShadow: 'var(--shadow-lemon)',
                }}
              >
                {currentCandidate.compatibility?.overall || 90}% Match
              </div>

              {/* Bottom Card Identity Info */}
              <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', color: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.75rem', fontFamily: 'var(--font-headline)', fontWeight: 700, margin: 0 }}>
                    {currentCandidate.name}, {currentCandidate.age}
                  </h3>
                  {currentCandidate.verified && (
                    <CheckCircle size={18} color="var(--partner)" style={{ fill: '#FFFFFF' }} />
                  )}
                </div>
                <p style={{ fontSize: '0.9rem', opacity: 0.9, marginTop: '2px' }}>
                  {currentCandidate.profession}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', opacity: 0.8, marginTop: '4px' }}>
                  <MapPin size={14} />
                  <span>{currentCandidate.location}</span>
                </div>
              </div>
            </div>

            {/* Card Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <Badge variant="clay">{currentCandidate.archetype}</Badge>
                {currentCandidate.tags?.slice(0, 3).map((tag, i) => (
                  <Badge key={i} variant="subtle">{tag}</Badge>
                ))}
              </div>

              <p style={{ fontSize: '0.95rem', color: 'var(--ink)', lineHeight: 1.6, margin: 0 }}>
                "{currentCandidate.bio}"
              </p>
            </div>
          </div>

          {/* Intentional Calibration Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginTop: '24px',
            }}
          >
            {/* Pass with Respect */}
            <button
              onClick={() => handleSwipe('pass')}
              className="btn-press"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--muted)',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-card)',
              }}
              aria-label="Pass on this profile (Left arrow key)"
            >
              <X size={18} />
              <span>Pass</span>
            </button>

            {/* Deep Resonance */}
            <button
              onClick={() => handleSwipe('super_spark')}
              className="btn-press"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--tint)',
                border: '1px solid var(--border)',
                color: 'var(--chip-text)',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
              aria-label="Mark deep resonance (Up arrow key)"
            >
              <Star size={18} fill="var(--lemon)" color="var(--chip-text)" />
              <span>Resonate</span>
            </button>

            {/* Connect & Calibrate */}
            <button
              onClick={() => handleSwipe('like')}
              className="btn-press"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 24px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--lemon)',
                border: 'none',
                color: 'var(--ink)',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-lemon)',
              }}
              aria-label="Connect with this profile and calibrate taste (Right arrow key)"
            >
              <Heart size={18} fill="var(--ink)" color="var(--ink)" />
              <span>Connect</span>
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: '16px', color: 'var(--muted)', fontSize: '0.8rem' }}>
            Keyboard: ← Pass &nbsp;•&nbsp; ↑ Resonate &nbsp;•&nbsp; → Connect
          </div>
        </div>
      )}
    </div>
  );
}
