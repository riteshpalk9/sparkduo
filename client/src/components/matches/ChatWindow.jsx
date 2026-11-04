import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import DateRanker from './DateRanker';
import DateScheduleModal from './DateScheduleModal';
import DateInviteBubble from './DateInviteBubble';
import VoiceNoteBubble from './VoiceNoteBubble';
import {
  Clock,
  Send,
  Sparkles,
  CheckCircle,
  Calendar,
  Mic,
  Smile,
  ChevronDown,
  ChevronUp,
  MapPin,
  Heart,
  CheckCheck,
  Trash2,
  Square,
  Phone,
  Video,
  ArrowLeft
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCall } from '../../context/CallContext.jsx';
import { getSocket } from '../../services/socket';
import { formatLastActive } from '../../utils/presence';

const EMOJI_OPTIONS = ['❤️', '🔥', '✨', '☕', '🥂'];

export default function ChatWindow({ match, onUpdateMatch, isMobile = false, onBack, currentUser }) {
  const { startCall } = useCall();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [showRanker, setShowRanker] = useState(false);
  const [showTraits, setShowTraits] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [consensusActivity, setConsensusActivity] = useState(null);
  const [extensionNotice, setExtensionNotice] = useState(null);
  const [hoveredMsgId, setHoveredMsgId] = useState(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [userAllowsLastActive, setUserAllowsLastActive] = useState(() => {
    if (currentUser?.showLastActive !== undefined) return currentUser.showLastActive !== false;
    try {
      const raw = localStorage.getItem('sparkduo_user');
      if (raw) return JSON.parse(raw)?.showLastActive !== false;
    } catch (e) { }
    return true;
  });
  const [, setTick] = useState(0);

  const currentUserId = currentUser?.id || (() => {
    try {
      const raw = localStorage.getItem('sparkduo_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id) return parsed.id;
      }
    } catch (e) { }
    return match?.userId || 'usr_john_doe';
  })();

  // Keep userAllowsLastActive in sync with parent currentUser
  useEffect(() => {
    if (currentUser?.showLastActive !== undefined) {
      setUserAllowsLastActive(currentUser.showLastActive !== false);
    }
  }, [currentUser?.showLastActive]);

  // Live real-time presence synchronization
  useEffect(() => {
    const handleLocalToggle = (e) => {
      if (e.detail && e.detail.showLastActive !== undefined) {
        setUserAllowsLastActive(Boolean(e.detail.showLastActive));
      }
    };
    window.addEventListener('sparkduo:presence_toggle', handleLocalToggle);

    const handleStorage = (e) => {
      if (e.key === 'sparkduo_user' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.showLastActive !== undefined) {
            setUserAllowsLastActive(parsed.showLastActive !== false);
          }
        } catch (err) { }
      }
    };
    window.addEventListener('storage', handleStorage);

    const socket = getSocket();
    const handleSocketToggle = (data) => {
      if (!data) return;
      if (data.userId === currentUserId) {
        setUserAllowsLastActive(Boolean(data.showLastActive));
      } else if (match?.candidateId === data.userId || match?.candidate?.id === data.userId) {
        if (onUpdateMatch && match) {
          onUpdateMatch({
            ...match,
            candidate: {
              ...match.candidate,
              showLastActive: Boolean(data.showLastActive),
              lastActiveAt: data.showLastActive ? (data.lastActiveAt || match.candidate?.lastActiveAt) : null,
              isLastActiveVisible: Boolean(data.showLastActive)
            }
          });
        }
      }
    };
    socket.on('user:presence_toggle', handleSocketToggle);

    const handleMatchPresence = (data) => {
      if (!data) return;
      if (data.matchId === match?.id || data.candidateId === match?.candidateId || data.candidateId === match?.candidate?.id) {
        if (onUpdateMatch && match) {
          onUpdateMatch({
            ...match,
            candidate: {
              ...match.candidate,
              lastActiveAt: data.lastActiveAt || new Date().toISOString()
            }
          });
        }
      }
    };
    socket.on('match:presence_update', handleMatchPresence);

    // 15-second heartbeat ticker to re-evaluate "Active now" -> "Active 4m ago" dynamically
    const ticker = setInterval(() => {
      setTick((t) => t + 1);
    }, 15000);

    return () => {
      window.removeEventListener('sparkduo:presence_toggle', handleLocalToggle);
      window.removeEventListener('storage', handleStorage);
      socket.off('user:presence_toggle', handleSocketToggle);
      socket.off('match:presence_update', handleMatchPresence);
      clearInterval(ticker);
    };
  }, [match?.id, match?.candidateId, currentUserId]);

  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const recordTimerRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const isInitialLoadRef = useRef(true);
  const prevMessagesLengthRef = useRef(0);

  // Helper to scroll messages container without hijacking parent window scroll
  const scrollToBottom = (force = false) => {
    if (!messagesContainerRef.current) return;
    const container = messagesContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 140;

    if (force || isNearBottom) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: force ? 'smooth' : 'auto',
      });
    }
  };

  useEffect(() => {
    if (match?.id) {
      isInitialLoadRef.current = true;
      loadMessages();
      loadDateStatus();

      // Listen for live call log and system messages over socket
      const socket = getSocket();
      socket.emit('match:join', { matchId: match.id });

      const handleSystemMsg = (msg) => {
        if (!msg || msg.matchId !== match.id) return;

        setMessages((prev) => {
          // 1. If this exact message ID is already in state, ignore
          if (prev.some((m) => m.id === msg.id)) {
            return prev;
          }

          // 2. If this is a socket confirmation of an optimistic message sent from this client,
          // replace the temporary message in-place instead of creating a duplicate bubble!
          const tempTextIdx = prev.findIndex(
            (m) => m.id && String(m.id).startsWith('temp_') && m.text === msg.text
          );
          if (tempTextIdx !== -1) {
            const updated = [...prev];
            updated[tempTextIdx] = msg;
            return updated;
          }

          // 3. If this is a voice note confirmation, replace temporary voice memo in-place
          if (msg.type === 'voice') {
            const tempVoiceIdx = prev.findIndex(
              (m) => m.id && String(m.id).startsWith('voice_')
            );
            if (tempVoiceIdx !== -1) {
              const updated = [...prev];
              updated[tempVoiceIdx] = msg;
              return updated;
            }
          }

          // 4. Otherwise (new candidate reply, new incoming message), append
          if (msg.sender === 'candidate' || (msg.senderId && msg.senderId !== currentUserId)) {
            if (onUpdateMatch && match) {
              onUpdateMatch({
                ...match,
                candidate: {
                  ...match.candidate,
                  lastActiveAt: msg.timestamp || new Date().toISOString()
                }
              });
            }
          }
          return [...prev, msg];
        });
        scrollToBottom(true);
      };
      socket.on('chat:system_message', handleSystemMsg);

      return () => {
        socket.emit('match:leave', { matchId: match.id });
        socket.off('chat:system_message', handleSystemMsg);
      };
    }
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [match?.id]);

  // Cleanly scroll only when message count actually increases or on initial load
  useEffect(() => {
    if (isInitialLoadRef.current && messages.length > 0) {
      scrollToBottom(true);
      isInitialLoadRef.current = false;
      prevMessagesLengthRef.current = messages.length;
      return;
    }

    if (messages.length > prevMessagesLengthRef.current) {
      scrollToBottom(false);
      prevMessagesLengthRef.current = messages.length;
    }
  }, [messages.length]);

  useEffect(() => {
    if (isTyping) {
      scrollToBottom(false);
    }
  }, [isTyping]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const res = await api.getChatMessages(match.id);
      setMessages(res.messages || []);
      if (res.userAllowsLastActive !== undefined) {
        setUserAllowsLastActive(res.userAllowsLastActive);
      }
      if (res.match && onUpdateMatch) {
        onUpdateMatch(res.match);
      }
    } catch (err) {
      console.error('Failed to load chat messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshMessagesSilently = async () => {
    try {
      const res = await api.getChatMessages(match.id);
      if (res.userAllowsLastActive !== undefined) {
        setUserAllowsLastActive(res.userAllowsLastActive);
      }
      if (res.match && onUpdateMatch) {
        onUpdateMatch(res.match);
      }
      if (res.messages) {
        setMessages((prev) => {
          // Keep in-flight temporary optimistic messages that server hasn't saved yet
          const pendingTemps = prev.filter(
            (m) =>
              m.id &&
              (String(m.id).startsWith('temp_') || String(m.id).startsWith('voice_')) &&
              !res.messages.some((serverMsg) => serverMsg.text === m.text)
          );
          const combined = [...res.messages, ...pendingTemps];

          // Compare message count first
          if (prev.length !== combined.length) {
            return combined;
          }
          // Compare content & reactions to avoid unnecessary re-render & scroll resets
          const isDifferent = combined.some((m, idx) => {
            const p = prev[idx];
            if (!p) return true;
            if (p.id !== m.id) return true;
            if (JSON.stringify(p.reactions) !== JSON.stringify(m.reactions)) return true;
            if (p.invite?.status !== m.invite?.status) return true;
            return false;
          });

          if (isDifferent) {
            return combined;
          }
          return prev; // PREVENTS UNNECESSARY RE-RENDER & SCROLL JUMP
        });
      }
    } catch (err) {
      // background sync error, suppress
    }
  };

  const loadDateStatus = async () => {
    try {
      const res = await api.getDateActivities(match.id);
      if (res.savedRanking?.hasConsensus) {
        setConsensusActivity(res.savedRanking.matchedActivity);
      }
    } catch (err) {
      console.error('Failed to load date status:', err);
    }
  };

  const handleSend = async (textToSend = inputText) => {
    const text = textToSend.trim();
    if (!text) return;

    // Optimistically append user message
    const tempUserMsg = {
      id: 'temp_' + Date.now(),
      sender: 'user',
      senderId: currentUserId,
      text,
      timestamp: new Date().toISOString(),
      reactions: {},
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInputText('');
    setIsTyping(true);
    scrollToBottom(true);

    try {
      const res = await api.sendMessage(match.id, text, currentUserId);
      if (res?.sentMessage) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempUserMsg.id ? res.sentMessage : m))
        );
      }
      if (res?.willReply) {
        setTimeout(() => {
          setIsTyping(false);
          refreshMessagesSilently();
        }, 1600);
      } else {
        setIsTyping(false);
      }
    } catch (err) {
      console.error('Failed to send message:', err);
      setIsTyping(false);
    }
  };

  // Voice Note Recording Controls
  const startVoiceRecording = () => {
    setIsRecordingVoice(true);
    setRecordingSeconds(0);
    recordTimerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  };

  const cancelVoiceRecording = () => {
    setIsRecordingVoice(false);
    clearInterval(recordTimerRef.current);
    setRecordingSeconds(0);
  };

  const finishAndSendVoiceNote = async () => {
    const duration = Math.max(2, recordingSeconds);
    setIsRecordingVoice(false);
    clearInterval(recordTimerRef.current);
    setRecordingSeconds(0);

    // Randomize organic waveform amplitudes
    const randomWaveform = Array.from({ length: 18 }, () => Math.floor(25 + Math.random() * 70));

    // Optimistically add user voice memo
    const tempVoiceMsg = {
      id: 'voice_' + Date.now(),
      sender: 'user',
      senderId: currentUserId,
      type: 'voice',
      duration,
      transcript: `Voice memo (${duration}s)`,
      waveform: randomWaveform,
      text: `🎙️ Voice Note (0:${duration < 10 ? '0' : ''}${duration})`,
      timestamp: new Date().toISOString(),
      reactions: {}
    };

    setMessages((prev) => [...prev, tempVoiceMsg]);
    scrollToBottom(true);

    try {
      const res = await api.sendVoiceNote(match.id, duration, tempVoiceMsg.transcript, currentUserId);
      if (res?.voiceMsg) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempVoiceMsg.id ? res.voiceMsg : m))
        );
      }
      setTimeout(() => {
        refreshMessagesSilently();
      }, 2400);
    } catch (err) {
      console.error('Failed to send voice note:', err);
    }
  };

  const handleToggleReaction = async (messageId, emoji) => {
    try {
      // Optimistic UI update
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          const currentReactions = { ...(msg.reactions || {}) };
          const userList = currentReactions[emoji] ? [...currentReactions[emoji]] : [];
          const idx = userList.indexOf('user');
          if (idx >= 0) {
            userList.splice(idx, 1);
            if (userList.length === 0) delete currentReactions[emoji];
            else currentReactions[emoji] = userList;
          } else {
            userList.push('user');
            currentReactions[emoji] = userList;
          }
          return { ...msg, reactions: currentReactions };
        })
      );

      await api.toggleReaction(match.id, messageId, emoji);
      if (emoji === '❤️' || emoji === '✨') {
        setTimeout(refreshMessagesSilently, 1600);
      }
    } catch (err) {
      console.error('Failed to toggle reaction:', err);
      refreshMessagesSilently();
    }
  };

  const handleExtend = async () => {
    try {
      const res = await api.extendMatchExpiry(match.id);
      setExtensionNotice(res.message);
      if (onUpdateMatch) {
        onUpdateMatch({
          ...match,
          expiresAt: res.expiresAt,
          remainingHours: (match.remainingHours || 0) + 24,
        });
      }
    } catch (err) {
      console.error('Failed to extend match:', err);
    }
  };

  const candidate = match?.candidate;
  const isCandVisible = userAllowsLastActive && candidate?.isLastActiveVisible !== false && candidate?.showLastActive !== false;
  const candidatePresence = isCandVisible ? formatLastActive(candidate?.lastActiveAt) : null;
  const remainingDays = match?.remainingDays ?? Math.floor((match?.remainingHours || 168) / 24);
  const remainingHours = (match?.remainingHours || 168) % 24;
  const isExpired = (match?.remainingDays === 0 && match?.remainingHours === 0) || (remainingDays === 0 && remainingHours === 0);
  const isUrgent = !isExpired && remainingDays === 0 && remainingHours <= 12;
  const overallSync = candidate?.compatibility?.overall || 94;

  return (
    <div
      style={isMobile ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 250,
        backgroundColor: 'var(--surface)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      } : {
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 140px)',
        minHeight: '440px',
        maxHeight: '820px',
        width: '100%',
        backgroundColor: 'var(--surface)',
        borderRadius: 'var(--r-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Header */}
      {isMobile ? (
        /* Mobile Direct Chat Header (Matching Image 2 with top-left back button) */
        <div
          style={{
            padding: 'calc(10px + env(safe-area-inset-top, 0px)) 12px 10px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--surface)',
            flexShrink: 0,
            gap: '8px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            zIndex: 10,
          }}
        >
          {/* Top Left: Back arrow + Avatar + Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
            <button
              onClick={onBack}
              aria-label="Back to messages"
              title="Back"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--ink)',
                cursor: 'pointer',
                padding: '6px 4px 6px 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={24} />
            </button>

            <div style={{ position: 'relative', flexShrink: 0 }}>
              <img
                src={candidate?.photo}
                alt={candidate?.name}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '1.5px solid var(--partner)',
                }}
              />
              {candidatePresence?.isOnline && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '1px',
                    right: '1px',
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    backgroundColor: '#22c55e',
                    border: '2px solid var(--surface)',
                  }}
                  title="Active now"
                />
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <h4
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontSize: '1.02rem',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    margin: 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {candidate?.name}
                </h4>
                <CheckCircle size={13} color="var(--partner)" />
              </div>
              <div
                style={{
                  fontSize: '0.7rem',
                  color: 'var(--muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {candidatePresence ? (
                  <>
                    <span style={{ color: candidatePresence.isOnline ? '#16a34a' : 'var(--muted)', fontWeight: candidatePresence.isOnline ? 700 : 500 }}>
                      {candidatePresence.label}
                    </span>
                    <span>•</span>
                  </>
                ) : null}
                <span>{candidate?.profession?.split('&')[0]}</span>
                <span>•</span>
                <span style={{ color: 'var(--partner)', fontWeight: 600 }}>{overallSync}% Sync</span>
              </div>
            </div>
          </div>

          {/* Top Right: Voice Call, Video Call, Propose Date */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              onClick={() => startCall({ match, candidate, type: 'audio' })}
              title="Voice Call"
              aria-label="Voice Call"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--tint)',
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Phone size={17} />
            </button>

            <button
              onClick={() => startCall({ match, candidate, type: 'video' })}
              title="Video Date"
              aria-label="Video Date"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: 'var(--burg)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(122, 31, 54, 0.25)',
              }}
            >
              <Video size={17} />
            </button>

            <button
              onClick={() => setShowScheduleModal(true)}
              title="Propose Date"
              aria-label="Propose Date"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: 'var(--lemon)',
                color: '#10261E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-lemon)',
              }}
            >
              <Calendar size={17} />
            </button>
          </div>
        </div>
      ) : (
        /* Desktop Header */
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--tint)',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <img
                src={candidate?.photo}
                alt={candidate?.name}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--partner)',
                }}
              />
              {candidatePresence?.isOnline && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: '11px',
                    height: '11px',
                    borderRadius: '50%',
                    backgroundColor: '#22c55e',
                    border: '2px solid var(--surface)',
                  }}
                  title="Active now"
                />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {candidate?.name}
                </h4>
                <CheckCircle size={14} color="var(--partner)" />
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                {candidatePresence ? (
                  <>
                    <span style={{ color: candidatePresence.isOnline ? '#16a34a' : 'var(--muted)', fontWeight: candidatePresence.isOnline ? 700 : 500 }}>
                      {candidatePresence.label}
                    </span>
                    <span>•</span>
                  </>
                ) : null}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{candidate?.profession?.split('&')[0]}</span>
                <span>•</span>
                <button
                  onClick={() => setShowTraits(!showTraits)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--partner)',
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '2px',
                    padding: 0,
                  }}
                >
                  <span>{overallSync}% Sync</span>
                  {showTraits ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
              </div>
            </div>
          </div>

          {/* Action Pills */}
          <div
            className="chat-header-actions"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'wrap',
            }}
          >
            {/* Voice Call Button */}
            <button
              onClick={() => startCall({ match, candidate, type: 'audio' })}
              title="Start Voice Vibe Check"
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--ink)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Phone size={13} color="var(--forest)" />
              <span>Voice Call</span>
            </button>

            {/* Video Date Button */}
            <button
              onClick={() => startCall({ match, candidate, type: 'video' })}
              title="Start Virtual Video Date"
              style={{
                padding: '7px 13px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--burg)',
                color: '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 8px rgba(122, 31, 54, 0.25)',
                flexShrink: 0,
              }}
            >
              <Video size={13} color="#ffffff" />
              <span>Video Date</span>
            </button>

            {/* Propose Date Button */}
            <button
              onClick={() => setShowScheduleModal(true)}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
                boxShadow: 'var(--shadow-lemon)',
                flexShrink: 0,
              }}
            >
              <Calendar size={13} />
              <span>Propose Date 🥂</span>
            </button>

            {/* Date Ranker Toggle */}
            <button
              onClick={() => setShowRanker(!showRanker)}
              style={{
                padding: '7px 13px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                backgroundColor: showRanker ? 'var(--lemon)' : 'var(--surface)',
                color: 'var(--ink)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <MapPin size={12} />
              <span>{showRanker ? 'Close' : 'Rank Activities'}</span>
            </button>

            {/* 1-Week Decay Countdown */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: isExpired ? 'rgba(0,0,0,0.06)' : isUrgent ? 'var(--burg-tint)' : 'var(--tint)',
                color: isExpired ? 'var(--muted)' : isUrgent ? 'var(--burg)' : 'var(--tag-text)',
                padding: '5px 10px',
                borderRadius: 'var(--r-pill)',
                fontSize: '0.72rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
              title={isExpired ? "1-week intentional window closed. Use +24h grace to reopen" : "1-week intentional window: no everyday distraction of checking your phone"}
            >
              <Clock size={12} />
              <span>{isExpired ? 'Window Closed' : remainingDays > 0 ? `${remainingDays}d ${remainingHours}h` : `${remainingHours}h`}</span>
            </div>

            {/* 24h Grace Extension */}
            <button
              onClick={handleExtend}
              style={{
                padding: '5px 9px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--lemon-tint)',
                color: 'var(--chip-text)',
                fontSize: '0.7rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
              title="Anti-ghosting grace: extend window by 24h"
            >
              +24h
            </button>
          </div>
        </div>
      )}

      {/* Shared Traits Quick Breakdown Sheet */}
      {showTraits && (
        <div
          style={{
            padding: '14px 20px',
            backgroundColor: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink)', fontFamily: 'var(--font-headline)' }}>
              Algorithmic Compatibility Breakdown
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--partner)', fontWeight: 700 }}>
              Tier 1 & Tier 2 Overlap
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
            <div style={{ backgroundColor: 'var(--tint)', padding: '8px 12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Weekend Rhythm</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>Slow Morning & Pour-Over (96%)</div>
            </div>
            <div style={{ backgroundColor: 'var(--tint)', padding: '8px 12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Communication Philosophy</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>Direct & Same-Day (94%)</div>
            </div>
            <div style={{ backgroundColor: 'var(--tint)', padding: '8px 12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Primary Life Anchor</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)' }}>Creative Autonomy (98%)</div>
            </div>
          </div>
        </div>
      )}

      {/* Extension Notice Banner */}
      {extensionNotice && (
        <div
          style={{
            backgroundColor: 'var(--lemon-tint)',
            color: 'var(--chip-text)',
            padding: '8px 16px',
            fontSize: '0.8rem',
            textAlign: 'center',
            borderBottom: '1px solid var(--border)',
          }}
        >
          {extensionNotice}
        </div>
      )}

      {/* In-Person Date Ranker Accordion Panel */}
      {showRanker && (
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--tint)' }}>
          <DateRanker
            matchId={match.id}
            candidate={candidate}
            onConsensusReached={() => {
              loadDateStatus();
              refreshMessagesSilently();
            }}
            onOpenScheduler={(activity) => {
              setConsensusActivity(activity);
              setShowScheduleModal(true);
            }}
          />
        </div>
      )}

      {/* Messages Scroll Area */}
      <div
        ref={messagesContainerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: isMobile ? '12px 10px' : '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? '12px' : '16px',
          backgroundColor: 'var(--bg)',
        }}
      >
        {messages.map((msg, index) => {
          const candidateId = match?.candidate?.id || match?.candidateId;
          const isSystem = msg.sender === 'system';

          // Determine if this message is from "me" (the active user viewing the chat)
          let isUser = false;
          if (msg.senderId) {
            isUser = Boolean(currentUserId && msg.senderId === currentUserId);
          } else if (candidateId && msg.senderId) {
            isUser = msg.senderId !== candidateId;
          } else {
            // Fallback for legacy seed messages without senderId
            isUser = msg.sender === 'user';
          }
          const isFromCandidate = !isUser && !isSystem;
          const isHovered = hoveredMsgId === (msg.id || index);
          const hasReactions = msg.reactions && Object.keys(msg.reactions).length > 0;

          if (isSystem) {
            return (
              <div
                key={msg.id || index}
                className="message-slide-up"
                style={{
                  alignSelf: 'center',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  padding: isMobile ? '8px 12px' : '10px 18px',
                  borderRadius: '16px',
                  border: '1px solid var(--border)',
                  fontSize: isMobile ? '0.78rem' : '0.85rem',
                  maxWidth: '92%',
                  textAlign: 'center',
                  lineHeight: 1.45,
                }}
              >
                {msg.text}
              </div>
            );
          }

          return (
            <div
              key={msg.id || index}
              className="message-slide-up"
              onMouseEnter={() => setHoveredMsgId(msg.id || index)}
              onMouseLeave={() => setHoveredMsgId(null)}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: isMobile ? '94%' : '80%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
                position: 'relative',
              }}
            >
              {/* Floating Emoji Picker Bar on Hover */}
              {isHovered && (
                <div
                  className="emoji-pop"
                  style={{
                    position: 'absolute',
                    top: '-34px',
                    [isUser ? 'right' : 'left']: '0',
                    zIndex: 10,
                    backgroundColor: 'var(--surface)',
                    borderRadius: 'var(--r-pill)',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => handleToggleReaction(msg.id, emoji)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        padding: '2px 4px',
                        transition: 'transform 0.1s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.25)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Content: Date Invite, Voice Note, or Standard Bubble */}
              {(msg.type === 'date_invite' || (msg.invite && msg.invite.activityTitle)) ? (
                <DateInviteBubble
                  invite={msg.invite}
                  candidateName={candidate?.name}
                  onAccept={() => {
                    api.respondToDateInvite(match.id, 'accept').then(refreshMessagesSilently);
                  }}
                  onReschedule={() => setShowScheduleModal(true)}
                />
              ) : msg.type === 'voice' ? (
                <VoiceNoteBubble
                  isUser={isUser}
                  duration={msg.duration || 24}
                  transcript={msg.transcript}
                  waveform={msg.waveform}
                />
              ) : (
                <div
                  style={{
                    backgroundColor: isUser ? 'var(--lemon)' : 'var(--surface)',
                    color: 'var(--ink)',
                    padding: '12px 18px',
                    borderRadius: isUser ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                    fontSize: '0.92rem',
                    lineHeight: 1.5,
                    boxShadow: isUser ? 'var(--shadow-lemon)' : '0 2px 8px rgba(0,0,0,0.04)',
                    border: isUser ? 'none' : '1px solid var(--border)',
                    fontWeight: isUser ? 500 : 400,
                  }}
                >
                  {msg.text}
                </div>
              )}

              {/* Reactions Badges Display */}
              {hasReactions && (
                <div
                  style={{
                    display: 'flex',
                    gap: '4px',
                    marginTop: '-6px',
                    zIndex: 2,
                    padding: '0 8px',
                  }}
                >
                  {Object.entries(msg.reactions).map(([emoji, users]) => {
                    const includesMe = users.includes('user');
                    return (
                      <button
                        key={emoji}
                        onClick={() => handleToggleReaction(msg.id, emoji)}
                        style={{
                          backgroundColor: includesMe ? 'var(--lemon-tint)' : 'var(--surface)',
                          border: includesMe ? '1px solid var(--lemon)' : '1px solid var(--border)',
                          borderRadius: 'var(--r-pill)',
                          padding: '2px 6px',
                          fontSize: '0.72rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          cursor: 'pointer',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                        }}
                      >
                        <span>{emoji}</span>
                        <span style={{ fontWeight: 700, color: includesMe ? 'var(--chip-text)' : 'var(--muted)' }}>
                          {users.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Timestamp & Delivery status */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.7rem',
                  color: 'var(--muted)',
                  marginTop: '4px',
                  padding: '0 4px',
                }}
              >
                <span>
                  {msg.timestamp
                    ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : ''}
                </span>
                {isUser && <CheckCheck size={13} color="var(--partner)" title="Read in connection window" />}
              </div>
            </div>
          );
        })}

        {/* Dynamic 3-Dot Bouncy Typing Indicator */}
        {isTyping && (
          <div
            className="message-slide-up"
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <img
              src={candidate?.photo}
              alt={candidate?.name}
              style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--partner)' }}
            />
            <div
              style={{
                backgroundColor: 'var(--surface)',
                padding: '12px 18px',
                borderRadius: '20px 20px 20px 4px',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Icebreakers Bar */}
      {candidate?.icebreakers && candidate.icebreakers.length > 0 && (
        <div
          style={{
            padding: '10px 16px',
            backgroundColor: 'var(--tint)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
          }}
        >
          <Sparkles size={16} color="var(--partner)" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
            Prompts:
          </span>
          {candidate.icebreakers.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-pill)',
                padding: '5px 14px',
                fontSize: '0.75rem',
                color: 'var(--ink)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--lemon)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Field & Controls */}
      <div
        style={{
          padding: isMobile ? '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))' : '14px 18px',
          borderTop: '1px solid var(--border)',
          backgroundColor: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          gap: isMobile ? '6px' : '10px',
        }}
      >
        {isRecordingVoice ? (
          /* Live Voice Recording Dock */
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: isMobile ? '8px' : '12px',
              backgroundColor: 'var(--lemon-tint)',
              borderRadius: 'var(--r-pill)',
              padding: isMobile ? '6px 10px' : '8px 16px',
              border: '1.5px solid var(--lemon)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            {/* Pulsing Dot & Timer */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--partner)',
                  animation: 'pulseGlow 1s infinite',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--chip-text)', fontFamily: 'monospace' }}>
                0:{recordingSeconds < 10 ? '0' : ''}{recordingSeconds}
              </span>
              {!isMobile && (
                <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                  Recording voice memo...
                </span>
              )}
            </div>

            {/* Simulated Live Equalizer Wave */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '18px' }}>
              {[10, 18, 14, 22, 16, 20].map((h, i) => (
                <div
                  key={i}
                  style={{
                    width: '3px',
                    height: `${h}px`,
                    backgroundColor: 'var(--partner)',
                    borderRadius: '2px',
                    animation: `waveformBounce 0.${4 + (i % 3)}s infinite alternate`,
                  }}
                />
              ))}
            </div>

            {/* Controls: Discard / Send */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={cancelVoiceRecording}
                title="Discard recording"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={15} />
              </button>

              <button
                type="button"
                onClick={finishAndSendVoiceNote}
                title="Send Voice Memo"
                style={{
                  padding: isMobile ? '6px 12px' : '7px 16px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: 'var(--lemon)',
                  color: 'var(--ink)',
                  border: 'none',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: 'var(--shadow-lemon)',
                }}
              >
                <Send size={13} />
                <span>Send</span>
              </button>
            </div>
          </div>
        ) : (
          /* Standard Input Bar */
          <>
            {/* Voice Note Trigger Button */}
            <button
              type="button"
              onClick={startVoiceRecording}
              title="Click to record a voice note"
              style={{
                width: isMobile ? '38px' : '42px',
                height: isMobile ? '38px' : '42px',
                borderRadius: '50%',
                backgroundColor: 'var(--tint)',
                color: 'var(--muted)',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--lemon-tint)';
                e.currentTarget.style.color = 'var(--ink)';
                e.currentTarget.style.borderColor = 'var(--lemon)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--tint)';
                e.currentTarget.style.color = 'var(--muted)';
                e.currentTarget.style.borderColor = 'var(--border)';
              }}
            >
              <Mic size={isMobile ? 16 : 18} />
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              placeholder={
                isMobile
                  ? `Message ${candidate?.name}...`
                  : `Send an intentional message to ${candidate?.name}...`
              }
              style={{
                flex: 1,
                padding: isMobile ? '10px 14px' : '12px 18px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                outline: 'none',
                fontSize: isMobile ? '0.85rem' : '0.92rem',
                fontFamily: 'inherit',
                backgroundColor: 'var(--tint)',
                color: 'var(--ink)',
                minWidth: 0,
              }}
            />

            {/* Send Button */}
            <button
              type="button"
              onClick={() => handleSend()}
              style={{
                width: isMobile ? '38px' : '46px',
                height: isMobile ? '38px' : '46px',
                borderRadius: '50%',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-lemon)',
                flexShrink: 0,
              }}
            >
              <Send size={isMobile ? 16 : 18} />
            </button>
          </>
        )}
      </div>

      {/* Date Scheduling Modal */}
      <DateScheduleModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        matchId={match?.id}
        candidate={candidate}
        consensusActivity={consensusActivity}
        onScheduled={() => {
          refreshMessagesSilently();
          setTimeout(refreshMessagesSilently, 2000);
        }}
      />
    </div>
  );
}
