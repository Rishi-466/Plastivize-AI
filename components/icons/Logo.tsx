import React from 'react';

export const Logo: React.FC<{
  className?: string;
  waveColor1?: string;
  waveColor2?: string;
  textColor?: string;
}> = ({
  className,
  waveColor1 = 'rgb(var(--accent-500))',
  waveColor2 = 'rgb(var(--accent-300))',
  textColor = 'rgb(var(--accent-700))',
}) => (
  <svg
    className={className}
    viewBox="0 0 250 50"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M10 25 C15 10, 25 10, 30 25 S45 40, 50 25"
      style={{ stroke: waveColor1 }}
      fill="transparent"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path
      d="M40 25 C45 10, 55 10, 60 25 S75 40, 80 25"
      style={{ stroke: waveColor2 }}
      fill="transparent"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <text
      x="90"
      y="35"
      fontFamily="'IBM Plex Sans Variable', sans-serif"
      fontSize="28"
      fontWeight="bold"
      style={{ fill: textColor }}
      textLength="156"
      lengthAdjust="spacingAndGlyphs"
    >
      PLASTIVIZE
    </text>
  </svg>
);