import React, { useState } from 'react';
import { api } from '../../services/api';
import { Sparkles, ArrowRight, ArrowLeft, Check, Coffee, Compass, Heart, Shield } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function OnboardingWizard({ onComplete }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: 'John Doe',
    age: 28,
    profession: 'Architectural Photographer & Visual Strategist',
    location: 'Chicago, IL',
    anchor: 'creative_autonomy',
    conflict: 'direct_discussion',
    weekend: 'slow_morning',
    intentTier4: 'serious_connection',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const finishOnboarding = async () => {
    try {
      setSubmitting(true);
      await api.submitOnboarding(formData);
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F7E24B', '#1F5F4A', '#7A1F36'],
      });
      if (onComplete) onComplete();
    } catch (err) {
      console.error('Failed to submit onboarding:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: '640px',
        margin: '40px auto',
        padding: '36px 28px',
        backgroundColor: 'var(--surface)',
        borderRadius: 'var(--r-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Progress Indicator */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
            Tier {step} of 4: Intentional Anchors
          </span>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--chip-text)' }}>
            {Math.round((step / 4) * 100)}%
          </span>
        </div>
        <div style={{ height: '6px', width: '100%', backgroundColor: 'var(--tint)', borderRadius: 'var(--r-pill)', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${(step / 4) * 100}%`,
              backgroundColor: 'var(--lemon)',
              borderRadius: 'var(--r-pill)',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>

      {/* Step 1: Basic Identity */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.8rem', color: 'var(--ink)', margin: 0 }}>
              Your Intentional Identity
            </h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '4px' }}>
              We keep bios unhurried, thoughtful, and authentic.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.92rem',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                  Age
                </label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--tint)',
                    color: 'var(--ink)',
                    fontSize: '0.92rem',
                    outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--tint)',
                    color: 'var(--ink)',
                    fontSize: '0.92rem',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Profession & Craft
              </label>
              <input
                type="text"
                value={formData.profession}
                onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.92rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Weekend Rhythm */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.8rem', color: 'var(--ink)', margin: 0 }}>
              Weekend Energy Rhythm
            </h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '4px' }}>
              How do you recharge your cognitive battery when Saturday arrives?
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { id: 'slow_morning', title: 'Slow Mornings & Sensory Craft', desc: 'Single-origin pour-overs, vinyl records, book reading, and sourdough or clay projects.' },
              { id: 'active_nature', title: 'Early Riser & Nature Exploration', desc: 'Trail running, gravel cycling, alpine hiking, or sunrise paddling.' },
              { id: 'social_evenings', title: 'Indie Culture & Social Gathering', desc: 'Live indie jazz, gallery openings, and intimate dinner conversations with close friends.' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => setFormData({ ...formData, weekend: opt.id })}
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  border: formData.weekend === opt.id ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  backgroundColor: formData.weekend === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink)' }}>
                  {opt.title}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Conflict Philosophy */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.8rem', color: 'var(--ink)', margin: 0 }}>
              Conflict & Vulnerability
            </h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '4px' }}>
              When a disagreement emerges, what emotional pacing feels safest?
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { id: 'direct_discussion', title: 'Direct Same-Day Resolution', desc: 'Discuss vulnerabilities openly before going to bed. Saves guesswork and lingering anxiety.' },
              { id: 'space_then_talk', title: 'Calm Space to Reflect First', desc: 'Take a few hours of quiet composure to regulate emotions before a tender, constructive conversation.' },
              { id: 'practical_action', title: 'Action-Oriented Solutions', desc: 'Focus quickly on tangible compromises and concrete steps forward rather than re-litigating feelings.' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => setFormData({ ...formData, conflict: opt.id })}
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  border: formData.conflict === opt.id ? '2px solid var(--partner)' : '1px solid var(--border)',
                  backgroundColor: formData.conflict === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink)' }}>
                  {opt.title}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Primary Life Anchor */}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.8rem', color: 'var(--ink)', margin: 0 }}>
              Primary Life Anchor
            </h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '4px' }}>
              What foundational pursuit guides your long-term life trajectory?
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { id: 'creative_autonomy', title: 'Creative Autonomy & Intellectual Curiosity', desc: 'Protecting personal craft, artistic voice, and lifelong learning.' },
              { id: 'family_community', title: 'Deep Rooted Family & Inner Circle', desc: 'Cultivating a warm, enduring sanctuary with people you love unconditionally.' },
              { id: 'ambitious_drive', title: 'Ambitious Exploration & Impact', desc: 'Building ventures, exploring global horizons, and pushing boundaries.' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => setFormData({ ...formData, anchor: opt.id })}
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  border: formData.anchor === opt.id ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  backgroundColor: formData.anchor === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink)' }}>
                  {opt.title}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '32px' }}>
        {step > 1 ? (
          <button
            onClick={handleBack}
            style={{
              padding: '10px 18px',
              borderRadius: 'var(--r-pill)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
        ) : (
          <div />
        )}

        <button
          onClick={handleNext}
          disabled={submitting}
          style={{
            padding: '12px 24px',
            borderRadius: 'var(--r-pill)',
            backgroundColor: 'var(--lemon)',
            color: 'var(--ink)',
            border: 'none',
            fontWeight: 700,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-lemon)',
          }}
        >
          <span>{step === 4 ? 'Activate SparkDuo Profile' : 'Continue'}</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
