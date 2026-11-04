import React, { useState, useId, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles, ArrowRight, ShieldCheck, Clock, Users, Heart,
  Compass, Coffee, BookOpen, Music, CheckCircle2, XCircle,
  Moon, Sun, Flame, AlertCircle, Calendar, MessageCircle,
  Wine, Check, Scale, MapPin, X
} from 'lucide-react';

// Choice Dial Constants & Dynamic Theming (50 ticks + dots '···' + infinity '∞')
const TOTAL_DIAL_ITEMS = 52;
const DIAL_ITEMS = [
  ...Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    label: `${i + 1}`,
    isDots: false,
    isInfinity: false,
  })),
  { id: 51, label: '···', isDots: true, isInfinity: false },
  { id: 52, label: '∞', isDots: false, isInfinity: true },
];

const getDialTheme = (index) => {
  let color = '#991B1B';
  let glow = 'rgba(153, 27, 27, 0.55)';
  let badgeBg = 'rgba(153, 27, 27, 0.12)';
  let badgeText = '#991B1B';

  if (index === 1) {
    color = '#94A3B8';
    glow = 'rgba(148, 163, 184, 0.3)';
    badgeBg = 'var(--tint)';
    badgeText = 'var(--muted)';
  } else if (index === 2) {
    color = '#1EAE7A'; // Brand Dark Green Sweet Spot
    glow = 'rgba(30, 174, 122, 0.65)';
    badgeBg = 'rgba(31, 95, 74, 0.14)';
    badgeText = '#1F5F4A';
  } else if (index <= 5) {
    // Light green
    color = index === 3 ? '#38D39F' : index === 4 ? '#6EE7B7' : '#84CC16';
    glow = 'rgba(132, 204, 22, 0.5)';
    badgeBg = 'rgba(132, 204, 22, 0.14)';
    badgeText = '#4D7C0F';
  } else if (index <= 10) {
    // Yellow to amber
    color = index <= 7 ? '#FACC15' : '#F59E0B';
    glow = 'rgba(250, 204, 21, 0.55)';
    badgeBg = 'rgba(234, 179, 8, 0.14)';
    badgeText = '#B45309';
  } else if (index <= 14) {
    // Orange-Red
    color = '#FB923C';
    glow = 'rgba(251, 146, 60, 0.55)';
    badgeBg = 'rgba(251, 146, 60, 0.14)';
    badgeText = '#C2410C';
  } else if (index <= 20) {
    // Red to dark red transition
    color = index <= 17 ? '#EF4444' : '#DC2626';
    glow = 'rgba(239, 68, 68, 0.6)';
    badgeBg = 'rgba(239, 68, 68, 0.14)';
    badgeText = '#B91C1C';
  } else {
    // > 20: stays dark red
    color = index >= 51 ? '#7F1D1D' : '#991B1B';
    glow = 'rgba(153, 27, 27, 0.65)';
    badgeBg = 'rgba(153, 27, 27, 0.15)';
    badgeText = '#7F1D1D';
  }

  if (index === 1) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: 'option — no real choice',
      status: 'N = 1 · Arranged — No Agency',
      heading: 'No comparison. No conviction.',
      desc: 'With only one person, there is no ownership. You cannot build genuine conviction for a decision you didn\'t actively make.',
      satisfaction: 46,
      fatigue: 8,
      regret: 82,
    };
  }

  if (index === 2) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: 'people — brand sweet spot',
      status: 'N = 2 · SparkDuo Sweet Spot',
      heading: 'Two choices. Clear conviction.',
      desc: 'Two people creates genuine, unhurried deliberation. You ask "which one fits my life?" instead of endlessly scrolling for who might be next.',
      satisfaction: 98,
      fatigue: 16,
      regret: 14,
    };
  }

  if (index <= 5) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: `${index} people — good, but needs decision & time`,
      status: `N = ${index} · Workable with Focus`,
      heading: 'Good options, but demands real time.',
      desc: `Having ${index} people is still humanly manageable, but every added match noticeably increases the emotional energy, conversation maintenance, and time required to decide.`,
      satisfaction: Math.max(70, 95 - (index - 2) * 8),
      fatigue: Math.min(45, 16 + (index - 2) * 9),
      regret: Math.min(36, 14 + (index - 2) * 7),
    };
  }

  if (index <= 10) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: `${index} options — takes heavy time & effort`,
      status: `N = ${index} · High Effort Zone`,
      heading: 'Too many threads. Heavy time and effort.',
      desc: `Keeping up with ${index} conversations takes massive effort. Responses lag, conversations turn shallow, and mental fatigue quickly replaces authentic excitement.`,
      satisfaction: Math.max(48, 68 - (index - 5) * 4),
      fatigue: Math.min(74, 45 + (index - 5) * 6),
      regret: Math.min(64, 36 + (index - 5) * 6),
    };
  }

  if (index <= 20) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: `${index} options — browsing & shopping, not connecting`,
      status: `N = ${index} · Catalog Shopping`,
      heading: 'This isn\'t choosing. It\'s shopping.',
      desc: `With ${index} options, people cease being individuals and become catalog items. There is no real connection when every conversation is treated as replaceable.`,
      satisfaction: Math.max(24, 48 - (index - 10) * 2.4),
      fatigue: Math.min(88, 74 + (index - 10) * 1.5),
      regret: Math.min(84, 64 + (index - 10) * 2.0),
    };
  }

  if (index <= 50) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: `${index} options — pure shopping & paralysis`,
      status: `N = ${index} · Chronic Paralysis`,
      heading: 'Infinite shopping. Zero connection.',
      desc: `At ${index} options, you are shopping an endless inventory. Nobody gets a fair chance, empathy collapses, and dating turns into numbing screen addiction.`,
      satisfaction: Math.max(12, Math.round(24 - (index - 20) * 0.35)),
      fatigue: Math.min(96, Math.round(88 + (index - 20) * 0.25)),
      regret: Math.min(94, Math.round(84 + (index - 20) * 0.3)),
    };
  }

  if (index === 51) {
    return {
      accent: color,
      glow,
      badgeBg,
      badgeText,
      label: '50+ options — endless browsing feed',
      status: 'N = 50+ · The Endless Feed',
      heading: 'The infinite feed feeds only isolation.',
      desc: 'Endless stacks are designed to keep you single and swiping. SparkDuo replaces infinite browsing with two intentional choices every week.',
      satisfaction: 8,
      fatigue: 98,
      regret: 96,
    };
  }

  // index === 52 (∞)
  return {
    accent: color,
    glow,
    badgeBg,
    badgeText,
    label: 'infinite options — the swipe addiction trap',
    status: 'N = ∞ · The Infinite Trap',
    heading: 'Infinite choice is the death of connection.',
    desc: 'When options never end, commitment becomes impossible. No one is ever enough because the illusion of perfection is always one swipe away.',
    satisfaction: 5,
    fatigue: 100,
    regret: 99,
  };
};

