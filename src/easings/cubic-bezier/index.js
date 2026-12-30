import {
  none,
} from '../none.js';

import {
  makeTweakable,
} from '../../core/globals.js';

/**
 * @import {
 *   EasingFunction,
 * } from '../../types/index.js'
*/

/**
 * Cubic Bezier solver adapted from https://github.com/gre/bezier-easing
 * (c) 2014 Gaëtan Renaudeau
 */

/**
 * @param  {number} aT
 * @param  {number} aA1
 * @param  {number} aA2
 * @return {number}
 * @requires Number.isFinite(aT) && Math.abs(aA1) <= 1e6 && Math.abs(aA2) <= 1e6
 * @ensures start: implies(aT === 0 && aA1 === 0 && aA2 === 0, result === 0)
 * @ensures middle: implies(aT === 0.5 && aA1 === 0 && aA2 === 1, result === 0.5)
 */
const calcBezier = (aT, aA1, aA2) => (((1 - 3 * aA2 + 3 * aA1) * aT + (3 * aA2 - 6 * aA1)) * aT + (3 * aA1)) * aT;

/**
 * @param  {number} aX
 * @param  {number} mX1
 * @param  {number} mX2
 * @return {number}
 */
const binarySubdivide = (aX, mX1, mX2) => {
  let aA = 0, aB = 1, currentX, currentT, i = 0;
  do {
    currentT = aA + (aB - aA) / 2;
    currentX = calcBezier(currentT, mX1, mX2) - aX;
    if (currentX > 0) {
      aB = currentT;
    } else {
      aA = currentT;
    }
  } while (Math.abs(currentX) > .0000001 && ++i < 100);
  return currentT;
}

/**
 * @param  {Number} [mX1] The x coordinate of the first point
 * @param  {Number} [mY1] The y coordinate of the first point
 * @param  {Number} [mX2] The x coordinate of the second point
 * @param  {Number} [mY2] The y coordinate of the second point
 * @return {EasingFunction}
 */

const cubicBezierFactory = (mX1, mY1, mX2, mY2) =>
  t => t === 0 || t === 1 ? t :
  calcBezier(binarySubdivide(t, mX1, mX2), mY1, mY2);

const tweakableCubicBezier = makeTweakable('Ease', 'cubicBezier', cubicBezierFactory);

export const cubicBezier = (mX1 = 0.5, mY1 = 0.0, mX2 = 0.5, mY2 = 1.0) =>
  (mX1 === mY1 && mX2 === mY2) ? none :
  /** @type {EasingFunction} */(tweakableCubicBezier(mX1, mY1, mX2, mY2));
