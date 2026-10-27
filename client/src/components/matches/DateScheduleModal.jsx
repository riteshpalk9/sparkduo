import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { api } from '../../services/api';
import { Calendar, MapPin, Clock, Sparkles, Send, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function DateScheduleModal({
  isOpen,
  onClose,
  matchId,
  candidate,
  consensusActivity,
  onScheduled,
}) {
  const [venues, setVenues] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [customDateTime, setCustomDateTime] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && matchId) {
      loadVenues();
      const defaultAct = consensusActivity || candidate?.dateActivities?.[0];
      setSelectedActivity(defaultAct);
    }
  }, [isOpen, matchId, consensusActivity, candidate]);

  const loadVenues = async () => {
    try {
      const res = await api.getDateVenues(matchId);
      if (res.venues && res.venues.length > 0) {
        setVenues(res.venues);
        setSelectedVenue(res.venues[0]);
        if (res.venues[0].suggestedSlots?.length > 0) {
          setSelectedTimeSlot(res.venues[0].suggestedSlots[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load venue suggestions:', err);
    }
  };

  const handleVenueChange = (venue) => {
    setSelectedVenue(venue);
    if (venue.suggestedSlots && venue.suggestedSlots.length > 0) {
      setSelectedTimeSlot(venue.suggestedSlots[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalDateTime = customDateTime.trim() || selectedTimeSlot;
    if (!selectedActivity || !selectedVenue || !finalDateTime) return;

    try {
      setSubmitting(true);
      const payload = {
        activityTitle: selectedActivity.title,
        dateTime: finalDateTime,
        venueName: selectedVenue.name,
        venueAddress: selectedVenue.address,
        note: note.trim(),
      };

      await api.scheduleDate(matchId, payload);

      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#D45D43', '#E2A03F', '#507255'],
      });

      if (onScheduled) onScheduled();
      onClose();
    } catch (err) {
      console.error('Failed to schedule date:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Lock In First In-Person Date"
      subtitle={`Propose a time & venue to meet ${candidate?.name || 'your match'}`}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* 1. Chosen Activity */}
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1A1B20', display: 'block', marginBottom: '8px' }}>
            1. Selected Date Activity
          </label>
          <div
            style={{
              padding: '14px 16px',
              backgroundColor: '#F7F4EE',
              borderRadius: '16px',
              border: '1.5px solid #D45D43',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '1.6rem' }}>{selectedActivity?.icon || '☕'}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1A1B20' }}>
                {selectedActivity?.title || 'Artisanal Pour-Over & Bookstore Stroll'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#63646B', marginTop: '2px' }}>
                {selectedActivity?.tag || 'Low-Pressure • High Conversation'}
              </div>
            </div>
            <div
              style={{
                backgroundColor: 'rgba(80, 114, 85, 0.15)',
                color: '#507255',
                padding: '4px 8px',
                borderRadius: '8px',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              Consensus
            </div>
          </div>
        </div>

        {/* 2. Venue Recommendation */}
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1A1B20', display: 'block', marginBottom: '8px' }}>
            2. Curated Neighborhood Venue
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {venues.map((venue) => {
              const isSelected = selectedVenue?.id === venue.id;
              return (
                <div
                  key={venue.id}
                  onClick={() => handleVenueChange(venue)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '14px',
                    border: isSelected ? '2px solid #507255' : '1px solid #E5DFD5',
                    backgroundColor: isSelected ? 'rgba(80, 114, 85, 0.06)' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <MapPin size={18} color={isSelected ? '#507255' : '#63646B'} style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1A1B20' }}>
                        {venue.name}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#B87820', fontWeight: 700 }}>
                        ★ {venue.rating} • {venue.priceLevel}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#63646B', marginTop: '2px' }}>
                      {venue.address}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#507255', marginTop: '3px', fontStyle: 'italic' }}>
                      {venue.vibe}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Proposed Time Slot */}
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1A1B20', display: 'block', marginBottom: '8px' }}>
            3. Choose Suggested Day & Time
          </label>
          {selectedVenue?.suggestedSlots && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {selectedVenue.suggestedSlots.map((slot, idx) => {
                const isSelected = selectedTimeSlot === slot && !customDateTime;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedTimeSlot(slot);
                      setCustomDateTime('');
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '9999px',
                      border: isSelected ? '1.5px solid #D45D43' : '1px solid #E5DFD5',
                      backgroundColor: isSelected ? '#FBECE8' : '#F7F4EE',
                      color: isSelected ? '#D45D43' : '#1A1B20',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Clock size={13} />
                    <span>{slot}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Or custom time */}
          <input
            type="text"
            value={customDateTime}
            onChange={(e) => setCustomDateTime(e.target.value)}
            placeholder="Or enter custom time (e.g., Saturday at 4:30 PM)..."
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '12px',
              border: '1px solid #E5DFD5',
              fontSize: '0.85rem',
              outline: 'none',
              backgroundColor: '#FFFFFF',
            }}
          />
        </div>

        {/* 4. Warm Invitation Note */}
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1A1B20', display: 'block', marginBottom: '6px' }}>
            4. Personal Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={`Can't wait to check out the book monographs together!`}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '12px',
              border: '1px solid #E5DFD5',
              fontSize: '0.85rem',
              outline: 'none',
              backgroundColor: '#FFFFFF',
            }}
          />
        </div>

        {/* Submit Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '10px 18px',
              borderRadius: '9999px',
              border: '1px solid #E5DFD5',
              backgroundColor: '#FFFFFF',
              color: '#63646B',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '10px 24px',
              borderRadius: '9999px',
              backgroundColor: '#D45D43',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(212, 93, 67, 0.3)',
            }}
          >
            <Send size={16} />
            <span>{submitting ? 'Sending Invite...' : 'Send Formal Proposal'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