export default function Homepage({ onOpenAuth, onDemoLogin, user, onGoToApp, theme = 'light', toggleTheme }) {
  const [choicesCount, setChoicesCount] = useState(2);
  const [previewSelectedId, setPreviewSelectedId] = useState(null);
  const [previewPlanUnlocked, setPreviewPlanUnlocked] = useState(false);
  const [topCard, setTopCard] = useState('mid');
  const sliderId = useId();

  // Current dial state theme
  const currentTheme = getDialTheme(choicesCount);

  // Choice Dial physics & momentum tape engine
  const STEP_WIDTH = 38;
  const rulerContainerRef = useRef(null);
  const choicesCountRef = useRef(choicesCount);
  choicesCountRef.current = choicesCount;

  const [rulerContainerWidth, setRulerContainerWidth] = useState(360);
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const dragDistanceRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const lastPointerX = useRef(0);
  const velocityHistory = useRef([]);
  const animFrameRef = useRef(null);
  const wheelSnapTimer = useRef(null);

  // Smooth quartic ease-out snap to exact tick index (speed gradually decreases to 0)
  const snapTo = useCallback((targetN, customDuration) => {
    const clamped = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, targetN));
    choicesCountRef.current = clamped;
    setChoicesCount(clamped);

    const el = rulerContainerRef.current;
    if (!el) return;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    const startScroll = el.scrollLeft;
    const targetScroll = (clamped - 1) * STEP_WIDTH;
    const distance = targetScroll - startScroll;

    if (Math.abs(distance) < 0.5) {
      el.scrollLeft = targetScroll;
      return;
    }

    const duration = customDuration || Math.min(650, Math.max(220, Math.abs(distance) * 0.75 + 160));
    const startTime = performance.now();

    const snapStep = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Quartic ease-out: 1 - (1 - progress)^4
      // Starts responsive and gradually decreases speed smoothly to 0
      const ease = 1 - Math.pow(1 - progress, 4);
      el.scrollLeft = startScroll + distance * ease;

      const liveN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
      if (liveN !== choicesCountRef.current) {
        choicesCountRef.current = liveN;
        setChoicesCount(liveN);
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(snapStep);
      } else {
        el.scrollLeft = targetScroll;
        choicesCountRef.current = clamped;
        setChoicesCount(clamped);
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = requestAnimationFrame(snapStep);
  }, []);

  // Sync scrollLeft on resize and clean up animations on unmount
  useEffect(() => {
    const el = rulerContainerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth || 360;
      setRulerContainerWidth(w);
      el.scrollLeft = (choicesCountRef.current - 1) * STEP_WIDTH;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (wheelSnapTimer.current) clearTimeout(wheelSnapTimer.current);
    };
  }, []);

  // Pointer drag with dynamic pull acceleration + soft take-off + gradual deceleration
  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = rulerContainerRef.current;
    if (!el) return;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (wheelSnapTimer.current) {
      clearTimeout(wheelSnapTimer.current);
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    isDraggingRef.current = true;
    setIsDragging(true);
    dragDistanceRef.current = 0;
    lastMoveTimeRef.current = performance.now();
    lastPointerX.current = e.clientX;
    velocityHistory.current = [{ x: e.clientX, t: performance.now() }];
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const el = rulerContainerRef.current;
    if (!el) return;

    const now = performance.now();
    const dt = Math.max(1, now - lastMoveTimeRef.current);
    lastMoveTimeRef.current = now;

    const rawDx = e.clientX - lastPointerX.current;
    lastPointerX.current = e.clientX;

    dragDistanceRef.current += Math.abs(rawDx);

    // 1. Damped / gradual speed when first starting to pull (soft take-off over first 14px)
    const startRamp = Math.min(1, 0.45 + (dragDistanceRef.current / 14) * 0.55);

    // 2. Speed increase when pulled (progressive dynamic drag acceleration):
    // As pull velocity increases, the meter accelerates dynamically
    const instantaneousSpeed = Math.abs(rawDx) / dt; // px/ms
    let pullAccel = 1.0;
    if (instantaneousSpeed > 0.18) {
      // Non-linear acceleration as you pull faster
      pullAccel = 1.0 + Math.min(1.4, Math.pow(instantaneousSpeed - 0.18, 1.15) * 1.1);
    }

    const effectiveDx = rawDx * startRamp * pullAccel;
    el.scrollLeft -= effectiveDx;

    velocityHistory.current.push({ x: e.clientX, t: now });
    // Keep window of the last 100ms
    velocityHistory.current = velocityHistory.current.filter((p) => now - p.t <= 100);

    // Derived strictly from actual physical scroll position
    const liveN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
    if (liveN !== choicesCountRef.current) {
      choicesCountRef.current = liveN;
      setChoicesCount(liveN);
    }
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    const el = rulerContainerRef.current;
    if (!el) return;

    const history = velocityHistory.current;
    const now = performance.now();
    const recent = history.filter((p) => now - p.t <= 100);

    let vScroll = 0;
    if (recent.length >= 2) {
      const oldest = recent[0];
      const newest = recent[recent.length - 1];
      const dt = newest.t - oldest.t;
      const dx = newest.x - oldest.x;
      if (dt > 10) {
        // dx > 0 means pulled right -> tape moves right -> scrollLeft decreases
        vScroll = -dx / dt; // px per millisecond
      }
    }

    const speed = Math.abs(vScroll);

    // If released with fling speed, calculate projected destination and glide with gradual deceleration
    if (speed >= 0.15) {
      const pullDirection = Math.sign(vScroll);
      // Speed increase when pulled: faster flick projects amplified distance
      const tickThrow = Math.round(Math.pow(speed, 1.32) * 18);
      const targetN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, choicesCountRef.current + pullDirection * tickThrow));

      const targetScroll = (targetN - 1) * STEP_WIDTH;
      const startScroll = el.scrollLeft;
      const distance = targetScroll - startScroll;

      // Natural duration scaling
      const duration = Math.min(850, Math.max(260, Math.abs(distance) * 0.72 + 180));
      const startTime = performance.now();

      const glideStep = (time) => {
        const elapsed = time - startTime;
        const progress = Math.min(1, elapsed / duration);

        // Quartic ease-out (1 - (1 - progress)^4):
        // Starts with accelerated speed and gradually decreases speed smoothly to 0 right at the target
        const ease = 1 - Math.pow(1 - progress, 4);
        el.scrollLeft = startScroll + distance * ease;

        const liveN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
        if (liveN !== choicesCountRef.current) {
          choicesCountRef.current = liveN;
          setChoicesCount(liveN);
        }

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(glideStep);
        } else {
          el.scrollLeft = targetScroll;
          choicesCountRef.current = targetN;
          setChoicesCount(targetN);
          animFrameRef.current = null;
        }
      };

      animFrameRef.current = requestAnimationFrame(glideStep);
    } else {
      // Gentle release: smoothly ease into nearest tick with gradual deceleration
      const currentN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
      snapTo(currentN, 200);
    }
  };

  const handleRulerWheel = (e) => {
    const el = rulerContainerRef.current;
    if (!el) return;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (wheelSnapTimer.current) {
      clearTimeout(wheelSnapTimer.current);
    }

    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;

    el.scrollLeft += delta * 0.8;

    const liveN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
    if (liveN !== choicesCountRef.current) {
      choicesCountRef.current = liveN;
      setChoicesCount(liveN);
    }

    wheelSnapTimer.current = setTimeout(() => {
      const settleN = Math.max(1, Math.min(TOTAL_DIAL_ITEMS, Math.round(el.scrollLeft / STEP_WIDTH) + 1));
      snapTo(settleN, 180);
    }, 120);
  };

  return (
    <div
      className={theme === 'dark' ? 'dark-theme' : ''}
      style={{
        backgroundColor: 'var(--bg)',
        color: 'var(--ink)',
        fontFamily: 'var(--font-body)',
        minHeight: '100vh',
        overflowX: 'hidden',
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      {/* HERO SECTION */}
      <section style={{ maxWidth: '1160px', margin: '0 auto', padding: '64px 24px 72px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', fontSize: '13px', fontWeight: 600, marginBottom: '24px' }}>
          <Sparkles size={14} /> Sunday drops • 2 matches • 7 days to decide
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-headline)',
            fontWeight: 800,
            fontSize: 'clamp(2.5rem, 6vw, 4.25rem)',
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: 'var(--ink)',
            maxWidth: '920px',
            margin: '0 auto 24px',
          }}
        >
          Two people worth your time. <br />
          <span style={{ position: 'relative', display: 'inline-block' }}>
            Delivered every Sunday. Gone by next week.
            <span
              style={{
                position: 'absolute',
                bottom: '4px',
                left: 0,
                right: 0,
                height: '10px',
                backgroundColor: 'var(--lemon)',
                opacity: 0.5,
                zIndex: -1,
                borderRadius: '4px',
              }}
            />
          </span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1.05rem, 2vw, 1.25rem)',
            color: 'var(--muted)',
            lineHeight: 1.6,
            maxWidth: '700px',
            margin: '0 auto 36px',
          }}
        >
          Every Sunday, SparkDuo puts two handpicked people in front of you. You have seven days to pick one and make a plan. Then it resets. No guilt-swiping. No app addiction. Just two real shots at something.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '44px' }}>
          <button
            onClick={() => onOpenAuth(true)}
            style={{
              backgroundColor: 'var(--lemon)',
              color: '#10261E',
              border: 'none',
              borderRadius: 'var(--r-pill)',
              padding: '16px 34px',
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              fontSize: '17px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 8px 24px rgba(247, 226, 75, 0.4)',
              transition: 'transform 120ms ease',
            }}
          >
            Start fresh — create an account <ArrowRight size={18} />
          </button>

          <button
            onClick={onDemoLogin}
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-pill)',
              padding: '16px 26px',
              fontFamily: 'var(--font-body)',
              fontWeight: 500,
              fontSize: '16px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 150ms ease',
            }}
          >
            See it in action
          </button>
        </div>

        {/* 3 Trust Signals */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '28px',
            flexWrap: 'wrap',
            color: 'var(--muted)',
            fontSize: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} color="var(--partner)" /> 2 matches, every Sunday
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} color="var(--partner)" /> 7 days. No daily check-ins.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={16} color="var(--partner)" /> You see exactly why they were picked
          </div>
        </div>

        {/* 3. DYNAMIC RESPONSIVE DUO SHOWCASE (CLICK TO BRING FORWARD, ENLARGED MID CARD, MOBILE TILT TUNED) */}
        <div style={{ maxWidth: '840px', margin: '36px auto 0', position: 'relative', width: '100%', boxSizing: 'border-box' }}>

          {/* Switcher Pill Bar (Synced with topCard) */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px', padding: '0 16px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                width: '100%',
                maxWidth: '360px',
                padding: '4px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                gap: '4px',
                boxSizing: 'border-box',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setTopCard('maya');
                  setPreviewSelectedId('maya');
                  setPreviewPlanUnlocked(true);
                }}
                style={{
                  border: 'none',
                  padding: '7px 8px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: topCard === 'maya' ? 'var(--partner)' : 'transparent',
                  color: topCard === 'maya' ? '#FFFFFF' : 'var(--muted)',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  transition: 'all 160ms ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Coffee size={13} /> Maya
              </button>
              <button
                type="button"
                onClick={() => setTopCard('mid')}
                style={{
                  border: 'none',
                  padding: '7px 8px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: topCard === 'mid' ? 'var(--lemon)' : 'transparent',
                  color: topCard === 'mid' ? '#10261E' : 'var(--muted)',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  transition: 'all 160ms ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkles size={13} /> The Drop
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopCard('marcus');
                  setPreviewSelectedId('marcus');
                  setPreviewPlanUnlocked(true);
                }}
                style={{
                  border: 'none',
                  padding: '7px 8px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: topCard === 'marcus' ? 'var(--partner)' : 'transparent',
                  color: topCard === 'marcus' ? '#FFFFFF' : 'var(--muted)',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  transition: 'all 160ms ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Wine size={13} /> Marcus
              </button>
            </div>
          </div>

          {/* Duo Stage with perspective and responsive classes */}
          <div className="duo-stage">
            {/* ── LEFT CARD: Maya (Comes to top when clicked) ── */}
            <div
              tabIndex={0}
              role="button"
              aria-pressed={topCard === 'maya'}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.preventDefault();
                  setTopCard('maya');
                  setPreviewSelectedId('maya');
                  setPreviewPlanUnlocked(true);
                }
              }}
              onClick={() => {
                setTopCard('maya');
                setPreviewSelectedId('maya');
                setPreviewPlanUnlocked(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setTopCard('maya');
                  setPreviewSelectedId('maya');
                  setPreviewPlanUnlocked(true);
                }
              }}
              className={`duo-card-side duo-card-left ${topCard === 'maya' ? 'is-top' : ''}`}
              style={{
                zIndex: topCard === 'maya' ? 25 : topCard === 'mid' ? 4 : 2,
                border: previewSelectedId === 'maya' ? '2.5px solid var(--partner)' : '1px solid var(--border)',
                boxShadow: topCard === 'maya'
                  ? '0 24px 54px -10px rgba(31,95,74,0.38), -4px 8px 24px rgba(0,0,0,0.12)'
                  : '-6px 12px 28px -6px rgba(31,26,18,0.12)',
              }}
            >
              {/* Top Banner Cover */}
              <div
                style={{
                  height: '105px',
                  background: 'linear-gradient(135deg, #DE7C5A 0%, #C8613C 50%, #8A3E26 100%)',
                  padding: '10px 12px',
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'rgba(255,255,255,0.22)',
                    color: '#FFFFFF',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Candidate A
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: '#FFFFFF',
                    color: '#8A3E26',
                  }}
                >
                  96% Match
                </span>
              </div>

              {/* Avatar overlapping banner */}
              <div style={{ padding: '0 14px', marginTop: '-24px', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--partner)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-headline)',
                      fontWeight: 800,
                      fontSize: '18px',
                      border: '3px solid var(--surface)',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
                    }}
                  >
                    M
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px', paddingBottom: '3px' }}>
                    <MapPin size={12} color="var(--partner)" /> Wicker Park
                  </span>
                </div>
              </div>

              {/* Name & Occupation */}
              <div style={{ padding: '5px 14px 2px' }}>
                <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '16px', margin: 0, color: 'var(--ink)' }}>
                  Maya Lin, 26
                </h3>
                <p style={{ margin: '1px 0 0', color: 'var(--muted)', fontSize: '11px', fontWeight: 500 }}>
                  Architectural Designer
                </p>
              </div>

              {/* Short Info For Date Selection */}
              <div style={{ padding: '6px 14px', display: 'flex', flexDirection: 'column', gap: '7px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Coffee size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>First Date: </span>
                    <span style={{ color: 'var(--muted)' }}>Matcha & Pottery</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Calendar size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>Available: </span>
                    <span style={{ color: 'var(--muted)' }}>Saturday 3 PM</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Sparkles size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>Vibe: </span>
                    <span style={{ color: 'var(--muted)' }}>Unhurried food</span>
                  </div>
                </div>
              </div>

              {/* Action Button at bottom */}
              <div style={{ padding: '8px 14px 12px' }}>
                <div
                  style={{
                    width: '100%',
                    padding: '7px 0',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: previewSelectedId === 'maya' ? 'var(--partner)' : 'var(--tint)',
                    color: previewSelectedId === 'maya' ? '#FFFFFF' : 'var(--ink)',
                    fontSize: '11px',
                    fontWeight: 700,
                    textAlign: 'center',
                    transition: 'all 140ms ease',
                  }}
                >
                  {previewSelectedId === 'maya' ? '✓ Selected for Saturday' : 'Select Maya'}
                </div>
              </div>
            </div>

            {/* ── RIGHT CARD: Marcus (Comes to top when clicked) ── */}
            <div
              tabIndex={0}
              role="button"
              aria-pressed={topCard === 'marcus'}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.preventDefault();
                  setTopCard('marcus');
                  setPreviewSelectedId('marcus');
                  setPreviewPlanUnlocked(true);
                }
              }}
              onClick={() => {
                setTopCard('marcus');
                setPreviewSelectedId('marcus');
                setPreviewPlanUnlocked(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setTopCard('marcus');
                  setPreviewSelectedId('marcus');
                  setPreviewPlanUnlocked(true);
                }
              }}
              className={`duo-card-side duo-card-right ${topCard === 'marcus' ? 'is-top' : ''}`}
              style={{
                zIndex: topCard === 'marcus' ? 25 : topCard === 'mid' ? 4 : 2,
                border: previewSelectedId === 'marcus' ? '2.5px solid var(--partner)' : '1px solid var(--border)',
                boxShadow: topCard === 'marcus'
                  ? '0 24px 54px -10px rgba(31,95,74,0.38), 4px 8px 24px rgba(0,0,0,0.12)'
                  : '6px 12px 28px -6px rgba(31,26,18,0.12)',
              }}
            >
              {/* Top Banner Cover */}
              <div
                style={{
                  height: '105px',
                  background: 'linear-gradient(135deg, #2D5F4D 0%, #1D4336 50%, #112B22 100%)',
                  padding: '10px 12px',
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'rgba(255,255,255,0.22)',
                    color: '#FFFFFF',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Candidate B
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: '#FFFFFF',
                    color: '#1D4336',
                  }}
                >
                  92% Match
                </span>
              </div>

              {/* Avatar overlapping banner */}
              <div style={{ padding: '0 14px', marginTop: '-24px', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      backgroundColor: '#5C4A00',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-headline)',
                      fontWeight: 800,
                      fontSize: '18px',
                      border: '3px solid var(--surface)',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
                    }}
                  >
                    M
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px', paddingBottom: '3px' }}>
                    <MapPin size={12} color="var(--partner)" /> Logan Square
                  </span>
                </div>
              </div>

              {/* Name & Occupation */}
              <div style={{ padding: '5px 14px 2px' }}>
                <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '16px', margin: 0, color: 'var(--ink)' }}>
                  Marcus Thorne, 29
                </h3>
                <p style={{ margin: '1px 0 0', color: 'var(--muted)', fontSize: '11px', fontWeight: 500 }}>
                  Landscape Ecologist
                </p>
              </div>

              {/* Short Info For Date Selection */}
              <div style={{ padding: '6px 14px', display: 'flex', flexDirection: 'column', gap: '7px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Wine size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>First Date: </span>
                    <span style={{ color: 'var(--muted)' }}>Natural Wine & Jazz</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Calendar size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>Available: </span>
                    <span style={{ color: 'var(--muted)' }}>Friday 7:30 PM</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: 'var(--ink)' }}>
                  <Sparkles size={13} color="var(--partner)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>Vibe: </span>
                    <span style={{ color: 'var(--muted)' }}>Outdoor & honest</span>
                  </div>
                </div>
              </div>

              {/* Action Button at bottom */}
              <div style={{ padding: '8px 14px 12px' }}>
                <div
                  style={{
                    width: '100%',
                    padding: '7px 0',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: previewSelectedId === 'marcus' ? 'var(--partner)' : 'var(--tint)',
                    color: previewSelectedId === 'marcus' ? '#FFFFFF' : 'var(--ink)',
                    fontSize: '11px',
                    fontWeight: 700,
                    textAlign: 'center',
                    transition: 'all 140ms ease',
                  }}
                >
                  {previewSelectedId === 'marcus' ? '✓ Selected for Friday' : 'Select Marcus'}
                </div>
              </div>
            </div>

            {/* ── CENTER CARD: The Weekly Duo Promise (NOTICEABLY LARGER, COMES TO TOP ON CLICK) ── */}
            <div
              tabIndex={0}
              role="button"
              aria-pressed={topCard === 'mid'}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  const isInteractive = e.target.closest('button, [role="button"], [data-stamp="true"]');
                  if (!isInteractive || isInteractive === e.currentTarget) {
                    e.preventDefault();
                    setTopCard('mid');
                  }
                }
              }}
              onClick={() => setTopCard('mid')}
              className={`duo-card-mid ${topCard === 'mid' ? 'is-top' : ''}`}
              style={{
                zIndex: topCard === 'mid' ? 20 : 6,
                border: '1.5px solid var(--border)',
                boxShadow: topCard === 'mid'
                  ? '0 28px 64px -10px rgba(31,26,18,0.26), 0 0 1px 1px rgba(31,26,18,0.08)'
                  : '0 14px 34px -8px rgba(31,26,18,0.14)',
                padding: '20px 18px',
              }}
            >
              {/* Top tag + progress indicator matching reference design */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 10px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'var(--lemon)',
                    color: '#10261E',
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  <Sparkles size={11} /> 7-DAY DROP
                </div>
                {/* Visual dashes matching reference image */}
                <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                  <div style={{ width: '14px', height: '3px', borderRadius: '2px', backgroundColor: 'var(--partner)' }} />
                  <div style={{ width: '4px', height: '3px', borderRadius: '2px', backgroundColor: 'var(--border)' }} />
                  <div style={{ width: '4px', height: '3px', borderRadius: '2px', backgroundColor: 'var(--border)' }} />
                </div>
              </div>

              {/* Main Headline */}
              <div>
                <p style={{ margin: '0 0 3px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>
                  The N=2 Standard
                </p>
                <h3
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 800,
                    fontSize: 'clamp(20px, 4.8vw, 23px)',
                    lineHeight: 1.18,
                    margin: 0,
                    color: 'var(--ink)',
                  }}
                >
                  Your two.
                  <br />
                  <span style={{ color: 'var(--partner)' }}>Pick one.</span>
                </h3>
                <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: '11.5px', lineHeight: 1.5 }}>
                  One week. One date. That's the whole idea.
                </p>
              </div>

              {/* 3 mini stamp cards matching reference image */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '5px',
                  padding: '6px',
                  backgroundColor: 'var(--tint)',
                  borderRadius: '14px',
                }}
              >
                <div
                  data-stamp="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setTopCard('maya');
                    setPreviewSelectedId('maya');
                    setPreviewPlanUnlocked(true);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTopCard('maya');
                    setPreviewSelectedId('maya');
                    setPreviewPlanUnlocked(true);
                  }}
                  style={{
                    backgroundColor: previewSelectedId === 'maya' ? 'var(--partner)' : 'var(--surface)',
                    color: previewSelectedId === 'maya' ? '#FFFFFF' : 'var(--ink)',
                    borderRadius: '10px',
                    padding: '8px 4px',
                    cursor: 'pointer',
                    transition: 'all 140ms ease',
                  }}
                >
                  <div style={{ fontSize: '9px', opacity: 0.7 }}>DROP 1</div>
                  <div style={{ fontSize: '11.5px', fontWeight: 800 }}>Maya</div>
                </div>
                <div
                  style={{
                    backgroundColor: 'transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--muted)',
                  }}
                >
                  <div style={{ fontSize: '9px', fontWeight: 700 }}>OR</div>
                  <Scale size={13} />
                </div>
                <div
                  data-stamp="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setTopCard('marcus');
                    setPreviewSelectedId('marcus');
                    setPreviewPlanUnlocked(true);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTopCard('marcus');
                    setPreviewSelectedId('marcus');
                    setPreviewPlanUnlocked(true);
                  }}
                  style={{
                    backgroundColor: previewSelectedId === 'marcus' ? 'var(--partner)' : 'var(--surface)',
                    color: previewSelectedId === 'marcus' ? '#FFFFFF' : 'var(--ink)',
                    borderRadius: '10px',
                    padding: '8px 4px',
                    cursor: 'pointer',
                    transition: 'all 140ms ease',
                  }}
                >
                  <div style={{ fontSize: '9px', opacity: 0.7 }}>DROP 2</div>
                  <div style={{ fontSize: '11.5px', fontWeight: 800 }}>Marcus</div>
                </div>
              </div>

              {/* Dynamic Status / Interactive guidance */}
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: previewPlanUnlocked ? 'var(--partner)' : 'var(--muted)',
                  backgroundColor: previewPlanUnlocked ? 'var(--lemon-tint)' : 'transparent',
                  padding: previewPlanUnlocked ? '6px 8px' : '0',
                  borderRadius: '8px',
                  transition: 'all 180ms ease',
                }}
              >
                {previewSelectedId === 'maya'
                  ? '✨ Maya — Saturday matcha locked in'
                  : previewSelectedId === 'marcus'
                    ? '✨ Marcus — Friday jazz locked in'
                    : 'Tap a card to bring it forward'}
              </div>

              {/* Bottom Countdown & Primary CTA */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '8px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Clock size={12} /> Resets in 6d 22h
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAuth(true);
                  }}
                  style={{
                    width: '100%',
                    padding: '12px 0',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'var(--lemon)',
                    color: '#10261E',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(247, 226, 75, 0.4)',
                    transition: 'transform 120ms ease',
                  }}
                >
                  Claim My Sunday Drop →
                </button>
              </div>
            </div>
          </div>

          {/* Unlocked Confirmation Banner */}
          {previewPlanUnlocked && (
            <div
              style={{
                marginTop: '16px',
                padding: '12px 18px',
                backgroundColor: 'var(--burg-tint)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                border: '1px solid rgba(122,31,54,0.18)',
                maxWidth: '560px',
                margin: '16px auto 0',
                boxShadow: '0 8px 24px rgba(122,31,54,0.08)',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--burg)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                <Check size={14} />
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={{ fontSize: '13px', color: 'var(--burg-text)', fontWeight: 700 }}>
                  {previewSelectedId === 'maya' ? 'Maya Lin' : 'Marcus Thorne'} is your pick for this week.
                </div>
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                  No daily nudges. Send a message when you're ready.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth(true)}
                style={{
                  padding: '7px 15px',
                  backgroundColor: 'var(--burg)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 'var(--r-pill)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                Get my Duo →
              </button>
            </div>
          )}
        </div>
      </section>
      {/* 4. THE CORE PROBLEM WITH TRADITIONAL DATING APPS */}
      <section id="problem" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 56px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>
              Why It's Broken
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              The swipe economy was never built to find you love.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              It was built to sell subscriptions. Your unresolved loneliness is the product — and they know it.
            </p>
          </div>

          <div className="bento-grid-container">
            {/* Bento Card 1: Feature Hero (Span 7) */}
            <div
              className="bento-card bento-span-7"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                backgroundColor: 'var(--surface)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={22} />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                  A Broken Market
                </span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '22px', margin: 0, color: 'var(--ink)' }}>
                Nobody wins in a lopsided system
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                <strong>For women:</strong> An inbox full of strangers you never asked to hear from. Overwhelming by design.
              </p>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                <strong>For men:</strong> Hundreds of likes disappear into silence. The only fix the app offers is to pay more. Everyone loses — except the app.
              </p>
            </div>

            {/* Bento Card 2: High-Impact Stat / Retention Trap (Span 5) */}
            <div
              className="bento-card bento-span-5"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                backgroundColor: 'var(--surface)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--burg-tint)', color: 'var(--burg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Flame size={22} color="var(--burg)" />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--burg-tint)', color: 'var(--burg)' }}>
                  Conflict of Interest
                </span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '22px', margin: 0, color: 'var(--ink)' }}>
                They profit when you stay single
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Every successful match walks two subscribers out the door. That's not a business model that wants you to succeed.
              </p>
              <p style={{ fontSize: '14px', color: 'var(--burg)', fontWeight: 600, margin: 0, padding: '8px 12px', backgroundColor: 'var(--burg-tint)', borderRadius: '12px' }}>
                Your loneliness is a retention strategy.
              </p>
            </div>

            {/* Bento Card 3: Panoramic Wide (Span 12) */}
            <div
              className="bento-card bento-span-12"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '24px',
                alignItems: 'center',
                backgroundColor: 'var(--tint)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--surface)', color: 'var(--tag-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                  <AlertCircle size={22} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '22px', margin: '0 0 10px', color: 'var(--ink)' }}>
                  When everyone is a maybe, no one is a yes
                </h3>
                <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                  200 archived matches means 200 people who felt replaceable. You stop investing — why bother when the next one is a swipe away?
                </p>
              </div>
              <div style={{ padding: '20px', backgroundColor: 'var(--surface)', borderRadius: '16px', border: '1px solid var(--border)' }}>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)', margin: '0 0 8px' }}>
                  How SparkDuo fixes it:
                </p>
                <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                  Two introductions per week forces a real decision. Each person gets your full attention — not a half-second glance before the next card loads.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE SCIENCE: THE PARADOX OF CHOICE INTERACTIVE SIMULATOR */}
      <section id="paradox" className="paradox-section">
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div className="paradox-header">
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
              The Research
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              Less choice isn't a limitation. It's the design.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              Barry Schwartz proved it decades ago: too few options feel coercive, too many cause paralysis. Two is the only number where you feel free <em>and</em> focused.
            </p>
          </div>

          {/* Scientific Choice Simulator Grid */}
          <div className="paradox-grid">
            {/* ── LEFT: The Physical Ruler Picker Instrument (Anti-AI-Slop, Consistent Font Spacing) ── */}
            <div className="ruler-instrument-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                {/* Header: CHOICE DIAL centered at the top */}
                <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#A39985', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Choice Dial
                  </span>
                </div>

                <p className="ruler-card-prompt" style={{ fontSize: '15px', fontWeight: 600, color: '#D9CFB6', margin: '0 0 16px', letterSpacing: '0.01em', textAlign: 'center' }}>
                  Drag to feel the difference
                </p>

                {/* Big Number with dynamic brand & tier colors */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: '0 0 16px' }}>
                  <div
                    className="ruler-number-box"
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '6px 28px',
                      borderRadius: '18px',
                      border: `1.5px solid ${choicesCount === 2 ? '#1EAE7A' : currentTheme.accent}`,
                      backgroundColor: choicesCount === 2 ? 'rgba(30,174,122,0.06)' : 'rgba(255,255,255,0.03)',
                      boxShadow: choicesCount === 2 ? '0 0 24px rgba(30,174,122,0.25)' : 'none',
                      transition: 'all 240ms ease',
                    }}
                  >
                    <span
                      className="font-tabular"
                      style={{
                        fontFamily: choicesCount === 52 ? 'sans-serif' : 'var(--font-headline)',
                        fontWeight: 900,
                        fontSize: choicesCount === 52 ? 'clamp(3.8rem, 8vw, 5.2rem)' : choicesCount === 51 ? 'clamp(3rem, 6vw, 4.2rem)' : 'clamp(3.5rem, 7vw, 4.8rem)',
                        lineHeight: 1,
                        color: currentTheme.accent,
                        transition: 'color 240ms ease',
                        userSelect: 'none',
                        minWidth: '2ch',
                        textAlign: 'center',
                        display: 'inline-block',
                      }}
                    >
                      {choicesCount === 52 ? '∞' : choicesCount === 51 ? '50+' : choicesCount}
                    </span>
                  </div>
                  <span
                    className="ruler-number-subtitle"
                    style={{
                      fontSize: '14px',
                      color: currentTheme.accent,
                      marginTop: '8px',
                      fontWeight: 600,
                      letterSpacing: '0.02em',
                      transition: 'color 200ms ease',
                      textAlign: 'center',
                    }}
                  >
                    {currentTheme.label}
                  </span>
                </div>

                {/* ── Tape Measure Dial: Selected number in center, buffer of 5 on either side, blurred & vanished at edges ── */}
                <div
                  className="dial-tape-wrapper"
                  style={{
                    position: 'relative',
                    margin: '16px 0 14px',
                    height: '62px',
                    overflow: 'hidden',
                    borderRadius: '14px',
                    backgroundColor: 'rgba(255, 255, 255, 0.02)',
                    boxShadow: 'inset 0 0 12px rgba(0, 0, 0, 0.4)',
                    maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 10%, black 24%, black 76%, rgba(0,0,0,0.3) 90%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 10%, black 24%, black 76%, rgba(0,0,0,0.3) 90%, transparent 100%)',
                  }}
                >
                  {/* Fixed Center Indicator Needle */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '2.5px',
                      height: '30px',
                      backgroundColor: currentTheme.accent,
                      borderRadius: '2px',
                      boxShadow: `0 0 12px ${currentTheme.glow}`,
                      zIndex: 6,
                      pointerEvents: 'none',
                      transition: 'background-color 200ms ease, box-shadow 200ms ease',
                    }}
                  />

                  {/* Left Edge Vignette & Blur Fade (vanishes numbers beyond buffer of 5) */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: '44px',
                      background: 'linear-gradient(to right, #12110E 40%, rgba(18, 17, 14, 0.8) 70%, transparent 100%)',
                      backdropFilter: 'blur(3px)',
                      WebkitBackdropFilter: 'blur(3px)',
                      pointerEvents: 'none',
                      zIndex: 4,
                    }}
                  />

                  {/* Right Edge Vignette & Blur Fade (vanishes numbers beyond buffer of 5) */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      right: 0,
                      width: '44px',
                      background: 'linear-gradient(to left, #12110E 40%, rgba(18, 17, 14, 0.8) 70%, transparent 100%)',
                      backdropFilter: 'blur(3px)',
                      WebkitBackdropFilter: 'blur(3px)',
                      pointerEvents: 'none',
                      zIndex: 4,
                    }}
                  />

                  {/* Horizontally Scrollable Ruler Track with Apple-grade Physics & Momentum */}
                  <div
                    ref={rulerContainerRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onWheel={handleRulerWheel}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      overflowX: 'auto',
                      scrollbarWidth: 'none',
                      msOverflowStyle: 'none',
                      cursor: isDragging ? 'grabbing' : 'grab',
                      userSelect: 'none',
                      touchAction: 'pan-y',
                      paddingLeft: `${Math.max(0, rulerContainerWidth / 2 - STEP_WIDTH / 2)}px`,
                      paddingRight: `${Math.max(0, rulerContainerWidth / 2 - STEP_WIDTH / 2)}px`,
                      height: '100%',
                      WebkitOverflowScrolling: 'touch',
                    }}
                  >
                    {DIAL_ITEMS.map((item) => {
                      const isSelected = item.id === choicesCount;
                      const diff = Math.abs(item.id - choicesCount);
                      const isBuffer = diff <= 5;
                      const opacity = isSelected ? 1 : diff <= 3 ? 0.88 : diff <= 5 ? 0.42 : 0;
                      const blurAmount = diff > 4 ? `${(diff - 4) * 1.5}px` : '0px';

                      return (
                        <div
                          key={item.id}
                          onClick={() => snapTo(item.id)}
                          style={{
                            flex: `0 0 ${STEP_WIDTH}px`,
                            width: `${STEP_WIDTH}px`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            cursor: 'pointer',
                            opacity,
                            filter: diff > 4 ? `blur(${blurAmount})` : 'none',
                            pointerEvents: diff > 5 ? 'none' : 'auto',
                            transition: 'opacity 160ms ease, filter 160ms ease',
                          }}
                        >
                          {/* Tick mark */}
                          <div
                            style={{
                              width: isSelected ? '2.5px' : item.id === 2 ? '2px' : item.id % 5 === 0 ? '1.5px' : '1px',
                              height: isSelected ? '24px' : item.id === 2 ? '18px' : item.id % 5 === 0 ? '15px' : '10px',
                              backgroundColor: isSelected
                                ? currentTheme.accent
                                : item.id === 2
                                  ? 'rgba(30, 174, 122, 0.7)'
                                  : isBuffer
                                    ? 'rgba(255,255,255,0.45)'
                                    : 'rgba(255,255,255,0.15)',
                              borderRadius: '1px',
                              marginBottom: '4px',
                              boxShadow: isSelected ? `0 0 8px ${currentTheme.glow}` : item.id === 2 ? '0 0 6px rgba(30,174,122,0.4)' : 'none',
                              transition: 'all 120ms ease',
                            }}
                          />
                          {/* Number text */}
                          <span
                            className="font-tabular"
                            style={{
                              fontSize: isSelected
                                ? (item.isInfinity ? '18px' : '14px')
                                : isBuffer
                                  ? (item.isInfinity ? '15px' : '12px')
                                  : '10px',
                              fontWeight: isSelected ? 800 : isBuffer ? 600 : 400,
                              color: isSelected
                                ? currentTheme.accent
                                : item.id === 2
                                  ? '#1EAE7A'
                                  : isBuffer
                                    ? '#D9CFB6'
                                    : '#666053',
                              transform: isSelected ? 'scale(1.15)' : 'scale(1)',
                              letterSpacing: item.isDots ? '1px' : 'normal',
                              lineHeight: 1,
                              transition: 'all 120ms ease',
                            }}
                          >
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Steppers centered at the bottom */}
              <div
                className="ruler-steppers-wrap"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '16px',
                  marginTop: '16px',
                }}
              >
                <button
                  className="ruler-stepper-btn"
                  onClick={() => snapTo(choicesCountRef.current - 1)}
                  disabled={choicesCount <= 1}
                  aria-label="Decrease choices"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: choicesCount <= 1 ? 'rgba(255,255,255,0.2)' : '#F4EFE2',
                    fontSize: '20px',
                    lineHeight: '1',
                    cursor: choicesCount <= 1 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 400,
                    transition: 'all 120ms ease',
                  }}
                >
                  −
                </button>
                <span
                  className="font-tabular ruler-count-label"
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 700,
                    fontSize: '15px',
                    color: currentTheme.accent,
                    letterSpacing: '0.04em',
                    minWidth: '70px',
                    textAlign: 'center',
                    transition: 'color 200ms ease',
                  }}
                >
                  N = {choicesCount === 52 ? '∞' : choicesCount === 51 ? '50+' : choicesCount}
                </span>
                <button
                  className="ruler-stepper-btn"
                  onClick={() => snapTo(choicesCountRef.current + 1)}
                  disabled={choicesCount >= TOTAL_DIAL_ITEMS}
                  aria-label="Increase choices"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: choicesCount >= TOTAL_DIAL_ITEMS ? 'rgba(255,255,255,0.2)' : '#F4EFE2',
                    fontSize: '20px',
                    lineHeight: '1',
                    cursor: choicesCount >= TOTAL_DIAL_ITEMS ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 400,
                    transition: 'all 120ms ease',
                  }}
                >
                  +
                </button>
              </div>
            </div>

            {/* ── RIGHT: Scientific Breakdown & Tabular Live Metrics ── */}
            <div className="paradox-info-card">
              <div>
                {/* Status Badge */}
                <div
                  className="paradox-info-badge"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 14px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: currentTheme.badgeBg,
                    color: currentTheme.badgeText,
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    marginBottom: '14px',
                    transition: 'all 200ms ease',
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: 'currentColor',
                      display: 'inline-block',
                    }}
                  />
                  {currentTheme.status}
                </div>

                <h3
                  className="paradox-info-heading"
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 800,
                    fontSize: 'clamp(1.25rem, 2.5vw, 1.55rem)',
                    color: 'var(--ink)',
                    margin: '0 0 10px',
                    lineHeight: 1.25,
                  }}
                >
                  {currentTheme.heading}
                </h3>

                <p className="paradox-info-desc" style={{ fontSize: '14.5px', color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 20px' }}>
                  {currentTheme.desc}
                </p>

                {/* Live Scientific Metrics with Clean Tabular Numerals (Even Sizing Across All 3 Boxes) */}
                <div className="paradox-metrics-grid">
                  {[
                    { label: 'Satisfaction', value: currentTheme.satisfaction, good: currentTheme.satisfaction > 65, note: 'Discernment' },
                    { label: 'Decision Fatigue', value: currentTheme.fatigue, good: currentTheme.fatigue < 40, note: 'Attention burn' },
                    { label: 'Buyer\'s Regret', value: currentTheme.regret, good: currentTheme.regret < 35, note: 'FOMO level' },
                  ].map(({ label, value, good, note }) => (
                    <div
                      key={label}
                      className="paradox-metric-pill"
                    >
                      <span className="paradox-metric-label">
                        {label}
                      </span>
                      <span
                        className="font-tabular paradox-metric-value"
                        style={{
                          color: good ? '#1EAE7A' : currentTheme.accent,
                          transition: 'color 250ms ease',
                        }}
                      >
                        {value}%
                      </span>
                      <div className="paradox-metric-bar">
                        <div
                          style={{
                            width: `${value}%`,
                            height: '100%',
                            backgroundColor: good ? '#1EAE7A' : currentTheme.accent,
                            transition: 'width 280ms ease, background-color 200ms ease',
                            borderRadius: '2px',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Research Bottom Quote */}
              <div
                className="paradox-info-footnote"
                style={{
                  marginTop: '22px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border)',
                  fontSize: '12.5px',
                  color: 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Scale size={15} color="var(--partner)" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Schwartz&apos;s Paradox of Choice:</strong> N=2 is the only point where personal agency and clear decision-making coexist.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* 6. THE 1-WEEK CALM RHYTHM (Point 5: No everyday phone distraction) */}
      <section id="weekly-cycle" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 56px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
              The Cadence
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              Your dates are planned. Your phone stays in your pocket.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              No push notifications asking why you haven't replied. No matches disappearing at midnight. Just one Sunday drop, one week to act, then reset.
            </p>
          </div>

          <div className="bento-grid-container">
            {/* Reason 1 - Bento Span 4 */}
            <div className="bento-card bento-span-4" style={{ backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Calendar size={20} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Sundays are your signal
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Your Duo arrives once a week. That's the only ping you'll get. Stop checking — there's nothing there until Sunday.
              </p>
            </div>

            {/* Reason 2 - Bento Span 4 */}
            <div className="bento-card bento-span-4" style={{ backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Clock size={20} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Real conversations take real time
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                A week is enough to get past "hey" — to voice notes, real questions, and an actual plan to meet.
              </p>
            </div>

            {/* Reason 3 - Bento Span 4 */}
            <div className="bento-card bento-span-4" style={{ backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--burg)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Coffee size={20} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Weekend timing, by design
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Drop Sunday. Connect midweek. Make a plan by Friday. Meet on Saturday. The cycle fits life — not the other way around.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. COMPARISON MATRIX — TRADITIONAL APPS VS SPARKDUO */}
      <section style={{ borderTop: '1px solid var(--border)', padding: '96px 24px', backgroundColor: 'var(--bg)' }}>
        <div style={{ maxWidth: '860px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '52px' }}>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 500,
                fontSize: 'clamp(2rem, 4vw, 2.75rem)',
                color: 'var(--ink)',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
                margin: '0 0 14px',
              }}
            >
              Go from <strong style={{ fontWeight: 800 }}>invisible</strong> to <strong style={{ fontWeight: 800 }}>unmissable</strong>
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 'clamp(15px, 1.6vw, 17px)', margin: 0, lineHeight: 1.5 }}>
              You are an exceptional person, your dating life should reflect that.
            </p>
          </div>

          {/* Comparison Container (Matching elevated card style) */}
          <div
            style={{
              backgroundColor: theme === 'dark' ? 'rgba(34, 30, 22, 0.45)' : '#F6F5F1',
              border: '1px solid var(--border)',
              borderRadius: '28px',
              padding: '12px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '12px',
              alignItems: 'stretch',
            }}
          >
            {/* Left Elevated Card: SparkDuo */}
            <div
              style={{
                backgroundColor: 'var(--surface)',
                borderRadius: '22px',
                padding: 'clamp(24px, 3.5vw, 36px)',
                boxShadow: theme === 'dark'
                  ? '0 18px 36px -10px rgba(0, 0, 0, 0.5)'
                  : '0 20px 45px -12px rgba(31, 26, 18, 0.12), 0 2px 10px rgba(31, 26, 18, 0.04)',
                border: theme === 'dark' ? '1px solid var(--border)' : '1px solid rgba(0, 0, 0, 0.05)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Header */}
              <div
                style={{
                  textAlign: 'center',
                  minHeight: '48px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingBottom: '16px',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 800,
                    fontSize: '1.35rem',
                    color: 'var(--ink)',
                    letterSpacing: '-0.01em',
                  }}
                >
                  SparkDuo
                </span>
              </div>

              {/* Rows */}
              {[
                { content: <>Delivered in <strong>2 drops every Sunday</strong></> },
                { content: <><strong>100% mutual focus</strong> (1 week to decide)</> },
                { content: <><strong>Zero daily distractions</strong> or pings</> },
                { content: <><strong>Built-in date planning</strong> (time & venue)</> },
                { content: <><strong>Success means leaving</strong> the app</> },
              ].map((row, idx, arr) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    minHeight: '52px',
                    padding: '12px 0',
                    borderBottom: idx === arr.length - 1 ? 'none' : '1px solid var(--border)',
                    fontSize: '15px',
                    lineHeight: 1.4,
                    color: 'var(--ink)',
                  }}
                >
                  <Check size={18} strokeWidth={2.8} color="#16A34A" style={{ flexShrink: 0 }} />
                  <span>{row.content}</span>
                </div>
              ))}
            </div>

            {/* Right Flat Panel: Traditional Apps */}
            <div
              style={{
                borderRadius: '22px',
                padding: 'clamp(24px, 3.5vw, 36px)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Header */}
              <div
                style={{
                  textAlign: 'center',
                  minHeight: '48px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingBottom: '16px',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 600,
                    fontSize: '1.3rem',
                    color: 'var(--muted)',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Traditional Apps
                </span>
              </div>

              {/* Rows */}
              {[
                { content: 'Delivered in 100+ endless swipes daily' },
                { content: 'Competing with 90+ distracted chats' },
                { content: 'Constant daily addictive push pings' },
                { content: 'Endless small talk, meet almost never' },
                { content: 'Pay-to-play boosts & loneliness profit' },
              ].map((row, idx, arr) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    minHeight: '52px',
                    padding: '12px 0',
                    borderBottom: idx === arr.length - 1 ? 'none' : '1px solid var(--border)',
                    fontSize: '15px',
                    lineHeight: 1.4,
                    color: 'var(--muted)',
                  }}
                >
                  <X size={18} strokeWidth={2.6} color="#DC2626" style={{ flexShrink: 0 }} />
                  <span>{row.content}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. OUR ANTI-ALGORITHM MANIFESTO */}
      <section id="manifesto" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
            Our Belief
          </span>
          <h2
            style={{
              fontFamily: 'var(--font-headline)',
              fontWeight: 800,
              fontSize: 'clamp(2rem, 4vw, 2.75rem)',
              lineHeight: 1.15,
              margin: '14px 0 24px',
              color: 'var(--ink)',
            }}
          >
            You deserve a date — not a habit.
          </h2>

          <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '18px', color: 'var(--muted)', fontSize: '17px', lineHeight: 1.7 }}>
            <p>
              We didn't build another app for loneliness to thrive in. We built something with a hard stop — two people, one week, a real chance.
            </p>
            <p>
              No boosts. No superlikes. No algorithm deciding you're worth seeing today. Every person on SparkDuo gets the same window and the same two shots.
            </p>
            <p>
              <strong>If it's meant to happen, it needs room to breathe — not 90 other options competing for your attention.</strong>
            </p>
          </div>

          <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={() => onOpenAuth(true)}
              style={{
                backgroundColor: 'var(--lemon)',
                color: '#10261E',
                border: 'none',
                borderRadius: 'var(--r-pill)',
                padding: '16px 36px',
                fontWeight: 600,
                fontSize: '17px',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(247, 226, 75, 0.4)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              Get my first Duo <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
