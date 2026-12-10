import React, { useState } from 'react';

interface BrandLogoProps {
  logoUrl?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  fallbackClassName?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoUrl,
  name,
  size = 'md',
  className = '',
  fallbackClassName = '',
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-lg',
    lg: 'w-14 h-14 text-2xl',
  };

  const imgMaxHeight = {
    sm: 'max-h-8',
    md: 'max-h-10',
    lg: 'max-h-14',
  };

  const initial = name ? name.charAt(0).toUpperCase() : 'A';

  if (logoUrl && !imageFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <img
          src={logoUrl}
          alt={name}
          onError={() => setImageFailed(true)}
          className={`object-contain ${imgMaxHeight[size]} max-w-full rounded-lg`}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="brand-logo-fallback"
      className={`rounded-xl border flex items-center justify-center font-bold font-mono shrink-0 shadow-inner ${sizeClasses[size]} ${
        fallbackClassName || 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400'
      } ${className}`}
    >
      {initial}
    </div>
  );
};

