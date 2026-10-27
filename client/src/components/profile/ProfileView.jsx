import React, { useState, useEffect } from 'react';
import Badge from '../common/Badge';
import { api } from '../../services/api';
import { User, Shield, Coffee, Compass, Heart, Sparkles, Check, Sliders, ToggleLeft, ToggleRight } from 'lucide-react';

export default function ProfileView({ mode, onToggleMode }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await api.getProfile();
      setUser(res.user);
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePreference = async (field, value) => {
    if (!user) return;
    const updated = {
      ...user,
      preferences: {
        ...user.preferences,
        [field]: value,
      },
    };
    setUser(updated);

    try {
      setSaving(true);
      await api.updateProfile(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      console.error('Failed to update preference:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#63646B' }}>
        Loading profile & intentional preference matrix...
      </div>
    );
  }

  const prefs = user.preferences || {};

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px 14px 84px' }}>
      {/* Profile Header Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid #E5DFD5',
          padding: '28px',
          boxShadow: '0 4px 20px rgba(26, 27, 32, 0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          flexWrap: 'wrap',
          marginBottom: '28px',
        }}
      >
        <img
          src={user.photo}
          alt={user.name}
          style={{
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '3px solid #D45D43',
            boxShadow: '0 4px 14px rgba(212, 93, 67, 0.25)',
          }}
        />

        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.75rem', color: '#1A1B20', margin: 0 }}>
              {user.name}, {user.age}
            </h3>
            <Badge variant="sage">Verified Dater</Badge>
          </div>
          <p style={{ color: '#63646B', fontSize: '0.92rem', marginTop: '4px' }}>
            {user.profession} • {user.location}
          </p>
          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            <Badge variant="clay">Taste Calibration: {Math.round(user.calibrationProgress || 88)}%</Badge>
            <Badge variant="ochre">{user.swipesCount || 7} Evaluated Profiles</Badge>
          </div>
        </div>
      </div>

      {/* Mode Switcher Banner (Hybrid vs Duo-Only Focus Mode) */}
      <div
        style={{
          backgroundColor: '#F7F4EE',
          borderRadius: '20px',
          border: '1px solid #E5DFD5',
          padding: '24px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="#D45D43" />
            <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.25rem', color: '#1A1B20', margin: 0 }}>
              Operating Mode: {mode === 'duo_only' ? 'Duo-Only Intentional Focus' : 'Hybrid Coexistence'}
            </h4>
          </div>
          <p style={{ color: '#63646B', fontSize: '0.88rem', marginTop: '6px', maxWidth: '520px', lineHeight: 1.5 }}>
            {mode === 'duo_only'
              ? 'Infinite swipe deck is completely hidden. You focus exclusively on your 2 curated matches every 48 hours for maximum mental peace.'
              : 'Classic swipe calibration deck remains active alongside your 48-hour curated Smart Duo drops.'}
          </p>
        </div>

        <button
          onClick={onToggleMode}
          style={{
            padding: '12px 20px',
            borderRadius: '9999px',
            backgroundColor: mode === 'duo_only' ? '#507255' : '#D45D43',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          }}
        >
          {mode === 'duo_only' ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
          <span>Switch to {mode === 'duo_only' ? 'Hybrid Mode' : 'Duo-Only Mode'}</span>
        </button>
      </div>

      {/* 4-Tier Intentional Preferences */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid #E5DFD5',
          padding: '28px',
          boxShadow: '0 4px 20px rgba(26, 27, 32, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.3rem', color: '#1A1B20', margin: 0 }}>
              The 4-Tier Value Anchors
            </h4>
            <p style={{ fontSize: '0.85rem', color: '#63646B', marginTop: '2px' }}>
              These foundational choices fuel the 5-dimension matching algorithm.
            </p>
          </div>
          {savedNotice && (
            <span style={{ fontSize: '0.8rem', color: '#507255', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Check size={16} /> Preferences updated!
            </span>
          )}
        </div>

        {/* 1. Weekend Rhythm */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1A1B20', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={16} color="#D45D43" />
            <span>Weekend Energy Rhythm</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'slow_morning', label: 'Slow Sunday mornings, vinyl & culinary crafts' },
              { id: 'active_nature', label: 'Early riser, espresso & outdoor exploration' },
              { id: 'social_evenings', label: 'Social evenings, indie live music & spontaneous plans' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('weekend', opt.id)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: prefs.weekend === opt.id ? '2px solid #D45D43' : '1px solid #E5DFD5',
                  backgroundColor: prefs.weekend === opt.id ? '#FBECE8' : '#F7F4EE',
                  fontSize: '0.82rem',
                  color: '#1A1B20',
                  cursor: 'pointer',
                  fontWeight: prefs.weekend === opt.id ? 600 : 400,
                  transition: 'all 0.15s',
                }}
              >
                {opt.label}
              </div>
            ))}
          </div>
        </div>

        {/* 2. Conflict Philosophy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1A1B20', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={16} color="#507255" />
            <span>Conflict & Communication Philosophy</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'direct_discussion', label: 'Direct, same-day resolution with vulnerability' },
              { id: 'space_then_talk', label: 'Take calm space to process before discussing' },
              { id: 'practical_action', label: 'Action-oriented practical solutions over debate' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('conflict', opt.id)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: prefs.conflict === opt.id ? '2px solid #507255' : '1px solid #E5DFD5',
                  backgroundColor: prefs.conflict === opt.id ? 'rgba(80, 114, 85, 0.1)' : '#F7F4EE',
                  fontSize: '0.82rem',
                  color: '#1A1B20',
                  cursor: 'pointer',
                  fontWeight: prefs.conflict === opt.id ? 600 : 400,
                  transition: 'all 0.15s',
                }}
              >
                {opt.label}
              </div>
            ))}
          </div>
        </div>

        {/* 3. Primary Life Anchor */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1A1B20', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#B87820" />
            <span>Primary Life Anchor</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'creative_autonomy', label: 'Creative autonomy & intellectual curiosity' },
              { id: 'family_community', label: 'Deep rooted family, warmth & close circle' },
              { id: 'ambitious_drive', label: 'Entrepreneurial drive & global discovery' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('anchor', opt.id)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: prefs.anchor === opt.id ? '2px solid #E2A03F' : '1px solid #E5DFD5',
                  backgroundColor: prefs.anchor === opt.id ? 'rgba(226, 160, 63, 0.12)' : '#F7F4EE',
                  fontSize: '0.82rem',
                  color: '#1A1B20',
                  cursor: 'pointer',
                  fontWeight: prefs.anchor === opt.id ? 600 : 400,
                  transition: 'all 0.15s',
                }}
              >
                {opt.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
