import React from 'react';
import { Calendar, MapPin, Clock, ExternalLink, Download, CheckCircle2, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DateInviteBubble({
  invite,
  onAccept,
  onReschedule,
  candidateName = 'Your Match'
}) {
  if (!invite || !invite.activityTitle) return null;

  const isConfirmed = invite.status === 'confirmed';

  const triggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#F7E24B', '#1F5F4A', '#7A1F36'],
    });
  };

  // Google Calendar Link Generator
  const getGoogleCalendarUrl = () => {
    const title = encodeURIComponent(`SparkDuo Date: ${invite.activityTitle} w/ ${candidateName}`);
    const details = encodeURIComponent(
      `First date coordinated on SparkDuo!\nActivity: ${invite.activityTitle}\nVenue: ${invite.venueName}\nAddress: ${invite.venueAddress}\nNote: ${invite.note || 'No notes'}`
    );
    const location = encodeURIComponent(`${invite.venueName}, ${invite.venueAddress}`);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
  };

  // Download .ics file
  const handleDownloadICS = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SparkDuo//First Date Planner//EN',
      'BEGIN:VEVENT',
      `SUMMARY:SparkDuo Date: ${invite.activityTitle} w/ ${candidateName}`,
      `DESCRIPTION:Curated first date from SparkDuo. Venue: ${invite.venueName} - ${invite.venueAddress}`,
      `LOCATION:${invite.venueName}, ${invite.venueAddress}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `sparkduo-date-${candidateName.toLowerCase().replace(/\s+/g, '-')}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerConfetti();
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 'min(100%, 420px)',
        backgroundColor: 'var(--surface)',
        borderRadius: 'var(--r-card)',
        border: isConfirmed ? '2px solid var(--burg)' : '1px solid var(--border)',
        boxShadow: isConfirmed
          ? '0 10px 30px rgba(122, 31, 54, 0.15)'
          : 'var(--shadow-card)',
        overflow: 'hidden',
        margin: '6px 0',
      }}
    >
      {/* Top Status Header (Burgundy Plan-Locked Moment) */}
      <div
        style={{
          padding: '10px 16px',
          backgroundColor: isConfirmed ? 'var(--burg)' : 'var(--lemon)',
          color: isConfirmed ? '#FFFFFF' : 'var(--ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.82rem',
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isConfirmed ? <CheckCircle2 size={16} /> : <Calendar size={16} />}
          <span>{isConfirmed ? 'It’s a Plan: Date Locked In 🥂' : 'First Date Proposal'}</span>
        </div>
        <span style={{ fontSize: '0.72rem', opacity: 0.9 }}>
          {isConfirmed ? 'Mutual RSVP' : 'Pending Response'}
        </span>
      </div>

      {/* Card Content */}
      <div style={{ padding: '16px' }}>
        <h4
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '1.15rem',
            color: 'var(--ink)',
            margin: '0 0 10px 0',
            lineHeight: 1.3,
            fontWeight: 700,
          }}
        >
          {invite.activityTitle}
        </h4>

        {/* Details Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
          {/* Time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: 'var(--ink)' }}>
            <Clock size={15} color="var(--partner)" />
            <strong>{invite.dateTime}</strong>
          </div>

          {/* Venue & Location */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', color: 'var(--muted)' }}>
            <MapPin size={15} color="var(--partner)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{invite.venueName}</div>
              <div>{invite.venueAddress}</div>
            </div>
          </div>
        </div>

        {/* Note if present */}
        {invite.note && (
          <div
            style={{
              padding: '8px 12px',
              backgroundColor: 'var(--tint)',
              borderRadius: '10px',
              fontSize: '0.78rem',
              color: 'var(--ink)',
              fontStyle: 'italic',
              marginBottom: '14px',
              borderLeft: '3px solid var(--lemon)',
            }}
          >
            "{invite.note}"
          </div>
        )}

        {/* Action Controls */}
        {isConfirmed ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {/* Google Calendar Link */}
              <a
                href={getGoogleCalendarUrl()}
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '9px 12px',
                  backgroundColor: 'var(--lemon)',
                  color: 'var(--ink)',
                  borderRadius: 'var(--r-pill)',
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  boxShadow: 'var(--shadow-lemon)',
                }}
              >
                <ExternalLink size={14} />
                <span>Google Calendar</span>
              </a>

              {/* Download .ics */}
              <button
                onClick={handleDownloadICS}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '9px 12px',
                  backgroundColor: 'var(--tint)',
                  border: '1px solid var(--border)',
                  color: 'var(--ink)',
                  borderRadius: 'var(--r-pill)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Download size={14} />
                <span>iCal / Apple (.ics)</span>
              </button>
            </div>

            {/* Directions Link */}
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(`${invite.venueName} ${invite.venueAddress}`)}`}
              target="_blank"
              rel="noreferrer"
              style={{
                textAlign: 'center',
                fontSize: '0.75rem',
                color: 'var(--muted)',
                textDecoration: 'underline',
                padding: '4px',
              }}
            >
              Open directions in Google Maps
            </a>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '8px' }}>
            {onAccept && (
              <button
                onClick={onAccept}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  backgroundColor: 'var(--lemon)',
                  color: 'var(--ink)',
                  border: 'none',
                  borderRadius: 'var(--r-pill)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-lemon)',
                }}
              >
                Accept & Lock In
              </button>
            )}
            {onReschedule && (
              <button
                onClick={onReschedule}
                style={{
                  padding: '10px 14px',
                  backgroundColor: 'var(--tint)',
                  border: '1px solid var(--border)',
                  color: 'var(--ink)',
                  borderRadius: 'var(--r-pill)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <RefreshCw size={13} />
                <span>Adjust</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
