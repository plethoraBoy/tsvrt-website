import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SplitText } from "gsap/SplitText";

let registered = false;

/**
 * Registers the GSAP plugins exactly once per browser session.
 * Kept out of module scope so importing this file during SSR is inert.
 */
export function registerGsap() {
  if (registered || typeof window === "undefined") return;

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

export { gsap, ScrollTrigger, ScrollToPlugin, SplitText };
