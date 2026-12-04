import React, { useState } from 'react';
import { MediaVisualKind } from '../../types/studio';

interface VisualArtworkProps {
  imageUrl?: string;
  visualKind: MediaVisualKind;
  alt: string;
  title?: string;
  accentHex?: string;
  className?: string;
  priority?: boolean;
}

function ProceduralArtworkSvg({
  visualKind,
  accentHex = '#9D8BFF',
  title,
}: {
  visualKind: MediaVisualKind;
  accentHex?: string;
  title?: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#11131B]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 75% 25%, ${accentHex}1F 0%, rgba(17,19,27,0.92) 55%, #08090D 100%)`,
        }}
      />
      <svg
        viewBox="0 0 800 500"
        className="h-full w-full object-cover opacity-90"
        aria-hidden="true"
      >
        <defs>
          <pattern id="ryt-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="rgba(233,233,237,0.06)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="500" fill="url(#ryt-grid-pattern)" />

        {visualKind === 'wireframe_grid' && (
          <g transform="translate(400 250)">
            <rect
              x="-210"
              y="-120"
              width="420"
              height="240"
              rx="8"
              fill="rgba(27,30,41,0.55)"
              stroke="rgba(233,233,237,0.22)"
              strokeWidth="1.5"
            />
            <line x1="-210" y1="-60" x2="210" y2="-60" stroke="rgba(233,233,237,0.14)" />
            <line x1="-60" y1="-60" x2="-60" y2="120" stroke="rgba(233,233,237,0.14)" />
            <rect x="-32" y="-32" width="210" height="120" rx="4" fill="none" stroke={accentHex} strokeWidth="1.5" />
            <circle cx="-135" cy="30" r="34" fill="none" stroke="rgba(233,233,237,0.35)" strokeWidth="1.5" />
          </g>
        )}

        {visualKind === 'waveform_field' && (
          <g>
            {Array.from({ length: 14 }).map((_, index) => {
              const yOffset = 100 + index * 22;
              const amp = 22 + Math.sin(index * 0.6) * 18;
              return (
                <path
                  key={index}
                  d={`M 60 ${yOffset} Q 240 ${yOffset - amp}, 400 ${yOffset} T 740 ${yOffset}`}
                  fill="none"
                  stroke={index % 4 === 0 ? accentHex : 'rgba(233,233,237,0.24)'}
                  strokeWidth={index % 4 === 0 ? '2' : '1'}
                />
              );
            })}
          </g>
        )}

        {visualKind === 'orbital_rings' && (
          <g transform="translate(400 250)">
            <ellipse rx="190" ry="70" transform="rotate(-18)" fill="none" stroke="rgba(233,233,237,0.28)" strokeWidth="1.5" />
            <ellipse rx="190" ry="70" transform="rotate(24)" fill="none" stroke={accentHex} strokeWidth="1.75" />
            <ellipse rx="115" ry="115" fill="none" stroke="rgba(233,233,237,0.18)" strokeDasharray="6 8" />
            <circle cx="0" cy="0" r="44" fill="rgba(27,30,41,0.9)" stroke="rgba(233,233,237,0.45)" strokeWidth="1.5" />
          </g>
        )}

        {visualKind === 'ar_reticle' && (
          <g transform="translate(400 250)">
            <circle cx="0" cy="0" r="120" fill="none" stroke="rgba(233,233,237,0.25)" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="68" fill="none" stroke={accentHex} strokeWidth="1.5" strokeDasharray="10 6" />
            <path d="M-170 -105 H-130 M-170 -105 V-65 M170 -105 H130 M170 -105 V-65 M-170 105 H-130 M-170 105 V65 M170 105 H130 M170 105 V65" stroke="rgba(233,233,237,0.5)" strokeWidth="2" fill="none" />
            <line x1="-22" y1="0" x2="22" y2="0" stroke={accentHex} strokeWidth="1.5" />
            <line x1="0" y1="-22" x2="0" y2="22" stroke={accentHex} strokeWidth="1.5" />
          </g>
        )}

        {visualKind === 'editorial_folio' && (
          <g transform="translate(400 250)">
            <rect x="-150" y="-165" width="300" height="330" rx="6" fill="#171922" stroke="rgba(233,233,237,0.22)" strokeWidth="1.5" />
            <line x1="-110" y1="-165" x2="-110" y2="165" stroke="rgba(233,233,237,0.12)" />
            <polygon points="10,-55 65,-22 65,38 10,70 -45,38 -45,-22" fill="none" stroke={accentHex} strokeWidth="1.75" />
            <line x1="-45" y1="-22" x2="65" y2="38" stroke="rgba(233,233,237,0.25)" />
            <line x1="10" y1="-55" x2="10" y2="70" stroke="rgba(233,233,237,0.25)" />
          </g>
        )}

        {visualKind === 'neural_lattice' && (
          <g transform="translate(400 250)">
            {[
              [-160, -70, 0, -100],
              [-160, -70, 0, 0],
              [-160, 70, 0, 0],
              [-160, 70, 0, 100],
              [0, -100, 160, -40],
              [0, 0, 160, -40],
              [0, 0, 160, 50],
              [0, 100, 160, 50],
            ].map(([x1, y1, x2, y2], idx) => (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={idx % 3 === 0 ? accentHex : 'rgba(233,233,237,0.22)'}
                strokeWidth="1.4"
              />
            ))}
            {[
              [-160, -70],
              [-160, 70],
              [0, -100],
              [0, 0],
              [0, 100],
              [160, -40],
              [160, 50],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="10"
                fill="#08090D"
                stroke={idx === 3 ? accentHex : '#E9E9ED'}
                strokeWidth="2"
              />
            ))}
          </g>
        )}

        {(visualKind === 'geometric_prism' || visualKind === 'image') && (
          <g transform="translate(400 250)">
            <polygon
              points="0,-135 125,-40 80,115 -80,115 -125,-40"
              fill="rgba(27,30,41,0.75)"
              stroke="rgba(233,233,237,0.3)"
              strokeWidth="1.5"
            />
            <polygon
              points="0,-85 78,-22 48,72 -48,72 -78,-22"
              fill="none"
              stroke={accentHex}
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>

      {title && (
        <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#777B89]">
          <span className="truncate font-medium text-[#E9E9ED]/85">{title}</span>
        </div>
      )}
    </div>
  );
}

export function VisualArtwork({
  imageUrl,
  visualKind,
  alt,
  title,
  accentHex = '#9D8BFF',
  className = '',
  priority = false,
}: VisualArtworkProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !failed);

  return (
    <div className={`relative overflow-hidden bg-[#11131B] ${className}`}>
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <ProceduralArtworkSvg visualKind={visualKind} accentHex={accentHex} title={title} />
      )}
    </div>
  );
}
