import React from 'react';

interface StickerArtProps {
  stickerId: string;
  size?: number;
  className?: string;
}

export const StickerArt: React.FC<StickerArtProps> = ({ stickerId, size = 56, className = '' }) => {
  const props = { width: size, height: size, className };

  switch (stickerId) {
    case 'wax-seal':
      return (
        <svg {...props} viewBox="0 0 80 80" fill="none">
          <path
            d="M40 7c6 0 10 3 16 5s12 3 15 9 1 12 2 18-1 13-5 19-10 9-16 12-12 3-18 2-12-5-17-9-8-10-9-16 0-13 3-19 7-11 13-15 10-6 16-6z"
            fill="#9E3A32"
            opacity="0.92"
          />
          <circle cx="40" cy="40" r="21" stroke="#E5B9A8" strokeWidth="1.5" strokeDasharray="2 2" opacity="0.85" />
          <path d="M40 27c-3 5-8 8-8 14a8 8 0 0016 0c0-6-5-9-8-14z" stroke="#F4D7CC" strokeWidth="1.5" fill="none" />
          <circle cx="40" cy="41" r="2.2" fill="#F4D7CC" />
        </svg>
      );

    case 'passport-stamp':
      return (
        <svg {...props} viewBox="0 0 96 64" fill="none">
          <rect x="4" y="4" width="88" height="56" rx="10" stroke="#315463" strokeWidth="2.4" strokeDasharray="5 2" opacity="0.85" />
          <rect x="10" y="10" width="76" height="44" rx="6" stroke="#C16244" strokeWidth="1.2" opacity="0.7" />
          <text x="48" y="29" textAnchor="middle" fill="#315463" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
            ARRIVED
          </text>
          <text x="48" y="44" textAnchor="middle" fill="#C16244" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace" letterSpacing="1">
            2026
          </text>
        </svg>
      );

    case 'vintage-stamp':
      return (
        <svg {...props} viewBox="0 0 72 86" fill="none">
          <rect x="4" y="4" width="64" height="78" fill="#F7EFE1" stroke="#7D5C3E" strokeWidth="2" strokeDasharray="3 3" />
          <rect x="11" y="11" width="50" height="64" stroke="#7D5C3E" strokeWidth="1" opacity="0.6" />
          <circle cx="36" cy="36" r="14" stroke="#A47E52" strokeWidth="1.5" />
          <path d="M22 44c5-7 11-9 14-9s9 2 14 9" stroke="#7D5C3E" strokeWidth="1.4" />
          <text x="36" y="65" textAnchor="middle" fill="#7D5C3E" fontSize="7" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
            POSTAGE
          </text>
        </svg>
      );

    case 'botanical-sprig':
      return (
        <svg {...props} viewBox="0 0 90 60" fill="none">
          <path d="M12 46C28 38 48 26 76 14" stroke="#6D8266" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28 38c-2-9 2-15 8-18-1 8-2 13-8 18z" fill="#8AA082" opacity="0.82" />
          <path d="M40 31c8 2 14 0 18-5-7 0-12 1-18 5z" fill="#A6B89E" opacity="0.85" />
          <path d="M52 24c-2-8 2-14 7-16 0 7-1 12-7 16z" fill="#7E9476" opacity="0.85" />
          <path d="M29 39c7 4 13 4 18 1-6-3-11-4-18-1z" fill="#9CB094" opacity="0.8" />
        </svg>
      );

    case 'compass':
      return (
        <svg {...props} viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="30" stroke="#2E4954" strokeWidth="1.8" />
          <circle cx="40" cy="40" r="24" stroke="#2E4954" strokeWidth="0.9" strokeDasharray="2 3" />
          <path d="M40 12l5 23-5 5-5-5 5-23z" fill="#C16244" />
          <path d="M40 68l-5-23 5-5 5 5-5 23z" fill="#2E4954" opacity="0.85" />
          <path d="M12 40l23-5 5 5-5 5-23-5z" fill="#2E4954" opacity="0.5" />
          <path d="M68 40l-23 5-5-5 5-5 23 5z" fill="#2E4954" opacity="0.5" />
          <circle cx="40" cy="40" r="3" fill="#F4F0E7" stroke="#2E4954" strokeWidth="1.5" />
        </svg>
      );

    case 'map-pin':
      return (
        <svg {...props} viewBox="0 0 64 76" fill="none">
          <path
            d="M32 6C19.8 6 10 15.8 10 28c0 16.5 22 40 22 40s22-23.5 22-40C54 15.8 44.2 6 32 6z"
            fill="#C16244"
            opacity="0.92"
          />
          <circle cx="32" cy="28" r="8.5" fill="#F6EEE6" />
        </svg>
      );

    case 'vintage-plane':
      return (
        <svg {...props} viewBox="0 0 80 60" fill="none">
          <path d="M8 32L70 10L50 50L34 36L8 32z" stroke="#315463" strokeWidth="2" strokeLinejoin="round" fill="#E8F0F2" />
          <path d="M70 10L34 36L36 48L44 41" stroke="#315463" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );

    case 'airmail':
      return (
        <svg {...props} viewBox="0 0 100 44" fill="none">
          <rect x="2" y="2" width="96" height="40" rx="4" fill="#F8F3E9" stroke="#355470" strokeWidth="2" />
          <text x="50" y="26" textAnchor="middle" fill="#B44D3D" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
            AIR MAIL
          </text>
          <path d="M4 34h92" stroke="#355470" strokeWidth="3" strokeDasharray="8 6" opacity="0.65" />
          <path d="M4 10h92" stroke="#B44D3D" strokeWidth="3" strokeDasharray="8 6" opacity="0.65" />
        </svg>
      );

    case 'heart-outline':
      return (
        <svg {...props} viewBox="0 0 72 68" fill="none">
          <path
            d="M36 60s-24-14.5-24-31.5C12 19 19 12 27.5 12c4.8 0 7.2 2.6 8.5 5 1.3-2.4 3.7-5 8.5-5C53 12 60 19 60 28.5 60 45.5 36 60 36 60z"
            stroke="#C46D7E"
            strokeWidth="2.5"
            fill="#F9E3E8"
            fillOpacity="0.65"
          />
        </svg>
      );

    case 'polaroid-heart':
      return (
        <svg {...props} viewBox="0 0 72 72" fill="none">
          <circle cx="36" cy="36" r="30" fill="#FCE9ED" opacity="0.92" />
          <path
            d="M36 52s-16-9.8-16-21.2c0-6.2 4.6-10.8 10.2-10.8 3.2 0 4.8 1.8 5.8 3.5 1-1.7 2.6-3.5 5.8-3.5C47.4 20 52 24.6 52 30.8 52 42.2 36 52 36 52z"
            fill="#D47B8C"
          />
        </svg>
      );

    case 'floral-branch':
      return (
        <svg {...props} viewBox="0 0 90 70" fill="none">
          <path d="M12 58c16-14 34-28 64-44" stroke="#83997E" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="38" r="6" fill="#E8BFC6" opacity="0.85" />
          <circle cx="48" cy="27" r="7" fill="#DFACB5" opacity="0.85" />
          <circle cx="62" cy="19" r="5" fill="#F0D0D5" opacity="0.9" />
          <circle cx="32" cy="38" r="2" fill="#B86E7D" />
          <circle cx="48" cy="27" r="2.2" fill="#B86E7D" />
        </svg>
      );

    case 'washi-tape':
      return (
        <svg {...props} viewBox="0 0 110 34" fill="none">
          <path d="M4 6l102-2-2 26L2 31 4 6z" fill="#E5C89F" opacity="0.78" />
          <path d="M14 6l-2 25M28 5l-2 26M42 5l-2 25M56 5l-2 25M70 5l-2 25M84 4l-2 26M98 4l-2 26" stroke="#FFFFFF" strokeWidth="1" opacity="0.45" />
        </svg>
      );

    case 'paper-clip':
      return (
        <svg {...props} viewBox="0 0 44 82" fill="none">
          <path
            d="M28 18v38a10 10 0 01-20 0V16a14 14 0 0128 0v42a6 6 0 01-12 0V22"
            stroke="#B38D53"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'star-doodle':
      return (
        <svg {...props} viewBox="0 0 68 68" fill="none">
          <path
            d="M34 8l7 17.5L60 27l-14.5 12 4.5 18.5L34 47.5 18 57.5 22.5 39 8 27l19-1.5L34 8z"
            fill="#F6E1B5"
            stroke="#C99449"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'sunny-badge':
      return (
        <svg {...props} viewBox="0 0 72 72" fill="none">
          <circle cx="36" cy="36" r="16" fill="#F2C063" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="36"
              y1="9"
              x2="36"
              y2="16"
              stroke="#D99B43"
              strokeWidth="2.6"
              strokeLinecap="round"
              transform={`rotate(${deg} 36 36)`}
            />
          ))}
        </svg>
      );

    case 'smile-pin':
      return (
        <svg {...props} viewBox="0 0 68 68" fill="none">
          <circle cx="34" cy="34" r="26" fill="#F8DFD3" stroke="#C87B5A" strokeWidth="2.2" />
          <circle cx="25" cy="28" r="2.6" fill="#8C4E34" />
          <circle cx="43" cy="28" r="2.6" fill="#8C4E34" />
          <path d="M22 40c3.2 5.5 8 8 12 8s8.8-2.5 12-8" stroke="#8C4E34" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'sparkle-gold':
      return (
        <svg {...props} viewBox="0 0 68 68" fill="none">
          <path d="M34 6c2 16 12 26 28 28-16 2-26 12-28 28-2-16-12-26-28-28 16-2 26-12 28-28z" fill="#C9A96E" />
          <circle cx="52" cy="18" r="2.5" fill="#E6CFA0" />
        </svg>
      );

    case 'star-sparkle':
      return (
        <svg {...props} viewBox="0 0 64 64" fill="none">
          <path d="M32 6l4 22 22 4-22 4-4 22-4-22-22-4 22-4 4-22z" fill="#B97A56" opacity="0.88" />
        </svg>
      );

    case 'minimal-circle':
      return (
        <svg {...props} viewBox="0 0 60 60" fill="none">
          <circle cx="30" cy="30" r="22" fill="#E6DDD0" opacity="0.7" />
          <circle cx="30" cy="30" r="10" fill="#B97A56" opacity="0.85" />
        </svg>
      );

    case 'minimal-line':
      return (
        <svg {...props} viewBox="0 0 110 24" fill="none">
          <line x1="6" y1="12" x2="104" y2="12" stroke="#8E867B" strokeWidth="1.2" />
          <circle cx="55" cy="12" r="3.5" fill="#8E867B" />
        </svg>
      );

    case 'editorial-tag':
      return (
        <svg {...props} viewBox="0 0 96 34" fill="none">
          <rect x="2" y="2" width="92" height="30" rx="2" fill="#C85A3F" />
          <text x="48" y="21" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif" letterSpacing="2">
            FEATURE
          </text>
        </svg>
      );

    default:
      return (
        <svg {...props} viewBox="0 0 60 60" fill="none">
          <circle cx="30" cy="30" r="20" fill="#E6DDD0" />
        </svg>
      );
  }
};
