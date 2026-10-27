import React, { useState, useEffect } from 'react';
import Badge from '../common/Badge';
import CalibrationMeter from './CalibrationMeter';
import { api } from '../../services/api';
import { X, Heart, Star, Sparkles, MapPin, CheckCircle, RotateCcw, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function SwipeDeck({ onNavigateToMatches, onNavigateToDuo }) {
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
      const res = await api.getCandidates();
      setCandidates(res.candidates);
      setCalibration(res.calibration);
    } catch (err) {
      console.error('Failed to load swipe candidates:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (action) => {
    if (currentIndex >= candidates.length || swipeAnimation) return;

    const currentCandidate = candidates[currentIndex];
    setSwipeAnimation(action === 'pass' ? 'left' : action === 'like' ? 'right' : 'up');

    try {
      const res = await api.recordSwipe(currentCandidate.id, action);
      if (res.calibration) {
        setCalibration(res.calibration);
      }

      if (res.match) {
        setMatchedCandidate(res.match.candidate);
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#D45D43', '#E2A03F', '#507255'],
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
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#63646B' }}>
        <Sparkles size={28} color="#D45D43" style={{ animation: 'spin 2s linear infinite', margin: '0 auto 12px' }} />
        <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.25rem', color: '#1A1B20' }}>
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
            backgroundColor: 'rgba(26, 27, 32, 0.75)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              padding: '32px 24px',
              maxWidth: '440px',
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
              border: '2px solid #D45D43',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'rgba(212, 93, 67, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                color: '#D45D43',
              }}
            >
              <Heart size={32} fill="#D45D43" />
            </div>
            <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.8rem', color: '#1A1B20', marginBottom: '8px' }}>
              Mutual Spark!
            </h3>
            <p style={{ color: '#63646B', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '20px' }}>
              You and <strong>{matchedCandidate.name}</strong> both appreciate intentional connections. Your 48-hour conversation window has unlocked!
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setMatchedCandidate(null)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '9999px',
                  border: '1px solid #E5DFD5',
                  backgroundColor: '#F7F4EE',
                  color: '#1A1B20',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Keep Swiping
              </button>
              <button
                onClick={() => {
                  setMatchedCandidate(null);
                  onNavigateToMatches();
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: '#D45D43',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(212, 93, 67, 0.3)',
                }}
              >
                Start Chatting
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeckFinished ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '24px',
            padding: '48px 24px',
            textAlign: 'center',
            border: '1px solid #E5DFD5',
            boxShadow: '0 8px 24px rgba(26, 27, 32, 0.05)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(80, 114, 85, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#507255',
            }}
          >
            <Sparkles size={32} />
          </div>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.6rem', color: '#1A1B20', marginBottom: '8px' }}>
            Calibration Round Complete
          </h3>
          <p style={{ color: '#63646B', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
            You've reviewed today's calibration set! Your implicit taste vectors are fully primed for your next 48-Hour Smart Duo Drop.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={onNavigateToDuo}
              style={{
                padding: '14px 24px',
                borderRadius: '9999px',
                backgroundColor: '#D45D43',
                color: '#FFFFFF',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.95rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(212, 93, 67, 0.3)',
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
          {/* Main Swipeable Card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '1px solid #E5DFD5',
              boxShadow: '0 12px 32px -4px rgba(26, 27, 32, 0.08)',
              overflow: 'hidden',
              transition: 'transform 0.3s ease, opacity 0.3s ease',
              transform:
                swipeAnimation === 'left'
                  ? 'translateX(-120px) rotate(-8deg)'
                  : swipeAnimation === 'right'
                  ? 'translateX(120px) rotate(8deg)'
                  : swipeAnimation === 'up'
                  ? 'translateY(-120px) scale(0.95)'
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
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(8px)',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontWeight: 700,
                  fontFamily: 'Fraunces, serif',
                  fontSize: '1rem',
                  color: '#D45D43',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                }}
              >
                {currentCandidate.compatibility?.overall || 90}% Match
              </div>

              {/* Bottom Card Identity Info */}
              <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', color: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.75rem', fontFamily: 'Fraunces, serif', fontWeight: 700, margin: 0 }}>
                    {currentCandidate.name}, {currentCandidate.age}
                  </h3>
                  {currentCandidate.verified && (
                    <CheckCircle size={18} color="#507255" style={{ fill: '#FFFFFF' }} />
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
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <Badge variant="clay">{currentCandidate.archetype}</Badge>
                {currentCandidate.tags?.slice(0, 3).map((tag, i) => (
                  <Badge key={i} variant="subtle">{tag}</Badge>
                ))}
              </div>

              <p style={{ fontSize: '0.92rem', color: '#1A1B20', lineHeight: 1.55 }}>
                "{currentCandidate.bio}"
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '20px',
              marginTop: '24px',
            }}
          >
            {/* Pass */}
            <button
              onClick={() => handleSwipe('pass')}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5DFD5',
                color: '#63646B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(26, 27, 32, 0.08)',
                transition: 'transform 0.15s ease',
              }}
              title="Pass (Left Arrow)"
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              <X size={26} />
            </button>

            {/* Super Spark */}
            <button
              onClick={() => handleSwipe('super_spark')}
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2A03F',
                color: '#E2A03F',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(226, 160, 63, 0.2)',
                transition: 'transform 0.15s ease',
              }}
              title="Super Spark (Up Arrow)"
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              <Star size={24} fill="#E2A03F" />
            </button>

            {/* Like */}
            <button
              onClick={() => handleSwipe('like')}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#D45D43',
                border: 'none',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(212, 93, 67, 0.35)',
                transition: 'transform 0.15s ease',
              }}
              title="Like & Calibrate (Right Arrow)"
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              <Heart size={28} fill="#FFFFFF" />
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: '16px', color: '#63646B', fontSize: '0.78rem' }}>
            Keyboard controls: ← Pass &nbsp;•&nbsp; ↑ Super Spark &nbsp;•&nbsp; → Like
          </div>
        </div>
      )}
    </div>
  );
}
