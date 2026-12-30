import {
  emptyString,
  unitsExecRgx,
} from '../core/consts.js';

import {
  isArr,
  isUnd,
  isNum,
  parseNumber,
  round,
  abs,
  floor,
  isStr,
  isFnc,
  fromMs,
  toMs,
} from '../core/helpers.js';

import {
  parseEase,
} from '../easings/eases/parser.js';

import {
  parseTimelinePosition,
} from '../timeline/position.js';

import {
  getOriginalAnimatableValue,
} from '../core/values.js';

import {
  registerTargets,
} from '../core/targets.js';

import {
  random,
  createSeededRandom,
  shuffle,
} from './random.js';

import {
  makeTweakable,
} from '../core/globals.js';

/**
 * @import {
 *   StaggerParams,
 *   StaggerFunction,
 *   JSTarget,
 * } from '../types/index.js'
*/

/**
 * @import {
 *   Spring,
 * } from '../easings/spring/index.js'
*/

/**
 * The distance of a grid cell from the start cell, signed along an axis
 * @param  {number} distanceX
 * @param  {number} distanceY
 * @param  {number} distanceZ
 * @param  {boolean} is3D
 * @param  {string} [axis]
 * @return {number}
 * @requires Math.abs(distanceX) <= 1e6 && Math.abs(distanceY) <= 1e6 && Math.abs(distanceZ) <= 1e6
 * @ensures x: implies(axis === 'x', Object.is(result, -distanceX))
 * @ensures y: implies(axis === 'y', Object.is(result, -distanceY))
 * @ensures z: implies(axis === 'z', Object.is(result, -distanceZ))
 * @ensures plain: implies(axis === undefined, result >= 0)
 */
const gridDistance = (distanceX, distanceY, distanceZ, is3D, axis) => {
  if (axis === 'x') return -distanceX;
  if (axis === 'y') return -distanceY;
  if (axis === 'z') return -distanceZ;
  return Math.sqrt(distanceX * distanceX + distanceY * distanceY + (is3D ? distanceZ * distanceZ : 0));
}

/**
 * The step that spreads a range over the distances of the targets
 * @param  {number} start
 * @param  {number} end
 * @param  {number} longest
 * @return {number}
 * @requires Math.abs(start) <= 1e6 && Math.abs(end) <= 1e6 && longest > 0
 * @ensures number: !Number.isNaN(result)
 * @ensures example: implies(start === 0 && end === 100 && longest === 4, result === 25)
 */
const rangeSpacing = (start, end, longest) => (end - start) / longest;

/**
 * @overload
 * @param {number} val
 * @param {StaggerParams} [params]
 * @return {StaggerFunction<number>}
 */

/**
 * @overload
 * @param {string} val
 * @param {StaggerParams} [params]
 * @return {StaggerFunction<string>}
 */

/**
 * @overload
 * @param {[number, number]} val
 * @param {StaggerParams} [params]
 * @return {StaggerFunction<number>}
 */

/**
 * @overload
 * @param {[string, string]} val
 * @param {StaggerParams} [params]
 * @return {StaggerFunction<string>}
 */

/**
 * @param {number|string|[number, number]|[string, string]} val The staggered value or range
 * @param {StaggerParams} [params] The stagger parameters
 * @return {StaggerFunction<number|string>}
 */
