import React from 'react';
import { Calendar, MapPin, Clock, ExternalLink, Download, CheckCircle2, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DateInviteBubble({
  invite,
  onAccept,
  onReschedule,
  candidateName = 'Your Match'
}) {
  if (!invite) return null;

  const isConfirmed = invite.status === 'confirmed';

  const triggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#507255', '#E2A03F', '#D45D43'],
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
        backgroundColor: '#FFFFFF',
        borderRadius: '20px',
        border: isConfirmed ? '2px solid #507255' : '1.5px solid #D45D43',
        boxShadow: isConfirmed
          ? '0 10px 30px rgba(80, 114, 85, 0.15)'
          : '0 8px 25px rgba(212, 93, 67, 0.12)',
        overflow: 'hidden',
        margin: '6px 0',
      }}
    >
      {/* Top Status Header */}
      <div
        style={{
          padding: '10px 16px',
          backgroundColor: isConfirmed ? '#507255' : '#D45D43',
          color: '#FFFFFF',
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
          <span>{isConfirmed ? 'Date Locked In & Confirmed 🥂' : 'First Date Proposal'}</span>
        </div>
        <span style={{ fontSize: '0.72rem', opacity: 0.9 }}>
          {isConfirmed ? 'Mutual RSVP' : 'Pending Response'}
        </span>
      </div>

      {/* Card Content */}
      <div style={{ padding: '16px' }}>
        <h4
          style={{
            fontFamily: 'Fraunces, serif',
            fontSize: '1.15rem',
            color: '#1A1B20',
            margin: '0 0 10px 0',
            lineHeight: 1.3,
          }}
        >
          {invite.activityTitle}
        </h4>

        {/* Details Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
          {/* Time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1A1B20' }}>
            <Clock size={15} color="#D45D43" />
            <strong>{invite.dateTime}</strong>
          </div>

          {/* Venue & Location */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', color: '#63646B' }}>
            <MapPin size={15} color="#507255" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 600, color: '#1A1B20' }}>{invite.venueName}</div>
              <div>{invite.venueAddress}</div>
            </div>
          </div>
        </div>

        {/* Note if present */}
        {invite.note && (
          <div
            style={{
              padding: '8px 12px',
              backgroundColor: '#F7F4EE',
              borderRadius: '10px',
              fontSize: '0.78rem',
              color: '#63646B',
              fontStyle: 'italic',
              marginBottom: '14px',
              borderLeft: '3px solid #E2A03F',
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
                  backgroundColor: '#507255',
                  color: '#FFFFFF',
                  borderRadius: '9999px',
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  boxShadow: '0 2px 8px rgba(80, 114, 85, 0.25)',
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
                  backgroundColor: '#F7F4EE',
                  border: '1px solid #E5DFD5',
                  color: '#1A1B20',
                  borderRadius: '9999px',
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
                color: '#63646B',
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
                  backgroundColor: '#507255',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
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
                  backgroundColor: '#F7F4EE',
                  border: '1px solid #E5DFD5',
                  color: '#63646B',
                  borderRadius: '9999px',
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
