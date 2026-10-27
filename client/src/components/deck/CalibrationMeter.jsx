import React from 'react';
import { Sliders, Sparkles, CheckCircle2 } from 'lucide-react';

export default function CalibrationMeter({ progress = 88, swipesCount = 7 }) {
  const isUnlocked = progress >= 80;

  return (
    <div
      style={{
        backgroundColor: 'var(--surface)',
        borderRadius: 'var(--r-card)',
        padding: '16px 20px',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
        marginBottom: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={18} color="var(--partner)" />
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink)', fontFamily: 'var(--font-headline)' }}>
            Implicit Taste Calibration
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)', backgroundColor: 'var(--tint)', padding: '2px 8px', borderRadius: 'var(--r-pill)' }}>
            {swipesCount} evaluated
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isUnlocked ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--partner)', fontSize: '0.8rem', fontWeight: 700 }}>
              <CheckCircle2 size={15} />
              1-Week Duo Unlocked
            </span>
          ) : (
            <span style={{ fontSize: '0.8rem', color: 'var(--chip-text)', fontWeight: 600 }}>
              Needs 80% to drop Duo
            </span>
          )}
          <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '1rem', color: 'var(--ink)' }}>
            {Math.round(progress)}%
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div
        style={{
          height: '8px',
          width: '100%',
          backgroundColor: 'var(--tint)',
          borderRadius: 'var(--r-pill)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, progress)}%`,
            backgroundColor: 'var(--lemon)',
            borderRadius: 'var(--r-pill)',
            transition: 'width 0.5s ease',
          }}
        />
        {/* 80% Threshold Marker */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: '80%',
            width: '2px',
            backgroundColor: 'var(--ink)',
            opacity: 0.3,
          }}
          title="80% Calibration Gate"
        />
      </div>

      <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0 }}>
        Every swipe trains your unique implicit taste vector for your weekly Smart Duo without locking you in an echo chamber.
      </p>
    </div>
  );
}
