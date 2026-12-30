import {
  makeTweakable,
} from '../core/globals.js';

/**
 * @typedef {Object} RandomParams
 * @property {number} [min]
 * @property {number} [max]
 * @property {number} [decimals]
 * @property {number|false} [seed] A number seeds a deterministic sequence, false or omitted is unseeded.
 * @property {boolean} [perTarget] When true the call returns a generator anime invokes once per target.
 */

/**
 * A 2-arg numeric RNG, the form randomPick and shuffle call.
 * @callback RandomFunction
 * @param {number} min
 * @param {number} max
 * @return {number}
 */

let _seed = 0;

/**
 * Spreads a draw in [0, 1) over min to max (inclusive), in steps of 1 / m
 * @param  {number} draw
 * @param  {number} min
 * @param  {number} max
 * @param  {number} m
 * @return {number}
 * @requires 0 <= draw && draw < 1 && m === 1
 * @requires Number.isInteger(min) && Number.isInteger(max) && Math.abs(min) <= 1e6 && Math.abs(max) <= 1e6 && min <= max
 * @ensures single: implies(min === 0 && max === 0, result === 0)
 * @ensures example: implies(draw === 0.5 && min === 0 && max === 1, result === 1)
 */
const spreadDraw = (draw, min, max, m) => Math.floor((draw * (max - min + (1 / m)) + min) * m) / m;

/**
 * Generates a random number between min and max (inclusive) with optional decimal precision.
 * @param  {number} [min=0]
 * @param  {number} [max=1]
 * @param  {number} [decimalLength=0]
 * @return {number}
 * @requires Number.isInteger(min) && Number.isInteger(max) && Math.abs(min) <= 1e6 && Math.abs(max) <= 1e6 && min <= max && decimalLength === 0
 * @ensures single: implies(min === 0 && max === 0, result === 0)
 */
const randomNumber = (min = 0, max = 1, decimalLength = 0) => {
  return spreadDraw(Math.random(), min, max, Math.pow(10, decimalLength));
}

/**
 * Creates a seeded pseudorandom generator with the same API as random. Positional args draw a number,
 * a params object draws a number, or a per target generator with perTarget. min, max and decimals can
 * be overridden per call.
 *
 * @param  {number} [seed] The seed value, undefined advances a shared counter.
 * @param  {number} [seededMin=0] Default minimum of the returned generator.
 * @param  {number} [seededMax=1] Default maximum of the returned generator.
 * @param  {number} [seededDecimalLength=0] Default decimal places of the returned generator.
 */
export const createSeededRandom = (seed, seededMin = 0, seededMax = 1, seededDecimalLength = 0) => {
  let t = seed === undefined ? _seed++ : seed;
  const draw = (min, max, decimalLength) => {
    t += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return spreadDraw(((t ^ t >>> 14) >>> 0) / 4294967296, min, max, Math.pow(10, decimalLength));
  }
  /**
   * @overload
   * @param {number} [min]
   * @param {number} [max]
   * @param {number} [decimalLength]
   * @return {number}
   *
   * @overload
   * @param {RandomParams & {
   *   perTarget: true,
   * }} opts
   * @return {() => number}
   *
   * @overload
   * @param {RandomParams & {
   *   perTarget?: false,
   * }} opts
   * @return {number}
   *
   * @overload
   * @param {RandomParams} opts
   * @return {number | (() => number)}
   *
   * @param {number|RandomParams} [minOrOpts]
   * @param {number} [max]
   * @param {number} [decimalLength]
   * @return {number | (() => number)}
   */
  function rng(minOrOpts = seededMin, max = seededMax, decimalLength = seededDecimalLength) {
    if (minOrOpts !== null && typeof minOrOpts === 'object') {
      const opts = minOrOpts;
      const optsMin = opts.min == null ? seededMin : opts.min;
      const optsMax = opts.max == null ? seededMax : opts.max;
      const optsDecimals = opts.decimals == null ? seededDecimalLength : opts.decimals;
      return opts.perTarget ? () => draw(optsMin, optsMax, optsDecimals) : draw(optsMin, optsMax, optsDecimals);
    }
    return draw(minOrOpts, max, decimalLength);
  }
  return rng;
}

