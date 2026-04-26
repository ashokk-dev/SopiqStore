import React, { useState } from 'react';

interface SopiqLogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const SopiqLogo: React.FC<SopiqLogoProps> = React.memo(({ size = 'medium', className = '' }) => {
  const [hasError, setHasError] = useState(false);

  // Size mapping
  const sizeClasses = {
    small: 'w-10 h-10',     // 40px
    medium: 'w-20 h-20',    // 80px
    large: 'w-40 h-40'      // 160px
  };

  const containerClass = `${sizeClasses[size]} ${className} relative flex items-center justify-center select-none overflow-hidden`;

  if (hasError) {
    // Fallback: Professional Serif 'S' in Gold circle
    const fontSize = size === 'small' ? '1.5rem' : size === 'medium' ? '3rem' : '6rem';
    
    return (
      <div className={containerClass}>
        <div className="w-full h-full rounded-full border-2 border-[#c5a065] flex items-center justify-center bg-[#0f3d3e] shadow-[0_0_15px_rgba(197,160,101,0.1)] transition-all">
           <span className="font-serif font-black text-[#c5a065] tracking-tighter" style={{ fontSize, lineHeight: 1 }}>S</span>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      <img 
        src="/logo.png" 
        alt="SopiqStore" 
        className="w-full h-full object-contain"
        onError={() => setHasError(true)}
        style={{ filter: size === 'small' ? 'none' : 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}
        draggable={false}
      />
    </div>
  );
});

export default SopiqLogo;