const staggerFactory = (val, params = {}) => {
  let values = [];
  let maxValue = 0;
  let cachedOffset;
  let timelineOffset;
  let jitterSamples = null;
  const from = params.from;
  const reversed = params.reversed;
  const ease = params.ease;
  const hasEasing = !isUnd(ease);
  const hasSpring = hasEasing && !isUnd(/** @type {Spring} */(ease).ease);
  const staggerEase = hasSpring ? /** @type {Spring} */(ease).ease : hasEasing ? parseEase(ease) : null;
  const grid = params.grid;
  const autoGrid = grid === true;
  const axis = params.axis;
  const customTotal = params.total;
  const fromFirst = isUnd(from) || from === 0 || from === 'first';
  const fromCenter = from === 'center';
  const fromLast = from === 'last';
  const fromRandom = from === 'random';
  const fromArr = isArr(from);
  const isRange = isArr(val);
  const useProp = params.use;
  const val1 = isRange ? parseNumber(val[0]) : parseNumber(val);
  const val2 = isRange ? parseNumber(val[1]) : 0;
  const unitMatch = unitsExecRgx.exec((isRange ? val[1] : val) + emptyString);
  const start = params.start || 0;
  const seed = params.seed;
  const hasSeed = !isUnd(seed) && seed !== false;
  const rng = hasSeed ? createSeededRandom(seed === true ? 0 : /** @type {number} */(seed)) : random;
  const jitter = params.jitter;
  const hasJitter = !isUnd(jitter);
  const jitterIsArr = isArr(jitter);
  const jitterStart = jitterIsArr ? /** @type {[number,number]} */(jitter)[0] : /** @type {number} */(jitter) || 0;
  const jitterEnd = jitterIsArr ? /** @type {[number,number]} */(jitter)[1] : /** @type {number} */(jitter) || 0;
  let fromIndex = fromFirst ? 0 : isNum(from) ? from : 0;
  return (target, i, t, _, tl) => {
    const [ registeredTarget ] = registerTargets(target);
    const total = isUnd(customTotal) ? t.length : customTotal;
    const customIndex = !isUnd(useProp) ? isFnc(useProp) ? useProp(registeredTarget, i, total) : getOriginalAnimatableValue(registeredTarget, useProp) : false;
    const resolvedIndex = isNum(customIndex) || isStr(customIndex) && isNum(+customIndex) ? +customIndex : i;
    // Fall back to i when resolvedIndex is outside total so values never reads undefined.
    const staggerIndex = resolvedIndex >= 0 && resolvedIndex < total ? resolvedIndex : i;
    if (fromCenter) fromIndex = (total - 1) / 2;
    if (fromLast) fromIndex = total - 1;
    if (!values.length) {
      if (autoGrid) {
        let hasPositions = true;
        let has3D = false;
        let minPosX = Infinity;
        let minPosY = Infinity;
        let minPosZ = Infinity;
        let maxPosX = -Infinity;
        let maxPosY = -Infinity;
        let maxPosZ = -Infinity;
        const pxArr = [];
        const pyArr = [];
        const pzArr = [];
        for (let index = 0; index < total; index++) {
          const el = t[index];
          let px = 0;
          let py = 0;
          let pz = 0;
          let found = false;
          if (el && isFnc(el.getBoundingClientRect)) {
            const rect = el.getBoundingClientRect();
            px = rect.left + rect.width / 2;
            py = rect.top + rect.height / 2;
            found = true;
          } else {
            const obj = /** @type {JSTarget} */(el);
            if (obj && isNum(obj.x) && isNum(obj.y)) {
              px = obj.x;
              py = obj.y;
              if (isNum(obj.z)) {
                pz = obj.z;
                has3D = true;
              }
              found = true;
            }
          }
          if (!found) {
            hasPositions = false;
            break;
          }
          pxArr.push(px);
          pyArr.push(py);
          pzArr.push(pz);
          if (px < minPosX) minPosX = px;
          if (py < minPosY) minPosY = py;
          if (pz < minPosZ) minPosZ = pz;
          if (px > maxPosX) maxPosX = px;
          if (py > maxPosY) maxPosY = py;
          if (pz > maxPosZ) maxPosZ = pz;
        }
        if (hasPositions) {
          let fX = pxArr[0];
          let fY = pyArr[0];
          let fZ = pzArr[0];
          if (fromArr) {
            fX = minPosX + from[0] * (maxPosX - minPosX);
            fY = minPosY + from[1] * (maxPosY - minPosY);
            fZ = has3D ? minPosZ + (from.length >= 3 ? from[2] : .5) * (maxPosZ - minPosZ) : 0;
          } else if (fromCenter) {
            fX = (minPosX + maxPosX) / 2;
            fY = (minPosY + maxPosY) / 2;
            fZ = (minPosZ + maxPosZ) / 2;
          } else if (fromLast) {
            fX = pxArr[total - 1];
            fY = pyArr[total - 1];
            fZ = pzArr[total - 1];
          } else if (isNum(from)) {
            fX = pxArr[from];
            fY = pyArr[from];
            fZ = pzArr[from];
          }
          for (let index = 0; index < total; index++) {
            const distanceX = fX - pxArr[index];
            const distanceY = fY - pyArr[index];
            const distanceZ = fZ - pzArr[index];
            values.push(gridDistance(distanceX, distanceY, distanceZ, has3D, axis));
          }
          let minDist = Infinity;
          for (let index = 0; index < total; index++) {
            const absVal = abs(values[index]);
            if (absVal > 0 && absVal < minDist) minDist = absVal;
          }
          if (minDist > 0 && minDist < Infinity) {
            for (let index = 0; index < total; index++) {
              values[index] = values[index] / minDist;
            }
          }
        } else {
          for (let index = 0; index < total; index++) {
            values.push(abs(fromIndex - index));
          }
        }
      } else {
        for (let index = 0; index < total; index++) {
          if (!grid) {
            values.push(abs(fromIndex - index));
          } else {
            const is3D = grid.length === 3;
            const layerSize = grid[0] * grid[1];
            let fromX, fromY, fromZ;
            if (fromArr) {
              fromX = from[0] * (grid[0] - 1);
              fromY = from[1] * (grid[1] - 1);
              fromZ = is3D ? (from.length >= 3 ? from[2] : .5) * (grid[2] - 1) : 0;
            } else if (fromCenter) {
              fromX = (grid[0] - 1) / 2;
              fromY = (grid[1] - 1) / 2;
              fromZ = is3D ? (grid[2] - 1) / 2 : 0;
            } else {
              fromX = fromIndex % grid[0];
              fromY = floor(fromIndex / grid[0]) % grid[1];
              fromZ = is3D ? floor(fromIndex / layerSize) : 0;
            }
            const toX = index % grid[0];
            const toY = floor(index / grid[0]) % grid[1];
            const toZ = is3D ? floor(index / layerSize) : 0;
            const distanceX = fromX - toX;
            const distanceY = fromY - toY;
            const distanceZ = fromZ - toZ;
            values.push(gridDistance(distanceX, distanceY, distanceZ, is3D, axis));
          }
        }
      }
      maxValue = values[0];
      for (let k = 1; k < total; k++) if (values[k] > maxValue) maxValue = values[k];
      if (staggerEase || reversed) {
        for (let k = 0; k < total; k++) {
          let v = values[k];
          if (staggerEase) v = staggerEase(v / maxValue) * maxValue;
          if (reversed) v = axis ? -v : abs(maxValue - v);
          values[k] = v;
        }
      }
      if (hasJitter) {
        jitterSamples = new Array(total);
        for (let k = 0; k < total; k++) jitterSamples[k] = rng(-1, 1, 4);
      }
      if (fromRandom) values = shuffle(values, rng);
    }
    const spacing = isRange ? rangeSpacing(val1, val2, maxValue) : val1;
    if (isUnd(cachedOffset)) {
      // Add the timeline position after the rounding, so a stagger after the end of a timeline starts at that end.
      const fromTimeline = tl && !isNum(params.start);
      timelineOffset = fromTimeline ? parseTimelinePosition(tl, params.start) : 0;
      cachedOffset = fromTimeline ? 0 : /** @type {number} */(start);
      // A range adds its first value to the start, a missing start included.
      if (isRange) cachedOffset += val1;
    }
    /** @type {string|number} */
    let output = cachedOffset + ((spacing * round(values[staggerIndex], 2)) || 0);
    if (hasJitter) {
      const progress = maxValue ? values[staggerIndex] / maxValue : 0;
      const jitterMagnitude = jitterStart + (jitterEnd - jitterStart) * progress;
      output = /** @type {number} */(output) + jitterSamples[staggerIndex] * jitterMagnitude;
    }
    // Round to 7 decimals, so .02 plus 2 times .05 gives .12 and not 0.12000000000000001.
    output = round(/** @type {number} */(output), 7);
    // Add in ms, so .02 s plus .1 s gives 120 ms like 20 ms plus 100 ms.
    if (timelineOffset) output = fromMs(timelineOffset + toMs(output));
    if (params.modifier) output = params.modifier(/** @type {number} */(output));
    if (unitMatch) output = `${output}${unitMatch[2]}`;
    return output;
  }
}

/** Creates a stagger function that distributes a value across the targets of an animation. */
export const stagger = /** @type {typeof staggerFactory} */(makeTweakable('Stagger', 'stagger', staggerFactory));
