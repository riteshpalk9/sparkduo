import React, { useState, useEffect } from 'react';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import { api } from '../../services/api';
import {
  User,
  ShieldCheck,
  Coffee,
  Compass,
  Heart,
  Sparkles,
  Check,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Edit3,
  MapPin,
  Calendar,
  Camera,
  Plus,
  X,
  Eye,
  Activity,
  Smile,
  BookOpen,
  Briefcase,
  Layers,
  Clock,
  HelpCircle,
  Lock,
  EyeOff
} from 'lucide-react';

const PRESET_DATES = [
  'Artisanal Pour-Over & Independent Bookstore Stroll',
  'Ceramic Wheel Workshop & Casual Matcha',
  'Quiet Vinyl Record Vault & Espresso Flight',
  'Lakeshore Gravel Bike Cruise & Bakery Pitstop',
  'Architectural Light Court & Sketching Session',
  'Intimate Acoustic Jazz & Herbal Tea'
];

const PRESET_PHOTOS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=600&q=80'
];

export default function ProfileView({ mode, onToggleMode, user: initialUser, onUserUpdate }) {
  const [user, setUser] = useState(initialUser || null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'values' | 'prompts'
  const [previewCard, setPreviewCard] = useState(false);
  const [togglingPresence, setTogglingPresence] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    name: '',
    age: 28,
    profession: '',
    location: '',
    photo: '',
    bio: '',
    idealDate: '',
    tags: []
  });
  const [newTagInput, setNewTagInput] = useState('');
  const [editingPromptIdx, setEditingPromptIdx] = useState(null);
  const [promptAnswerDraft, setPromptAnswerDraft] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await api.getProfile();
      if (res?.user) {
        setUser(res.user);
        initForm(res.user);
        if (onUserUpdate) onUserUpdate(res.user);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const initForm = (userData) => {
    setEditForm({
      name: userData.name || '',
      age: userData.age || 28,
      profession: userData.profession || '',
      location: userData.location || '',
      photo: userData.photo || '',
      bio: userData.bio || '',
      idealDate: userData.idealDate || PRESET_DATES[0],
      tags: userData.tags || ['Specialty Coffee', 'Architectural Design', 'Vinyl Records', 'Slow Living', 'Analog Film']
    });
  };

  const showNotification = (msg) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleToggleLastActive = async () => {
    if (!user || togglingPresence) return;
    const currentVal = user.showLastActive !== false;
    const nextVal = !currentVal;

    const updated = {
      ...user,
      showLastActive: nextVal,
    };
    setUser(updated);
    if (onUserUpdate) onUserUpdate(updated);

    // Broadcast immediately on window for instant zero-refresh reactivity across all mounted tabs & components
    window.dispatchEvent(
      new CustomEvent('sparkduo:presence_toggle', {
        detail: { userId: user.id || 'usr_john_doe', showLastActive: nextVal },
      })
    );

    try {
      localStorage.setItem('sparkduo_user', JSON.stringify(updated));
    } catch (e) {}

    try {
      setTogglingPresence(true);
      const res = await api.toggleLastActive(nextVal);
      if (res?.message) {
        showNotification(res.message);
      } else {
        showNotification(nextVal ? 'Last active status visible to matches.' : 'Last active status hidden.');
      }
    } catch (err) {
      console.error('Failed to toggle last active:', err);
      // rollback on error
      const rollback = { ...user, showLastActive: currentVal };
      setUser(rollback);
      if (onUserUpdate) onUserUpdate(rollback);
      window.dispatchEvent(
        new CustomEvent('sparkduo:presence_toggle', {
          detail: { userId: user.id || 'usr_john_doe', showLastActive: currentVal },
        })
      );
      showNotification('Failed to update privacy settings.');
    } finally {
      setTogglingPresence(false);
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
      showNotification('Value anchor saved!');
    } catch (err) {
      console.error('Failed to update preference:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfileModal = async (e) => {
    if (e) e.preventDefault();
    if (!user) return;

    const updated = {
      ...user,
      name: editForm.name.trim(),
      age: Number(editForm.age),
      profession: editForm.profession.trim(),
      location: editForm.location.trim(),
      photo: editForm.photo.trim(),
      bio: editForm.bio.trim(),
      idealDate: editForm.idealDate,
      tags: editForm.tags
    };

    setUser(updated);
    setIsEditModalOpen(false);

    try {
      setSaving(true);
      const res = await api.updateProfile(updated);
      if (res?.user) {
        setUser(res.user);
        try {
          localStorage.setItem('sparkduo_user', JSON.stringify(res.user));
        } catch (e) {}
      }
      showNotification('Profile details updated successfully!');
    } catch (err) {
      console.error('Failed to update profile details:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = () => {
    const trimmed = newTagInput.trim();
    if (trimmed && !editForm.tags.includes(trimmed)) {
      setEditForm({
        ...editForm,
        tags: [...editForm.tags, trimmed]
      });
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setEditForm({
      ...editForm,
      tags: editForm.tags.filter((t) => t !== tagToRemove)
    });
  };

  const handleSavePrompt = async (index) => {
    if (!user) return;
    const currentPrompts = user.prompts || [
      { question: 'My ideal Sunday morning ritual', answer: '' },
      { question: 'The space in the city that inspires me most', answer: '' },
      { question: 'What intentional dating means to me', answer: '' }
    ];

    const updatedPrompts = [...currentPrompts];
    if (updatedPrompts[index]) {
      updatedPrompts[index] = {
        ...updatedPrompts[index],
        answer: promptAnswerDraft.trim()
      };
    }

    const updated = {
      ...user,
      prompts: updatedPrompts
    };

    setUser(updated);
    setEditingPromptIdx(null);
    setPromptAnswerDraft('');

    try {
      setSaving(true);
      await api.updateProfile(updated);
      showNotification('Prompt reflection saved!');
    } catch (err) {
      console.error('Failed to update prompt:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--muted)' }}>
        <Sparkles size={32} color="var(--partner)" style={{ animation: 'spin 2s linear infinite', margin: '0 auto 12px' }} />
        <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)' }}>
          Loading Intentional Profile & Calibration Matrix...
        </h4>
      </div>
    );
  }

  const prefs = user.preferences || {};
  const prompts = user.prompts || [
    {
      question: 'My ideal Sunday morning ritual',
      answer: 'A single-origin Ethiopian pour-over with a vinyl record playing, then an unhurried walk to the neighborhood bookstore.'
    },
    {
      question: 'The space in the city that inspires me most',
      answer: 'The light court at the Rookery downtown—the way natural daylight pours through the iron skylight.'
    },
    {
      question: 'What intentional dating means to me',
      answer: 'Fewer, deeper connections. Giving one conversation genuine focus for 1 week instead of collecting dozens of ghosted matches.'
    }
  ];
  const tags = user.tags || ['Specialty Coffee', 'Architectural Design', 'Vinyl Records', 'Slow Living', 'Analog Film'];
  const idealDate = user.idealDate || 'Artisanal Pour-Over & Independent Bookstore Stroll';
  const bio = user.bio || 'Capturing natural morning light across industrial spaces. Devoted to unhurried pour-over rituals, tactile crafts, and deep conversations with zero pretense.';

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '16px 14px 100px' }}>
      {/* Toast Notification Banner */}
      {savedNotice && (
        <div
          style={{
            position: 'fixed',
            top: '84px',
            right: '24px',
            zIndex: 150,
            backgroundColor: '#10261E',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: 'var(--r-pill)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            fontSize: '0.86rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: '1px solid var(--border)',
            animation: 'fadeIn 0.25s ease',
          }}
        >
          <Check size={16} color="var(--lemon)" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* 1. Header Card: Identity, Verified Status, Photo, Quick Edit */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '28px 24px',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          marginBottom: '20px',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          {/* Avatar with Glow Ring */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <img
                src={user.photo}
                alt={user.name}
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid var(--lemon)',
                  boxShadow: '0 4px 16px rgba(247, 226, 75, 0.35)',
                }}
              />
              <button
                onClick={() => setIsEditModalOpen(true)}
                title="Change Photo"
                aria-label="Change Photo"
                style={{
                  position: 'absolute',
                  bottom: '2px',
                  right: '2px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--ink)',
                  color: '#FFFFFF',
                  border: '2px solid var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                }}
              >
                <Camera size={13} />
              </button>
            </div>

            {/* Core Identity Info */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2
                  style={{
                    fontFamily: 'var(--font-headline)',
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    color: 'var(--ink)',
                    margin: 0,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {user.name}, {user.age}
                </h2>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'rgba(80, 114, 85, 0.12)',
                    color: 'var(--partner)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid rgba(80, 114, 85, 0.25)',
                  }}
                >
                  <ShieldCheck size={13} />
                  <span>Verified Intentional Dater</span>
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  color: 'var(--muted)',
                  fontSize: '0.9rem',
                  marginTop: '6px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Briefcase size={14} color="var(--partner)" />
                  <span>{user.profession || 'Creative Professional'}</span>
                </span>
                <span>•</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} color="var(--burg)" />
                  <span>{user.location || 'Chicago, IL'}</span>
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    backgroundColor: 'var(--lemon-tint)',
                    color: 'var(--chip-text)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--lemon)',
                  }}
                >
                  ⚡ Taste Calibration: {Math.round(user.calibrationProgress || 100)}%
                </span>
                <span
                  style={{
                    backgroundColor: 'var(--tint)',
                    color: 'var(--muted)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    padding: '3px 10px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {user.swipesCount || 8} Introductions Evaluated
                </span>
              </div>
            </div>
          </div>

          {/* Edit Profile Action */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setIsEditModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 18px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-lemon)',
                transition: 'transform 0.15s ease',
              }}
            >
              <Edit3 size={15} />
              <span>Edit Profile</span>
            </button>
            <button
              onClick={() => setPreviewCard(!previewCard)}
              title="Preview Public Match Card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: 'var(--r-pill)',
                backgroundColor: previewCard ? 'var(--tint)' : 'var(--surface)',
                color: 'var(--ink)',
                border: '1px solid var(--border)',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <Eye size={15} />
              <span className="hide-on-mobile">{previewCard ? 'Hide Preview' : 'Preview'}</span>
            </button>
          </div>
        </div>

        {/* Public Card Preview Toggle Banner */}
        {previewCard && (
          <div
            style={{
              padding: '16px 20px',
              backgroundColor: 'var(--tint)',
              borderRadius: '16px',
              border: '1.5px dashed var(--partner)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--partner)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
              ✦ Live Preview: How other daters see your Smart Duo introduction
            </div>
            <p style={{ margin: 0, fontStyle: 'italic', fontFamily: 'var(--font-headline)', fontSize: '1rem', color: 'var(--ink)', lineHeight: 1.5 }}>
              "{bio}"
            </p>
            <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
              {tags.map((t, idx) => (
                <span key={idx} style={{ backgroundColor: 'var(--surface)', fontSize: '0.72rem', fontWeight: 600, padding: '3px 8px', borderRadius: 'var(--r-pill)', border: '1px solid var(--border)' }}>
                  #{t}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Personal Manifesto & Bio Card */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          boxShadow: 'var(--shadow-card)',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.18rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
            Personal Bio & Manifesto
          </h4>
          <button
            onClick={() => setIsEditModalOpen(true)}
            style={{ background: 'none', border: 'none', color: 'var(--partner)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
          >
            <Edit3 size={13} />
            <span>Edit</span>
          </button>
        </div>

        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '0.94rem',
            lineHeight: 1.65,
            color: 'var(--ink)',
            margin: '0 0 18px',
            backgroundColor: 'var(--tint)',
            padding: '16px 18px',
            borderRadius: '16px',
            border: '1px solid var(--border)',
          }}
        >
          {bio}
        </p>

        {/* Passion & Aesthetic Tags */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Tags:
          </span>
          {tags.map((tag, idx) => (
            <span
              key={idx}
              style={{
                backgroundColor: 'var(--tint)',
                color: 'var(--ink)',
                fontSize: '0.78rem',
                fontWeight: 600,
                padding: '4px 12px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>{tag}</span>
            </span>
          ))}
          <button
            onClick={() => setIsEditModalOpen(true)}
            style={{
              background: 'transparent',
              border: '1px dashed var(--border)',
              color: 'var(--muted)',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '4px 10px',
              borderRadius: 'var(--r-pill)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Plus size={12} />
            <span>Add Tag</span>
          </button>
        </div>
      </div>

      {/* 3. Intentional Vitals & Matching Architecture */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--surface)',
            borderRadius: '18px',
            border: '1px solid var(--border)',
            padding: '18px',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--partner)', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Activity size={14} />
            <span>Taste Calibration</span>
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--ink)', fontFamily: 'var(--font-headline)', marginTop: '4px' }}>
            {Math.round(user.calibrationProgress || 100)}%
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '2px' }}>
            High confidence profile vectors
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            borderRadius: '18px',
            border: '1px solid var(--border)',
            padding: '18px',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--burg)', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Calendar size={14} />
            <span>Connection Cycle</span>
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--ink)', fontFamily: 'var(--font-headline)', marginTop: '4px' }}>
            1 Week
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '2px' }}>
            Calm rhythm, zero daily rush
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            borderRadius: '18px',
            border: '1px solid var(--border)',
            padding: '18px',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10261E', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Sparkles size={14} color="var(--partner)" />
            <span>Match Ratio</span>
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--ink)', fontFamily: 'var(--font-headline)', marginTop: '4px' }}>
            N = 2
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '2px' }}>
            Choice paradox eliminated
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            borderRadius: '18px',
            border: '1px solid var(--border)',
            padding: '18px',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--forest)', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <ShieldCheck size={14} />
            <span>Anti-Burnout</span>
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--ink)', fontFamily: 'var(--font-headline)', marginTop: '4px' }}>
            100%
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '2px' }}>
            Zero everyday app addiction
          </div>
        </div>
      </div>

      {/* 4. Favorite First Date Style */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          boxShadow: 'var(--shadow-card)',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={18} color="var(--partner)" />
            <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.18rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
              My Preferred First Date Style
            </h4>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
            Tap to select
          </span>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: '0 0 14px' }}>
          When consensus is reached in chat, this sets your default first meetup invitation style.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
          {PRESET_DATES.map((dateStyle, i) => {
            const isSelected = idealDate === dateStyle;
            return (
              <div
                key={i}
                onClick={async () => {
                  setUser({ ...user, idealDate: dateStyle });
                  setEditForm({ ...editForm, idealDate: dateStyle });
                  await api.updateProfile({ ...user, idealDate: dateStyle });
                  showNotification('First date vibe updated!');
                }}
                style={{
                  padding: '12px 14px',
                  borderRadius: '14px',
                  border: isSelected ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  backgroundColor: isSelected ? 'var(--lemon-tint)' : 'var(--tint)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.84rem',
                  fontWeight: isSelected ? 700 : 500,
                  color: 'var(--ink)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: isSelected ? '5px solid var(--lemon)' : '2px solid var(--muted)',
                    backgroundColor: isSelected ? '#10261E' : 'transparent',
                    flexShrink: 0,
                  }}
                />
                <span>{dateStyle}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Curated Intentional Prompts & Reflections */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          boxShadow: 'var(--shadow-card)',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div>
            <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
              Intentional Prompt Reflections
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '4px 0 0' }}>
              These prompt responses spark meaningful conversation starters for your weekly matches.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {prompts.map((p, idx) => {
            const isEditing = editingPromptIdx === idx;

            return (
              <div
                key={idx}
                style={{
                  backgroundColor: 'var(--tint)',
                  borderRadius: '16px',
                  padding: '16px 18px',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--partner)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {p.question}
                  </span>
                  {!isEditing ? (
                    <button
                      onClick={() => {
                        setEditingPromptIdx(idx);
                        setPromptAnswerDraft(p.answer || '');
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Edit response"
                    >
                      <Edit3 size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={() => setEditingPromptIdx(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div style={{ marginTop: '8px' }}>
                    <textarea
                      rows={3}
                      value={promptAnswerDraft}
                      onChange={(e) => setPromptAnswerDraft(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid var(--lemon)',
                        backgroundColor: 'var(--surface)',
                        color: 'var(--ink)',
                        fontSize: '0.9rem',
                        fontFamily: 'inherit',
                        outline: 'none',
                        boxSizing: 'border-box',
                        lineHeight: 1.5,
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                      <button
                        onClick={() => setEditingPromptIdx(null)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--r-pill)',
                          border: '1px solid var(--border)',
                          backgroundColor: 'transparent',
                          color: 'var(--muted)',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSavePrompt(idx)}
                        style={{
                          padding: '6px 16px',
                          borderRadius: 'var(--r-pill)',
                          border: 'none',
                          backgroundColor: 'var(--lemon)',
                          color: 'var(--ink)',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: 'var(--shadow-lemon)',
                        }}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink)', lineHeight: 1.55 }}>
                    "{p.answer}"
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. The 4-Tier Intentional Value Anchors */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.3rem', color: 'var(--ink)', margin: 0 }}>
            The 4-Tier Value Anchors
          </h4>
          <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: '4px' }}>
            These foundational answers fuel our mutual 5-dimension compatibility engine with other intentional daters.
          </p>
        </div>

        {/* Tier 1. Weekend Rhythm */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={16} color="var(--partner)" />
            <span>Tier 1: Weekend Energy Rhythm</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'slow_morning', label: 'Slow Sunday mornings, vinyl & culinary craft', emoji: '☕' },
              { id: 'active_nature', label: 'Early riser, espresso & outdoor exploration', emoji: '🌲' },
              { id: 'social_evenings', label: 'Social evenings, indie live music & spontaneous plans', emoji: '🥂' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('weekend', opt.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: prefs.weekend === opt.id ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  backgroundColor: prefs.weekend === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  fontSize: '0.84rem',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  fontWeight: prefs.weekend === opt.id ? 700 : 500,
                  transition: 'all 0.15s ease',
                  boxShadow: prefs.weekend === opt.id ? 'var(--shadow-lemon)' : 'none',
                }}
              >
                <div style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{opt.emoji}</div>
                <div>{opt.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 2. Conflict Philosophy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={16} color="var(--partner)" />
            <span>Tier 2: Conflict & Communication Philosophy</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'direct_discussion', label: 'Direct, same-day resolution with vulnerability', emoji: '💬' },
              { id: 'space_then_talk', label: 'Take calm space to process before discussing', emoji: '🧘' },
              { id: 'practical_action', label: 'Action-oriented practical solutions over debate', emoji: '🤝' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('conflict', opt.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: prefs.conflict === opt.id ? '2px solid var(--partner)' : '1px solid var(--border)',
                  backgroundColor: prefs.conflict === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  fontSize: '0.84rem',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  fontWeight: prefs.conflict === opt.id ? 700 : 500,
                  transition: 'all 0.15s ease',
                  boxShadow: prefs.conflict === opt.id ? 'var(--shadow-lemon)' : 'none',
                }}
              >
                <div style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{opt.emoji}</div>
                <div>{opt.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 3. Primary Life Anchor */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="var(--partner)" />
            <span>Tier 3: Primary Life Anchor</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'creative_autonomy', label: 'Creative autonomy & intellectual curiosity', emoji: '✨' },
              { id: 'family_community', label: 'Deep rooted family, warmth & close circle', emoji: '🏡' },
              { id: 'ambitious_drive', label: 'Entrepreneurial drive & global discovery', emoji: '🚀' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('anchor', opt.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: prefs.anchor === opt.id ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  backgroundColor: prefs.anchor === opt.id ? 'var(--lemon-tint)' : 'var(--tint)',
                  fontSize: '0.84rem',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  fontWeight: prefs.anchor === opt.id ? 700 : 500,
                  transition: 'all 0.15s ease',
                  boxShadow: prefs.anchor === opt.id ? 'var(--shadow-lemon)' : 'none',
                }}
              >
                <div style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{opt.emoji}</div>
                <div>{opt.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 4. Connection Intent */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Heart size={16} color="var(--burg)" />
            <span>Tier 4: Intentional Dating Commitment</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              { id: 'serious_connection', label: 'Intentional long-term partnership with shared roots', emoji: '💍' },
              { id: 'deep_companionship', label: 'Deep companionship & thoughtful exploration', emoji: '🌿' },
              { id: 'calm_dating', label: 'Unhurried dates without games or casual ghosting', emoji: '☕' },
            ].map((opt) => (
              <div
                key={opt.id}
                onClick={() => handleUpdatePreference('tier4Intent', opt.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: (prefs.tier4Intent || prefs.intentTier4) === opt.id ? '2px solid var(--burg)' : '1px solid var(--border)',
                  backgroundColor: (prefs.tier4Intent || prefs.intentTier4) === opt.id ? 'var(--burg-tint)' : 'var(--tint)',
                  fontSize: '0.84rem',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  fontWeight: (prefs.tier4Intent || prefs.intentTier4) === opt.id ? 700 : 500,
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{opt.emoji}</div>
                <div>{opt.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7. Privacy & Presence (WhatsApp-Style Last Active Toggle) */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          boxShadow: 'var(--shadow-card)',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ flex: 1, minWidth: '260px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: user.showLastActive !== false ? 'rgba(34, 197, 94, 0.12)' : 'var(--tint)',
                  color: user.showLastActive !== false ? '#15803d' : 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {user.showLastActive !== false ? <Eye size={18} /> : <EyeOff size={18} />}
              </div>
              <div>
                <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.2rem', color: 'var(--ink)', margin: 0 }}>
                  Share Last Active Status
                </h4>
                <div style={{ fontSize: '0.74rem', color: user.showLastActive !== false ? '#15803d' : 'var(--muted)', fontWeight: 700, marginTop: '2px' }}>
                  {user.showLastActive !== false ? '● Currently Visible to Matches' : '○ Private & Hidden'}
                </div>
              </div>
            </div>

            <p style={{ color: 'var(--muted)', fontSize: '0.86rem', marginTop: '10px', lineHeight: 1.55, maxWidth: '580px' }}>
              Allows matches to see when you were last online (e.g. <em>"Active now"</em> or <em>"Active 15m ago"</em>).
              <br />
              <strong style={{ color: 'var(--ink)' }}>WhatsApp Reciprocity Rule:</strong> If you turn this off, other daters will not see your last active time, and <strong>you will not be able to see other daters' last active times</strong> either.
            </p>
          </div>

          <button
            onClick={handleToggleLastActive}
            disabled={togglingPresence}
            style={{
              padding: '10px 18px',
              borderRadius: 'var(--r-pill)',
              backgroundColor: user.showLastActive !== false ? 'var(--lemon)' : 'var(--tint)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: user.showLastActive !== false ? 'var(--shadow-lemon)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {user.showLastActive !== false ? (
              <>
                <ToggleRight size={22} color="var(--ink)" />
                <span>Active Status: ON</span>
              </>
            ) : (
              <>
                <ToggleLeft size={22} color="var(--muted)" />
                <span>Active Status: OFF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 8. App Operating Mode Switcher (Hybrid vs Duo-Only Focus Mode) */}
      <div
        style={{
          backgroundColor: 'var(--tint)',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--border)',
          padding: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="var(--partner)" />
            <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)', margin: 0 }}>
              Operating Mode: {mode === 'duo_only' ? 'Duo-Only Intentional Focus' : 'Hybrid Coexistence'}
            </h4>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: '6px', maxWidth: '520px', lineHeight: 1.5 }}>
            {mode === 'duo_only'
              ? 'Infinite swipe deck is completely hidden. You focus exclusively on your 2 curated introductions every week (7 days) for maximum mental peace and no everyday phone distraction.'
              : 'Classic swipe calibration deck remains active alongside your 1-week curated Smart Duo drops.'}
          </p>
        </div>

        <button
          onClick={onToggleMode}
          style={{
            padding: '12px 20px',
            borderRadius: 'var(--r-pill)',
            backgroundColor: mode === 'duo_only' ? 'var(--lemon)' : 'var(--surface)',
            color: 'var(--ink)',
            border: '1px solid var(--border)',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: mode === 'duo_only' ? 'var(--shadow-lemon)' : 'none',
          }}
        >
          {mode === 'duo_only' ? <ToggleRight size={20} color="var(--ink)" /> : <ToggleLeft size={20} color="var(--muted)" />}
          <span>Switch to {mode === 'duo_only' ? 'Hybrid Mode' : 'Duo-Only Mode'}</span>
        </button>
      </div>

      {/* Edit Profile Full Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Intentional Profile"
        subtitle="Keep your identity authentic, tactile, and clear."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveProfileModal} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Photo URL & Quick Presets */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
              Profile Photo URL
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <img
                src={editForm.photo || user.photo}
                alt="Preview"
                style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--lemon)' }}
              />
              <input
                type="text"
                value={editForm.photo}
                onChange={(e) => setEditForm({ ...editForm, photo: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.88rem',
                }}
              />
            </div>

            {/* Quick avatar selector presets */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600 }}>Sample Photos:</span>
              {PRESET_PHOTOS.map((p, idx) => (
                <img
                  key={idx}
                  src={p}
                  alt={`preset ${idx}`}
                  onClick={() => setEditForm({ ...editForm, photo: p })}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    cursor: 'pointer',
                    border: editForm.photo === p ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Name & Age Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Full Name
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Age
              </label>
              <input
                type="number"
                min={18}
                max={99}
                value={editForm.age}
                onChange={(e) => setEditForm({ ...editForm, age: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Profession & Location */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Profession & Craft
              </label>
              <input
                type="text"
                value={editForm.profession}
                onChange={(e) => setEditForm({ ...editForm, profession: e.target.value })}
                placeholder="Architectural Photographer..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
                Location / City
              </label>
              <input
                type="text"
                value={editForm.location}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                placeholder="Chicago, IL"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Bio / Statement */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
              Personal Bio / Manifesto
            </label>
            <textarea
              rows={3}
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              placeholder="What crafts, rhythms, and authentic conversations inspire you?"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--tint)',
                color: 'var(--ink)',
                fontSize: '0.88rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                lineHeight: 1.5,
              }}
            />
          </div>

          {/* Tags Editor */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink)', display: 'block', marginBottom: '6px' }}>
              Passions & Lifestyle Tags
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {editForm.tags.map((tag, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: 'var(--tint)',
                    color: 'var(--ink)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--border)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>{tag}</span>
                  <X
                    size={13}
                    style={{ cursor: 'pointer', opacity: 0.6 }}
                    onClick={() => handleRemoveTag(tag)}
                  />
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add new tag (e.g., Ceramics, Biking)..."
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--tint)',
                  color: 'var(--ink)',
                  fontSize: '0.84rem',
                }}
              />
              <button
                type="button"
                onClick={handleAddTag}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--ink)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Add
              </button>
            </div>
          </div>

          {/* Action Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              style={{
                padding: '10px 18px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                backgroundColor: 'transparent',
                color: 'var(--muted)',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '10px 24px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: 'var(--shadow-lemon)',
              }}
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
