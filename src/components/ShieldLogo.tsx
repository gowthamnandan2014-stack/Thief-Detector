import React from 'react';

interface ShieldLogoProps {
  variant?: 'emerald' | 'alert' | 'muted';
  size?: number;
  className?: string;
}

export const ShieldLogo: React.FC<ShieldLogoProps> = ({
  variant = 'emerald',
  size = 36,
  className = '',
}) => {
  const strokeColor =
    variant === 'alert' ? '#EF4444' : variant === 'muted' ? '#64748B' : '#10B981';
  const fillColor =
    variant === 'alert'
      ? 'rgba(239, 68, 68, 0.14)'
      : variant === 'muted'
      ? 'rgba(100, 116, 139, 0.1)'
      : 'rgba(16, 185, 129, 0.12)';
  const pulseColor =
    variant === 'alert' ? '#FCA5A5' : variant === 'muted' ? '#94A3B8' : '#34D399';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 6L11 14.8V30.8C11 45 19.8 55.6 32 59C44.2 55.6 53 45 53 30.8V14.8L32 6Z"
        fill="#0B1322"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 12L16.5 18.6V30.8C16.5 41.3 22.9 49.4 32 52.4C41.1 49.4 47.5 41.3 47.5 30.8V18.6L32 12Z"
        fill={fillColor}
      />
      <path
        d="M21 32.5H25.2L28 24.5L31.6 40.5L35.4 27.8L38.2 32.5H43"
        stroke={pulseColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="19.5" r="1.8" fill={strokeColor} />
    </svg>
  );
};
