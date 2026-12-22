'use client';

import { useId } from 'react';

type BrandMarkProps = {
  className?: string;
  /** Colour of the circle. Defaults to the current text colour. */
  circleClassName?: string;
  /** Colour of the arrowhead. Defaults to the theme's primary colour (gold on navy, emerald on ivory). */
  arrowClassName?: string;
  title?: string;
};

/**
 * Scale with Olaiya mark: an S cut through a circle, its top stroke leaving the circle as an arrow.
 * Geometry matches the Dec 2026 brand guideline (viewBox 390 x 450, full circle).
 */
export function BrandMark({
  className,
  circleClassName = 'fill-current',
  arrowClassName = 'fill-primary',
  title = 'Scale with Olaiya',
}: BrandMarkProps) {
  const maskId = `swo-mark-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 390 450" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <mask id={maskId}>
          <rect width="390" height="450" fill="#fff" />
          <polygon points="57,265 317,5 393,5 205,193 355,193 167,505 102,505 247,265" fill="#000" />
        </mask>
      </defs>
      <circle cx="195" cy="255" r="195" className={circleClassName} mask={`url(#${maskId})`} />
      <polygon points="249,29 331,111 360,0" className={arrowClassName} />
    </svg>
  );
}

export default BrandMark;
