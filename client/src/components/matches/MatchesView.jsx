import React, { useState, useEffect } from 'react';
import ChatWindow from './ChatWindow';
import { api } from '../../services/api';
import { MessageSquare, Clock, Sparkles, Heart, Compass, ArrowRight, ArrowLeft } from 'lucide-react';

export default function MatchesView({ onNavigateToDuo, onNavigateToDeck }) {
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [mobileView, setMobileView] = useState('chat'); // 'chat' | 'list' - default to 'chat' so chat is immediately visible

  useEffect(() => {
    loadMatches();
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const res = await api.getMatches();
      const list = res.matches || [];
      setMatches(list);
      if (list.length > 0) {
        setSelectedMatch(list[0]);
      }
    } catch (err) {
      console.error('Failed to load matches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMatch = (updated) => {
    setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    if (selectedMatch?.id === updated.id) {
      setSelectedMatch(updated);
    }
  };

  const handleSelectMatch = (match) => {
    setSelectedMatch(match);
    setMobileView('chat');
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--muted)' }}>
        <Sparkles size={28} color="var(--partner)" style={{ animation: 'spin 2s linear infinite', margin: '0 auto 12px' }} />
        <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)' }}>
          Loading Intentional Connections...
        </h4>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div
        style={{
          maxWidth: '600px',
          margin: '30px auto',
          padding: '40px 24px',
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          textAlign: 'center',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'var(--lemon-tint)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            color: 'var(--ink)',
          }}
        >
          <Compass size={28} />
        </div>
        <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.5rem', color: 'var(--ink)', marginBottom: '10px' }}>
          No Active Introductions Yet
        </h3>
        <p style={{ color: 'var(--muted)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '24px' }}>
          SparkDuo gives you a calm 1-week connection cycle — giving you ample time to chat and meet without the everyday distraction of checking your phone. Select your pair in the Smart Duo drop or calibrate in the swipe deck.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={onNavigateToDuo}
            style={{
              padding: '12px 24px',
              borderRadius: 'var(--r-pill)',
              backgroundColor: 'var(--lemon)',
              color: 'var(--ink)',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: 'var(--shadow-lemon)',
              transition: 'transform 0.15s ease',
            }}
          >
            <span>Review Smart Duo (N=2)</span>
            <ArrowRight size={16} />
          </button>
          <button
            onClick={onNavigateToDeck}
            style={{
              padding: '12px 20px',
              borderRadius: 'var(--r-pill)',
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            Calibrate in Swipe Deck
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: isMobile ? '12px 12px 80px' : '24px 20px 40px',
      }}
    >
      {/* On Mobile: Segmented Switcher so user can always see and toggle Chat & Sparks */}
      {isMobile && (
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--tint)',
            padding: '4px',
            borderRadius: 'var(--r-pill)',
            marginBottom: '12px',
            gap: '4px',
            border: '1px solid var(--border)',
          }}
        >
          <button
            onClick={() => setMobileView('chat')}
            style={{
              flex: 1,
              padding: '9px 12px',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              backgroundColor: mobileView === 'chat' ? 'var(--lemon)' : 'transparent',
              color: 'var(--ink)',
              fontWeight: 700,
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: mobileView === 'chat' ? 'var(--shadow-lemon)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <MessageSquare size={15} />
            <span>Chat: {selectedMatch?.candidate?.name || 'Active'}</span>
          </button>

          <button
            onClick={() => setMobileView('list')}
            style={{
              flex: 1,
              padding: '9px 12px',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              backgroundColor: mobileView === 'list' ? 'var(--surface)' : 'transparent',
              color: mobileView === 'list' ? 'var(--ink)' : 'var(--muted)',
              fontWeight: 700,
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: mobileView === 'list' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Sparkles size={14} color="var(--partner)" />
            <span>All Sparks ({matches.length})</span>
          </button>
        </div>
      )}

      {/* Grid Layout: On Mobile conditionally toggles list vs chat; On Desktop shows both */}
      <div
        style={{
          display: isMobile ? 'block' : 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '320px 1fr',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Sidebar: Active Matches List */}
        {(!isMobile || mobileView === 'list') && (
          <div
            style={{
              backgroundColor: 'var(--surface)',
              borderRadius: 'var(--r-card)',
              border: '1px solid var(--border)',
              padding: '16px',
              boxShadow: 'var(--shadow-card)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: isMobile ? '16px' : 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
              <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.15rem', color: 'var(--ink)', margin: 0 }}>
                Active Sparks ({matches.length})
              </h4>
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--muted)',
                  backgroundColor: 'var(--tint)',
                  padding: '3px 8px',
                  borderRadius: 'var(--r-pill)',
                  fontWeight: 600,
                }}
              >
                1-Week Drops
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: isMobile ? 'none' : '680px', overflowY: 'auto' }}>
              {matches.map((match) => {
                const isSelected = selectedMatch?.id === match.id;
                const cand = match.candidate;
                const days = match.remainingDays || 0;
                const hours = match.remainingHours || 0;
                const isUrgent = days === 0 && hours <= 12;

                return (
                  <div
                    key={match.id}
                    onClick={() => handleSelectMatch(match)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      borderRadius: '16px',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      backgroundColor: (!isMobile && isSelected) ? 'var(--lemon-tint)' : 'var(--surface)',
                      border: (!isMobile && isSelected) ? '1.5px solid var(--lemon)' : '1px solid var(--border)',
                    }}
                  >
                    <img
                      src={cand.photo}
                      alt={cand.name}
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        flexShrink: 0,
                        border: '2px solid var(--partner)',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--ink)', fontFamily: 'var(--font-headline)' }}>
                          {cand.name}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            color: isUrgent ? 'var(--burg)' : 'var(--chip-text)',
                            backgroundColor: isUrgent ? 'var(--burg-tint)' : 'var(--tint)',
                            padding: '2px 6px',
                            borderRadius: 'var(--r-pill)',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Clock size={11} />
                          {days > 0 ? `${days}d ${hours}h` : `${hours}h`}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: '2px',
                        }}
                      >
                        {match.lastMessage?.type === 'date_invite' && match.lastMessage?.invite?.activityTitle
                          ? `📅 Date: ${match.lastMessage.invite?.venueName || 'Venue'} (${match.lastMessage.invite?.dateTime || ''})`
                          : (match.lastMessage?.text || `Matched via ${match.source}`)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Right Main Panel: Selected Chat Dialogue */}
        {(!isMobile || mobileView === 'chat') && (
          <div style={{ minWidth: 0 }}>
            {selectedMatch ? (
              <ChatWindow
                match={selectedMatch}
                onUpdateMatch={handleUpdateMatch}
                isMobile={isMobile}
              />
            ) : (
              <div
                style={{
                  padding: '60px 20px',
                  textAlign: 'center',
                  color: 'var(--muted)',
                  backgroundColor: 'var(--surface)',
                  borderRadius: 'var(--r-card)',
                  border: '1px solid var(--border)',
                }}
              >
                Select a conversation to begin intentional chatting.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
