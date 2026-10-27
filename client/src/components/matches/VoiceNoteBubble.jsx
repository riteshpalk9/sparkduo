import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

export default function VoiceNoteBubble({
  isUser,
  duration = 24,
  transcript,
  waveform = [35, 60, 45, 90, 75, 40, 85, 95, 60, 40, 70, 85, 55, 30, 50, 80, 60, 45],
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [showTranscript, setShowTranscript] = useState(false);
  const timerRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    if (isPlaying) {
      const stepMs = 100;
      const totalSteps = (duration * 1000) / stepMs;
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false);
            clearInterval(timerRef.current);
            return 0;
          }
          return prev + 100 / totalSteps;
        });
      }, stepMs);

      // Play soft synthesized acoustic note sequence
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;

          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          const baseFreq = isUser ? 220 : 280;
          osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

          const now = ctx.currentTime;
          waveform.slice(0, 10).forEach((val, i) => {
            osc.frequency.linearRampToValueAtTime(baseFreq + (val * 1.5), now + (i * 0.35));
          });

          gain.gain.setValueAtTime(0.04, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        }
      } catch (err) {
        // audio playback unsupported or blocked
      }
    } else {
      clearInterval(timerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    }
    return () => {
      clearInterval(timerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [isPlaying, duration, isUser, waveform]);

  const togglePlay = () => {
    if (progress >= 100) setProgress(0);
    setIsPlaying(!isPlaying);
  };

  const currentSeconds = Math.floor((progress / 100) * duration);
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        maxWidth: '340px',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          borderRadius: isUser ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
          backgroundColor: isUser ? 'var(--lemon)' : 'var(--surface)',
          color: 'var(--ink)',
          border: isUser ? 'none' : '1px solid var(--border)',
          boxShadow: isUser ? 'var(--shadow-lemon)' : 'var(--shadow-card)',
        }}
      >
        {/* Play/Pause Button */}
        <button
          onClick={togglePlay}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: isUser ? 'rgba(31, 26, 18, 0.12)' : 'var(--tint)',
            color: isUser ? 'var(--ink)' : 'var(--partner)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            flexShrink: 0,
          }}
          onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.92)')}
          onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
        </button>

        {/* Waveform Bars */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              height: '32px',
              cursor: 'pointer',
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const newPct = Math.min(100, Math.max(0, (clickX / rect.width) * 100));
              setProgress(newPct);
            }}
          >
            {waveform.map((val, idx) => {
              const barPercent = (idx / waveform.length) * 100;
              const isPast = barPercent <= progress;
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${Math.max(15, (val / 100) * 30)}px`,
                    backgroundColor: isUser
                      ? isPast
                        ? 'var(--ink)'
                        : 'rgba(31, 26, 18, 0.3)'
                      : isPast
                      ? 'var(--partner)'
                      : 'var(--border)',
                    borderRadius: '2px',
                    transition: 'all 0.1s ease',
                    animation: isPlaying && isPast ? 'waveformBounce 0.6s infinite alternate' : 'none',
                  }}
                />
              );
            })}
          </div>

          {/* Time & Audio Icon */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.72rem',
              color: isUser ? 'var(--ink)' : 'var(--muted)',
              fontWeight: 600,
            }}
          >
            <span>{isPlaying ? formatTime(currentSeconds) : formatTime(duration)}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Volume2 size={12} />
              <span>Voice Note</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transcript Accordion */}
      {transcript && (
        <div style={{ alignSelf: isUser ? 'flex-end' : 'flex-start' }}>
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: 'var(--muted)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 6px',
            }}
          >
            <span>{showTranscript ? 'Hide transcript' : 'Read transcript'}</span>
            {showTranscript ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>

          {showTranscript && (
            <div
              style={{
                marginTop: '4px',
                padding: '8px 12px',
                backgroundColor: 'var(--tint)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                fontSize: '0.8rem',
                color: 'var(--ink)',
                fontStyle: 'italic',
                lineHeight: 1.4,
              }}
            >
              "{transcript}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}
