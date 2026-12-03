import { mountActivity } from './activity-stage.js';

const reducedMotion = window.EffepinnaMotionPolicy?.nativeMotionQuery
  ?? matchMedia('(prefers-reduced-motion: reduce)');
const activity = document.querySelector('[data-portfolio-activity]');
if (activity) mountActivity(activity, reducedMotion);
