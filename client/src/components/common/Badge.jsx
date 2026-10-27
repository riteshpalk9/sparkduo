import React from 'react';

export default function Badge({ children, variant = 'subtle', icon = null, className = '' }) {
  const styles = {
    sage: {
      backgroundColor: 'var(--tint)',
      color: 'var(--partner)',
      borderColor: 'var(--border)',
    },
    clay: {
      backgroundColor: 'var(--lemon-tint)',
      color: 'var(--chip-text)',
      borderColor: 'var(--lemon)',
    },
    ochre: {
      backgroundColor: 'var(--tint)',
      color: 'var(--tag-text)',
      borderColor: 'var(--border)',
    },
    subtle: {
      backgroundColor: 'var(--tint)',
      color: 'var(--muted)',
      borderColor: 'var(--border)',
    },
    burgundy: {
      backgroundColor: 'var(--burg-tint)',
      color: 'var(--burg)',
      borderColor: 'var(--burg)',
    },
  };

  const currentStyle = styles[variant] || styles.subtle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${className}`}
      style={{
        backgroundColor: currentStyle.backgroundColor,
        color: currentStyle.color,
        borderColor: currentStyle.borderColor,
      }}
    >
      {icon && <span className="text-xs">{icon}</span>}
      {children}
    </span>
  );
}
