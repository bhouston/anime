export {
  snap,
  clamp,
  round,
  lerp,
} from '../core/helpers.js';

/**
 * Rounds a number to fixed decimal places
 * @param {number} v - Value to round
 * @param  {number} decimalLength - Number of decimal places
 * @return {string}
 * @requires Number.isInteger(decimalLength) && 0 <= decimalLength && decimalLength <= 100
 * @ensures result.length > 0
 */
export const roundPad = (v, decimalLength) => (+v).toFixed(decimalLength);

/**
 * Pads the start of a value with a string
 * @param  {number} v - Value to pad
 * @param  {number} totalLength - Target length
 * @param  {string} padString - String to pad with
 * @return {string}
 */
export const padStart = (v, totalLength, padString) => `${v}`.padStart(totalLength, padString);

/**
 * Pads the end of a value with a string
 * @param  {number} v - Value to pad
 * @param  {number} totalLength - Target length
 * @param  {string} padString - String to pad with
 * @return {string}
 */
export const padEnd = (v, totalLength, padString) => `${v}`.padEnd(totalLength, padString);

/**
 * Wraps a value within a range
 * @param  {number} v - Value to wrap
 * @param  {number} min - Minimum boundary
 * @param  {number} max - Maximum boundary
 * @return {number}
 */
export const wrap = (v, min, max) => (((v - min) % (max - min) + (max - min)) % (max - min)) + min;

/**
 * Maps a value from one range to another
 * @param  {number} value - Input value
 * @param  {number} inLow - Input range minimum
 * @param  {number} inHigh - Input range maximum
 * @param  {number} outLow - Output range minimum
 * @param  {number} outHigh - Output range maximum
 * @return {number}
 */
export const mapRange = (value, inLow, inHigh, outLow, outHigh) => outLow + ((value - inLow) / (inHigh - inLow)) * (outHigh - outLow);

/**
 * Converts degrees to radians
 * @param  {number} degrees - Angle in degrees
 * @return {number}
 * @requires Number.isFinite(degrees)
 * @ensures zero: implies(degrees === 0, result === 0)
 * @ensures halfTurn: implies(degrees === 180, result === Math.PI)
 * @ensures sign: implies(degrees >= 0, result >= 0)
 */
export const degToRad = degrees => degrees * Math.PI / 180;

/**
 * Converts radians to degrees
 * @param  {number} radians - Angle in radians
 * @return {number}
 * @requires Number.isFinite(radians)
 * @ensures zero: implies(radians === 0, result === 0)
 * @ensures halfTurn: implies(radians === Math.PI, result === 180)
 * @ensures sign: implies(radians >= 0, result >= 0)
 */
export const radToDeg = radians => radians * 180 / Math.PI;

/**
 * Frame rate independent damped lerp
 * Based on: https://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/
 *
 * @param  {number} start - Starting value
 * @param  {number} end - Target value
 * @param  {number} deltaTime - Delta time in the time unit
 * @param  {number} factor - Interpolation factor in the range [0, 1]
 * @return {number} The interpolated value
 * @requires Math.abs(start) <= 1e12 && Math.abs(end) <= 1e12 && deltaTime >= 0 && 0 <= factor && factor <= 1
 * @ensures none: implies(factor === 0, Object.is(result, start))
 * @ensures full: implies(factor === 1, Object.is(result, end))
 */
export const damp = (start, end, deltaTime, factor) => {
  if (!factor) return start;
  if (factor === 1) return end;
  const amount = 1 - Math.exp(-factor * deltaTime * .1);
  return amount === 1 ? end : amount === 0 ? start : start + (end - start) * amount;
}
