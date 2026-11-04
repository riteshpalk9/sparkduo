import React from 'react';
import Badge from '../common/Badge';
import { Sparkles, MapPin, CheckCircle, BarChart3, Heart, Coffee, Compass } from 'lucide-react';

export default function DuoCard({
  candidate,
  isSelected,
  onSelect,
  onInspectMath,
  disabled = false
}) {
  const overall = candidate.compatibility?.overall || 92;

  return (
    <div
      className="duo-card-container"
      style={{
        flex: '1 1 300px',
        width: '100%',
        maxWidth: '500px',
        minWidth: 0,
        backgroundColor: 'var(--surface)',
        borderRadius: '24px',
        border: isSelected ? '2.5px solid var(--partner)' : '1px solid var(--border)',
        boxShadow: isSelected
          ? '0 16px 36px -6px rgba(31, 95, 74, 0.22)'
          : '0 8px 24px -4px rgba(26, 27, 32, 0.06)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1), border-color 200ms ease, box-shadow 240ms ease',
        position: 'relative',
      }}
    >
      {/* Top Banner Tag */}
      {isSelected && (
        <div
          style={{
            backgroundColor: 'var(--partner)',
            color: '#FFFFFF',
            textAlign: 'center',
            padding: '6px 12px',
            fontSize: '0.78rem',
            fontFamily: 'var(--font-headline)',
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Selected in Weekly Duo (1-Week Cycle)
        </div>
      )}

      {/* Candidate Photo */}
      <div style={{ position: 'relative', height: 'clamp(260px, 35vh, 340px)', width: '100%', overflow: 'hidden' }}>
        <img
          src={candidate.photo}
          alt={candidate.name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        {/* Subtle Dark Gradient Overlay for legibility */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(16, 38, 30, 0.85) 0%, rgba(16, 38, 30, 0.2) 50%, transparent 100%)',
          }}
        />

        {/* Floating Compatibility Pill */}
        <div
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            padding: '6px 12px',
            borderRadius: '9999px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
          }}
        >
          <Sparkles size={16} color="var(--ink)" />
          <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 700, fontSize: '1rem', color: 'var(--ink)' }}>
            {overall}%
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--partner)', fontWeight: 600 }}>
            Sync
          </span>
        </div>

        {/* Identity Info on Image Bottom */}
        <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', color: '#FFFFFF' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-headline)', fontWeight: 700, margin: 0 }}>
              {candidate.name}, {candidate.age}
            </h3>
            {candidate.verified && (
              <CheckCircle size={18} color="var(--partner)" style={{ fill: '#FFFFFF' }} />
            )}
          </div>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, marginTop: '2px' }}>
            {candidate.profession}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', opacity: 0.8, marginTop: '4px' }}>
            <MapPin size={14} />
            <span>{candidate.location}</span>
          </div>
        </div>
      </div>

      {/* Card Content Details */}
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
        {/* Archetype & Interest Tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <Badge variant="lemon" icon="✦">{candidate.archetype}</Badge>
          {candidate.tags?.slice(0, 3).map((tag, i) => (
            <Badge key={i} variant="subtle">{tag}</Badge>
          ))}
        </div>

        {/* Bio */}
        <p style={{ fontSize: '0.92rem', color: 'var(--ink)', lineHeight: 1.55 }}>
          "{candidate.bio}"
        </p>

        {/* Trait Matrix Summary */}
        <div
          style={{
            backgroundColor: 'var(--bg)',
            borderRadius: '14px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--ink-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
            Mutual Trait Grounding
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--ink)' }}>
            <Coffee size={15} color="var(--ink)" />
            <span><strong>Weekend:</strong> {candidate.traits?.weekend === 'slow_morning' ? 'Slow mornings, coffee & projects' : 'Active outdoor energy'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--ink)' }}>
            <Compass size={15} color="var(--partner)" />
            <span><strong>Communication:</strong> {candidate.traits?.conflict === 'direct_discussion' ? 'Direct, same-day vulnerability' : 'Calm space to reflect first'}</span>
          </div>
        </div>

        {/* Curated Date Activity Preview */}
        {candidate.dateActivities && candidate.dateActivities.length > 0 && (
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#63646B', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '6px' }}>
              Curated First Date Activity
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '12px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5DFD5',
              }}
            >
              <span style={{ fontSize: '1.4rem' }}>{candidate.dateActivities[0].icon}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1A1B20', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {candidate.dateActivities[0].title}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#63646B' }}>
                  {candidate.dateActivities[0].tag}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '10px' }}>
          <button
            onClick={() => onInspectMath(candidate)}
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--r-pill)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--tint)',
              color: 'var(--ink)',
              fontSize: '0.82rem',
              fontWeight: 600,
              fontFamily: 'var(--font-body)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <BarChart3 size={15} color="var(--partner)" />
            <span>Trait Math</span>
          </button>

          <button
            onClick={() => onSelect(candidate)}
            disabled={disabled}
            style={{
              flex: 1,
              padding: '12px 18px',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              backgroundColor: isSelected ? 'var(--partner)' : 'var(--lemon)',
              color: isSelected ? '#FFFFFF' : '#10261E',
              fontSize: '0.88rem',
              fontWeight: 600,
              fontFamily: 'var(--font-body)',
              cursor: disabled ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: isSelected
                ? '0 4px 14px rgba(31, 95, 74, 0.25)'
                : '0 4px 14px rgba(247, 226, 75, 0.35)',
              transition: 'all 0.15s ease',
              opacity: disabled ? 0.7 : 1,
            }}
          >
            <Heart size={16} fill={isSelected ? '#FFFFFF' : '#10261E'} />
            <span>{isSelected ? 'Selected in Duo' : 'Choose in Weekly Duo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
