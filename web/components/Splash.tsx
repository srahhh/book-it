import { DIP, DIP_BOX, Logotype } from "./Brand";

/**
 * The loading screen (Figma: "App loading Animation"). On a phone's first open of a session the
 * book unfolds, a pair of eyes opens in the dark, blinks and glances left and right, then the grey
 * folds up into the strip at the top of the screen and the app is there.
 * Pure CSS; SPLASH_SCRIPT (in <head>) skips it on later page loads, wide screens and reduced motion.
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="sp-page" />
      <div className="sp-band">
        <Logotype className="sp-type" />
        <svg className="sp-eyes" viewBox="0 0 100 64">
          <g className="sp-eye"><ellipse cx="27" cy="34" rx="21" ry="27" transform="rotate(-8 27 34)" />
            <circle className="sp-pupil" cx="19" cy="46" r="10" /></g>
          <g className="sp-eye"><ellipse cx="72" cy="30" rx="21" ry="27" transform="rotate(-8 72 30)" />
            <circle className="sp-pupil" cx="64" cy="42" r="10" /></g>
        </svg>
        <svg className="sp-dip" viewBox={DIP_BOX} preserveAspectRatio="none"><path d={DIP} /></svg>
      </div>
    </div>
  );
}

/** Runs before first paint: show the splash once per session, on phone-sized screens, unless motion is reduced. */
export const SPLASH_SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem('bk-splash')||innerWidth>=960||matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('nosplash')}else{sessionStorage.setItem('bk-splash','1')}}catch(e){document.documentElement.classList.add('nosplash')}`;
