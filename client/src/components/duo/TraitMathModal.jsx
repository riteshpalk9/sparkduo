import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import { api } from '../../services/api';
import { Sparkles, CheckCircle2, Sliders, Shield } from 'lucide-react';

export default function TraitMathModal({ isOpen, onClose, candidateId, candidateName }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && candidateId) {
      setLoading(true);
      api.getTraitMath(candidateId)
        .then(res => setData(res))
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, candidateId]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Transparent Trait Math: ${candidateName}`}
      subtitle="Zero black-box secrets. See exactly why you two were paired."
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#63646B' }}>
          Calculating compatibility vectors...
        </div>
      ) : data ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Overall Score Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F7F4EE',
              padding: '20px',
              borderRadius: '16px',
              border: '1px solid #E5DFD5',
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#63646B', fontWeight: 600 }}>
                Composite Compatibility
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
                <span
                  style={{
                    fontFamily: 'Fraunces, serif',
                    fontSize: '2.5rem',
                    fontWeight: 700,
                    color: '#D45D43',
                  }}
                >
                  {data.overall}%
                </span>
                <span style={{ color: '#507255', fontWeight: 600, fontSize: '0.95rem' }}>
                  {data.highlightBadge}
                </span>
              </div>
            </div>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(212, 93, 67, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#D45D43',
              }}
            >
              <Sparkles size={28} />
            </div>
          </div>

          {/* 5 Dimensions Breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h4 style={{ fontSize: '1rem', color: '#1A1B20', fontWeight: 600 }}>
              The 5 Algorithmic Pillars
            </h4>

            {data.breakdowns?.map((item, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5DFD5',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', color: '#1A1B20' }}>
                      {item.dimension}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#63646B', backgroundColor: '#EFECE5', padding: '2px 8px', borderRadius: '9999px' }}>
                      Weight: {item.weight}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: 'Fraunces, serif',
                      fontWeight: 700,
                      color: item.score >= 90 ? '#507255' : '#D45D43',
                      fontSize: '1.1rem',
                    }}
                  >
                    {item.score}%
                  </span>
                </div>

                {/* Progress bar */}
                <div
                  style={{
                    height: '6px',
                    width: '100%',
                    backgroundColor: '#EFECE5',
                    borderRadius: '9999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${item.score}%`,
                      backgroundColor: item.score >= 90 ? '#507255' : '#D45D43',
                      borderRadius: '9999px',
                      transition: 'width 0.8s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                  <p style={{ fontSize: '0.82rem', color: '#63646B' }}>
                    {item.rationale}
                  </p>
                  <Badge variant="sage">{item.badge}</Badge>
                </div>
              </div>
            ))}
          </div>

          {/* Mutual Integrity Guarantee */}
          <div
            style={{
              padding: '14px',
              backgroundColor: 'rgba(80, 114, 85, 0.08)',
              borderRadius: '12px',
              border: '1px solid rgba(80, 114, 85, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '0.85rem',
              color: '#507255',
            }}
          >
            <Shield size={20} style={{ flexShrink: 0 }} />
            <span>
              <strong>SparkDuo Principle:</strong> We do not sell your behavioral data or prioritize paid profile boosts. Pairings are strictly math and value-grounded.
            </span>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
