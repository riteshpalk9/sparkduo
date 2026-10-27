import React from 'react';

export default function Badge({ children, variant = 'subtle', icon = null, className = '' }) {
  const styles = {
    sage: {
      backgroundColor: 'rgba(80, 114, 85, 0.1)',
      color: '#507255',
      borderColor: 'rgba(80, 114, 85, 0.25)',
    },
    clay: {
      backgroundColor: 'rgba(212, 93, 67, 0.12)',
      color: '#D45D43',
      borderColor: 'rgba(212, 93, 67, 0.3)',
    },
    ochre: {
      backgroundColor: 'rgba(226, 160, 63, 0.12)',
      color: '#B87820',
      borderColor: 'rgba(226, 160, 63, 0.3)',
    },
    subtle: {
      backgroundColor: '#EFECE5',
      color: '#63646B',
      borderColor: '#E5DFD5',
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
