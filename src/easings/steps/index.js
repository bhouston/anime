import {
  makeTweakable,
} from '../../core/globals.js';

/**
 * @import {
 *   EasingFunction,
 * } from '../../types/index.js'
*/

/**
 * @param  {number} t
 * @param  {number} steps
 * @param  {boolean} [fromStart]
 * @return {number}
 * @requires !Number.isNaN(t) && Number.isInteger(steps) && 1 <= steps && steps <= 1000
 * @ensures start: implies(t <= 0, result === 0)
 * @ensures single: implies(steps === 1 && t >= 1, result === 1)
 */
const stepAt = (t, steps, fromStart) => {
  const scaled = (t < 0 ? 0 : t > 1 ? 1 : t) * steps;
  return (fromStart ? Math.ceil(scaled) : Math.floor(scaled)) * (1 / steps);
}

/**
 * Steps ease implementation https://developer.mozilla.org/fr/docs/Web/CSS/transition-timing-function
 * Only covers 'end' and 'start' jumpterms
 * @param  {Number} steps
 * @param  {Boolean} [fromStart]
 * @return {EasingFunction}
 */
const stepsFactory = (steps = 10, fromStart) => {
  return t => stepAt(t, steps, fromStart);
}

/** Creates an easing that moves in equal steps. */
export const steps = /** @type {typeof stepsFactory} */(makeTweakable('Ease', 'steps', stepsFactory));
