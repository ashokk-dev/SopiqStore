import React, { useState } from 'react';

interface SopiqLogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const SopiqLogo: React.FC<SopiqLogoProps> = React.memo(({ size = 'medium', className = '' }) => {
  const [hasError, setHasError] = useState(false);

  // Size mapping
  const sizeClasses = {
    small: 'w-8 h-8',     // 32px
    medium: 'w-16 h-16',  // 64px
    large: 'w-32 h-32'    // 128px
  };

  const containerClass = `${sizeClasses[size]} ${className} relative flex items-center justify-center select-none`;

  if (hasError) {
    // Fallback: Professional Serif 'S' in Gold circle (Not a sketch)
    const fontSize = size === 'small' ? '1.25rem' : size === 'medium' ? '2.5rem' : '5rem';
    
    return (
      <div className={containerClass}>
        <div className="w-full h-full rounded-full border border-[#c5a065] flex items-center justify-center bg-[#0f3d3e] shadow-sm overflow-hidden">
           <span className="font-serif font-bold text-[#c5a065]" style={{ fontSize, lineHeight: 1 }}>S</span>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      <img 
        src="/logo.png" 
        alt="SopiqStore" 
        className="w-full h-full object-contain drop-shadow-md"
        onError={() => setHasError(true)}
        draggable={false}
      />
    </div>
  );
});

export default SopiqLogo;