import React, { useState, useEffect } from 'react';
import ChatWindow from './ChatWindow';
import { api } from '../../services/api';
import { MessageSquare, Clock, Sparkles, Heart, Compass, ArrowRight, ArrowLeft } from 'lucide-react';

export default function MatchesView({
  onNavigateToDuo,
  onNavigateToDeck,
  resetTrigger = 0,
  onChatOpenChange,
  currentUser,
}) {
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    loadMatches();
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (!mobile && onChatOpenChange) {
        onChatOpenChange(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // When resetTrigger changes (e.g. user clicked Chat tab from bottom or top navbar), reset to all chats
  useEffect(() => {
    setSelectedMatch(null);
    if (onChatOpenChange) onChatOpenChange(false);
  }, [resetTrigger]);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const res = await api.getMatches();
      const list = res.matches || [];
      setMatches(list);
      // NOTE: Do not auto-select first match! When user opens chat, they see all chats (no chat opened).
      setSelectedMatch(null);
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
    if (isMobile && onChatOpenChange) {
      onChatOpenChange(true);
    }
  };

  const handleBackFromChat = () => {
    setSelectedMatch(null);
    if (onChatOpenChange) {
      onChatOpenChange(false);
    }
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

  // Mobile View when a specific chat is selected: Take full screen height
  if (isMobile && selectedMatch) {
    return (
      <ChatWindow
        match={selectedMatch}
        onUpdateMatch={handleUpdateMatch}
        isMobile={true}
        onBack={handleBackFromChat}
        currentUser={currentUser}
      />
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
      {/* Header tab written "Messages" (No two tabs; clean header tab) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--tint)',
          padding: isMobile ? '10px 16px' : '12px 20px',
          borderRadius: 'var(--r-pill)',
          marginBottom: '16px',
          border: '1px solid var(--border)',
          boxShadow: '0 1px 4px rgba(31, 26, 18, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={17} color="var(--partner)" />
          <span
            style={{
              fontFamily: 'var(--font-headline)',
              fontSize: isMobile ? '1.05rem' : '1.15rem',
              fontWeight: 800,
              color: 'var(--ink)',
              letterSpacing: '-0.01em',
            }}
          >
            Messages
          </span>
          {matches.length > 0 && (
            <span
              style={{
                backgroundColor: 'var(--lemon)',
                color: '#10261E',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: 'var(--r-pill)',
                boxShadow: '0 1px 4px rgba(247, 226, 75, 0.25)',
              }}
            >
              {matches.length}
            </span>
          )}
        </div>
        <span
          style={{
            fontSize: '0.74rem',
            color: 'var(--muted)',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Sparkles size={12} color="var(--partner)" />
          <span>1-Week Drops</span>
        </span>
      </div>

      {/* Grid Layout: On Mobile shows all chats list; On Desktop shows list on left and chat/empty state on right */}
      <div
        style={{
          display: isMobile ? 'block' : 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '340px 1fr',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Sidebar: Active Matches List */}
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: isMobile ? 'none' : 'calc(100vh - 230px)', overflowY: 'auto' }}>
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
                    transition: 'all 0.15s ease',
                    backgroundColor: (!isMobile && isSelected) ? 'var(--lemon-tint)' : 'var(--surface)',
                    border: (!isMobile && isSelected) ? '1.5px solid var(--lemon)' : '1px solid var(--border)',
                    boxShadow: (!isMobile && isSelected) ? '0 2px 8px rgba(247, 226, 75, 0.2)' : 'none',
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

        {/* Right Main Panel (Desktop Only): Selected Chat or Empty State Placeholder */}
        {!isMobile && (
          <div style={{ minWidth: 0 }}>
            {selectedMatch ? (
              <ChatWindow
                match={selectedMatch}
                onUpdateMatch={handleUpdateMatch}
                isMobile={false}
                onBack={handleBackFromChat}
                currentUser={currentUser}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 'calc(100vh - 140px)',
                  minHeight: '440px',
                  maxHeight: '820px',
                  backgroundColor: 'var(--surface)',
                  borderRadius: 'var(--r-card)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-card)',
                  padding: '40px 24px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--lemon-tint)',
                    border: '1.5px solid var(--lemon)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--ink)',
                    marginBottom: '16px',
                    boxShadow: '0 4px 14px rgba(247, 226, 75, 0.25)',
                  }}
                >
                  <MessageSquare size={30} />
                </div>
                <h3
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: 'var(--ink)',
                    marginBottom: '8px',
                  }}
                >
                  Select a Conversation
                </h3>
                <p
                  style={{
                    color: 'var(--muted)',
                    fontSize: '0.9rem',
                    maxWidth: '400px',
                    lineHeight: 1.55,
                    margin: '0 0 18px',
                  }}
                >
                  Choose a match from the list on the left to start chatting. SparkDuo gives you a calm 1-week rhythm with zero everyday phone distraction.
                </p>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: 'var(--tint)',
                    padding: '6px 14px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--border)',
                    fontSize: '0.78rem',
                    color: 'var(--muted)',
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={13} color="var(--partner)" />
                  <span>Intentional 1-Week Connection Rhythm</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