/**
 * Creates the per draw generator for a params object, seeded when seed is a number, unseeded otherwise.
 * @param  {RandomParams} opts
 * @return {() => number}
 */
const createRandomGenerator = (opts) => {
  const min = opts.min == null ? 0 : opts.min;
  const max = opts.max == null ? 1 : opts.max;
  const decimals = opts.decimals == null ? 0 : opts.decimals;
  if (opts.seed === undefined || opts.seed === false) return () => randomNumber(min, max, decimals);
  const rng = createSeededRandom(/** @type {number} */(opts.seed), min, max, decimals);
  return () => /** @type {number} */(rng());
}

/**
 * Draws one value, or returns a per target generator when perTarget is set.
 * @param {RandomParams} opts
 */
const resolveRandomFromOpts = (opts) => {
  const generator = createRandomGenerator(opts);
  return opts.perTarget ? generator : generator();
}

const randomTweakable = makeTweakable('Random', 'random', resolveRandomFromOpts);

/**
 * Generates a random number between min and max (inclusive) with optional decimal precision. Passing a
 * params object instead of positional args returns a value shared across targets, or a per target
 * generator when perTarget is true.
 *
 * @overload
 * @param {number} [min]
 * @param {number} [max]
 * @param {number} [decimalLength]
 * @return {number}
 *
 * @overload
 * @param {RandomParams & {
 *   perTarget: true,
 * }} opts
 * @return {() => number}
 *
 * @overload
 * @param {RandomParams & {
 *   perTarget?: false,
 * }} opts
 * @return {number}
 *
 * @overload
 * @param {RandomParams} opts
 * @return {number | (() => number)}
 *
 * @param  {number|RandomParams} [min=0] The minimum value, or a params object.
 * @param  {number} [max=1] The maximum value, inclusive.
 * @param  {number} [decimalLength=0] Number of decimal places to round to.
 * @return {number | (() => number)} A number, or a per target generator.
 */
export function random(min = 0, max = 1, decimalLength = 0) {
  if (min !== null && typeof min === 'object') return randomTweakable(/** @type {RandomParams} */(min));
  return randomNumber(/** @type {number} */(min), max, decimalLength);
}

/**
 * Picks a random element from an array or a string
 *
 * @template T
 * @overload
 * @param {readonly T[]} items
 * @param {RandomFunction} [rnd]
 * @return {T}
 *
 * @overload
 * @param {string} items
 * @param {RandomFunction} [rnd]
 * @return {string}
 *
 * @template T
 * @overload
 * @param {string | readonly T[]} items
 * @param {RandomFunction} [rnd]
 * @return {string | T}
 *
 * @template T
 * @param    {string | readonly T[]} items - The array or string to pick from
 * @param    {RandomFunction} [rng] - Optional RNG, defaults to random
 * @return   {string | T} A random element from the array or character from the string
 */
export const randomPick = (items, rng = /** @type {RandomFunction} */(random)) => items[rng(0, items.length - 1)];

/**
 * Shuffles an array in-place using the Fisher-Yates algorithm
 * Adapted from https://bost.ocks.org/mike/shuffle/
 *
 * @param  {Array} items - The array to shuffle (will be modified in-place)
 * @param  {RandomFunction} [rng] - Optional RNG, defaults to random
 * @return {Array} The same array reference, now shuffled
 */
export const shuffle = (items, rng = /** @type {RandomFunction} */(random)) => {
  let m = items.length, t, i;
  while (m) { i = rng(0, --m); t = items[m]; items[m] = items[i]; items[i] = t; }
  return items;
}
