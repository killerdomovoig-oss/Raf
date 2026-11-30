import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Architectural geometric radar emblem — calibrated 1.35px stroke precision
 */
export function RadarReticleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.65" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.4" />
      <path d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square" />
      <path d="M12 12L17.6 6.4" stroke="#E11D74" strokeWidth="1.6" strokeLinecap="square" />
      <rect x="11" y="11" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

/**
 * Architectural matrix grid icon for dashboard telemetry
 */
export function MatrixGridIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" stroke="currentColor" strokeWidth="1.4" />
      <rect x="13.5" y="3.5" width="7" height="7" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.6" />
      <rect x="3.5" y="13.5" width="7" height="7" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.6" />
      <rect x="13.5" y="13.5" width="7" height="7" stroke="currentColor" strokeWidth="1.4" />
      <rect x="16" y="16" width="2" height="2" fill="#E11D74" />
    </svg>
  );
}

/**
 * Precision optical aperture for AI / intelligence operations
 */
export function ApertureCoreIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon
        points="12,2.8 20,7.4 20,16.6 12,21.2 4,16.6 4,7.4"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="miter"
      />
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.35" />
      <path d="M12 3V8.6M19.8 7.5L15 10.3M19.8 16.5L15 13.7M12 21V15.4M4.2 16.5L9 13.7M4.2 7.5L9 10.3" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.45" />
    </svg>
  );
}

/**
 * Engineered signal trace icon for audience analytics
 */
export function TelemetryTraceIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3.5 19.5H20.5" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.5" />
      <path
        d="M4 15.5L8.5 11L12.5 13.5L19.5 5.5"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="18" y="4" width="3" height="3" fill="#E11D74" />
    </svg>
  );
}

/**
 * Precision node graph icon for automation workflows
 */
export function NodeConduitIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="4" width="5.5" height="5.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="15" y="4" width="5.5" height="5.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9.25" y="14.5" width="5.5" height="5.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 6.75H15M6.25 9.5V12.5H12V14.5M17.75 9.5V12.5H12" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.65" />
    </svg>
  );
}
