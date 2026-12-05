import React from 'react';

interface AppLogoProps {
  size?: number | string;
  className?: string;
  glow?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({ 
  size = 40, 
  className = '',
  glow = false
}) => {
  return (
    <div 
      className={`relative inline-flex items-center justify-center shrink-0 rounded-[28%] select-none ${glow ? 'shadow-2xl shadow-rose-500/30' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <div className="absolute inset-0 rounded-[28%] bg-gradient-to-tr from-[#D90026] via-[#FF2E50] to-[#FF8A00] opacity-90 blur-sm" />
      <svg 
        viewBox="0 0 512 512" 
        className="relative z-10 w-full h-full drop-shadow-xl"
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Dynamic Glass Rounded Square Badge */}
        <rect x="24" y="24" width="464" height="464" rx="128" fill="url(#logoGrad)" />
        
        <defs>
          <linearGradient id="logoGrad" x1="64" y1="64" x2="448" y2="448" gradientUnits="userSpaceOnUse">
            <stop stopColor="#111318" />
            <stop offset="1" stopColor="#1C212C" />
          </linearGradient>
          <linearGradient id="accentGlow" x1="180" y1="120" x2="380" y2="380" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF2E50" />
            <stop offset="1" stopColor="#FF8A00" />
          </linearGradient>
        </defs>
        
        {/* Glowing Audio Wave Rings */}
        <circle cx="256" cy="256" r="180" stroke="url(#accentGlow)" strokeWidth="10" strokeOpacity="0.25" strokeDasharray="16 12" />
        <circle cx="256" cy="256" r="140" stroke="url(#accentGlow)" strokeWidth="8" strokeOpacity="0.4" />

        {/* Crisp White & Gradient Beamed Musical Note */}
        <g fill="#FFFFFF">
          <ellipse cx="192" cy="340" rx="42" ry="30" transform="rotate(-20 192 340)" />
          <ellipse cx="332" cy="292" rx="42" ry="30" transform="rotate(-20 332 292)" />
          <rect x="218" y="172" width="18" height="168" rx="5" />
          <rect x="358" y="132" width="18" height="158" rx="5" />
          <polygon points="218,202 218,158 376,118 376,162" fill="url(#accentGlow)" />
        </g>
      </svg>
    </div>
  );
};
