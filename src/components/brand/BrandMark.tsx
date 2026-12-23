import { LOGO, MARK } from '../../../tools/free-tools/src/brand';

type BrandProps = {
  className?: string;
  /** Colour of the rising arrow. Defaults to the theme's primary colour (gold on navy, emerald on ivory). */
  arrowClassName?: string;
  title?: string;
};

/** The A mark: the A from OLAIYA with its crossbar redrawn as a rising arrow. For icons and small spaces. */
export function BrandMark({ className, arrowClassName = 'fill-primary', title = 'Scale with Olaiya' }: BrandProps) {
  return (
    <svg viewBox={`0 0 ${MARK.width} ${MARK.height}`} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <path d={MARK.letter} className="fill-current" fillRule="evenodd" />
      <path d={MARK.arrow} className={arrowClassName} fillRule="evenodd" />
    </svg>
  );
}

/** Primary logo: SCALE WITH between two lines, above OLAIYA. Keep it at least 160px wide (h-10 or taller). */
export function BrandLogo({ className, arrowClassName = 'fill-primary', title = 'Scale with Olaiya' }: BrandProps) {
  return (
    <svg viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      {LOGO.small.map((d) => <path key={d.slice(0, 20)} d={d} className={arrowClassName} />)}
      <path d={LOGO.word} className="fill-current" fillRule="evenodd" />
      <path d={LOGO.arrow} className={arrowClassName} fillRule="evenodd" />
    </svg>
  );
}

/** OLAIYA alone in one tone, for large quiet backgrounds. */
export function BrandWord({ className }: { className?: string }) {
  return (
    <svg viewBox="0 60 1000 175" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d={`${LOGO.word}${LOGO.arrow}`} className="fill-current" fillRule="evenodd" />
    </svg>
  );
}

export default BrandMark;
