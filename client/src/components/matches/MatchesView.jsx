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
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#63646B' }}>
        <Sparkles size={28} color="#D45D43" style={{ animation: 'spin 2s linear infinite', margin: '0 auto 12px' }} />
        <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.25rem', color: '#1A1B20' }}>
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
          padding: '40px 20px',
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          textAlign: 'center',
          border: '1px solid #E5DFD5',
          boxShadow: '0 8px 24px rgba(26, 27, 32, 0.05)',
        }}
      >
        <div
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'rgba(212, 93, 67, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            color: '#D45D43',
          }}
        >
          <Compass size={30} />
        </div>
        <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.5rem', color: '#1A1B20', marginBottom: '10px' }}>
          No Active Introductions Yet
        </h3>
        <p style={{ color: '#63646B', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '24px' }}>
          SparkDuo limits matches to active 48-hour windows to ensure zero ghosting and prompt dates. Pick your match in the Smart Duo drop or calibrate in the swipe deck.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={onNavigateToDuo}
            style={{
              padding: '12px 22px',
              borderRadius: '9999px',
              backgroundColor: '#D45D43',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(212, 93, 67, 0.25)',
            }}
          >
            <span>Review Smart Duo (N=2)</span>
            <ArrowRight size={16} />
          </button>
          <button
            onClick={onNavigateToDeck}
            style={{
              padding: '12px 20px',
              borderRadius: '9999px',
              backgroundColor: '#F7F4EE',
              color: '#1A1B20',
              border: '1px solid #E5DFD5',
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
            backgroundColor: '#EFECE5',
            padding: '4px',
            borderRadius: '9999px',
            marginBottom: '12px',
            gap: '4px',
            border: '1px solid #E5DFD5',
          }}
        >
          <button
            onClick={() => setMobileView('chat')}
            style={{
              flex: 1,
              padding: '9px 12px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: mobileView === 'chat' ? '#FFFFFF' : 'transparent',
              color: mobileView === 'chat' ? '#D45D43' : '#63646B',
              fontWeight: 700,
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: mobileView === 'chat' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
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
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: mobileView === 'list' ? '#FFFFFF' : 'transparent',
              color: mobileView === 'list' ? '#1A1B20' : '#63646B',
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
            <Sparkles size={14} color="#D45D43" />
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
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid #E5DFD5',
              padding: '16px',
              boxShadow: '0 4px 16px rgba(26, 27, 32, 0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: isMobile ? '16px' : 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
              <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.15rem', color: '#1A1B20', margin: 0 }}>
                Active Sparks ({matches.length})
              </h4>
              <span
                style={{
                  fontSize: '0.72rem',
                  color: '#63646B',
                  backgroundColor: '#EFECE5',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  fontWeight: 600,
                }}
              >
                48h Windows
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: isMobile ? 'none' : '680px', overflowY: 'auto' }}>
              {matches.map((match) => {
                const isSelected = selectedMatch?.id === match.id;
                const cand = match.candidate;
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
                      backgroundColor: (!isMobile && isSelected) ? '#FBECE8' : '#FFFFFF',
                      border: (!isMobile && isSelected) ? '1.5px solid #D45D43' : '1px solid #E5DFD5',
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
                        border: '1.5px solid #D45D43',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1A1B20' }}>
                          {cand.name}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            color: match.remainingHours <= 12 ? '#D45D43' : '#B87820',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          <Clock size={11} />
                          {match.remainingHours}h
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: '#63646B',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: '2px',
                        }}
                      >
                        {match.lastMessage?.text || `Matched via ${match.source}`}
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
                  color: '#63646B',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  border: '1px solid #E5DFD5',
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
