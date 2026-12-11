import { forwardRef } from 'react';

export const IntroOverlay = forwardRef(function IntroOverlay(
  { fullName, tagline, roles },
  ref
) {
  return (
    <div className="intro" id="intro" ref={ref}>
      <span className="it">{fullName}</span>
      <span className="intro-sub">{tagline}</span>
      <span className="ig">{roles}</span>
    </div>
  );
});
