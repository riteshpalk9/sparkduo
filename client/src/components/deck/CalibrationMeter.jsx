import React from 'react';
import { Sliders, Sparkles, CheckCircle2 } from 'lucide-react';

export default function CalibrationMeter({ progress = 88, swipesCount = 7 }) {
  const isUnlocked = progress >= 80;

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        padding: '16px 20px',
        border: '1px solid #E5DFD5',
        boxShadow: '0 2px 8px rgba(26, 27, 32, 0.04)',
        marginBottom: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={18} color="#D45D43" />
          <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1A1B20' }}>
            Implicit Taste Calibration
          </span>
          <span style={{ fontSize: '0.75rem', color: '#63646B', backgroundColor: '#EFECE5', padding: '2px 8px', borderRadius: '9999px' }}>
            {swipesCount} swipes evaluated
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isUnlocked ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#507255', fontSize: '0.8rem', fontWeight: 600 }}>
              <CheckCircle2 size={15} />
              Smart Duo Unlocked
            </span>
          ) : (
            <span style={{ fontSize: '0.8rem', color: '#B87820', fontWeight: 600 }}>
              Needs 80% to drop Duo
            </span>
          )}
          <span style={{ fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: '1rem', color: '#1A1B20' }}>
            {Math.round(progress)}%
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div
        style={{
          height: '8px',
          width: '100%',
          backgroundColor: '#EFECE5',
          borderRadius: '9999px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, progress)}%`,
            backgroundColor: isUnlocked ? '#507255' : '#D45D43',
            borderRadius: '9999px',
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
            backgroundColor: '#1A1B20',
            opacity: 0.3,
          }}
          title="80% Calibration Gate"
        />
      </div>

      <p style={{ fontSize: '0.78rem', color: '#63646B', margin: 0 }}>
        Every swipe trains your unique implicit taste vector without locking you in an echo chamber.
      </p>
    </div>
  );
}
