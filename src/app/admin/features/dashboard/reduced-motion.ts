/** Whether the user asked the system for less motion. CSS handles its own; this is for script. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
