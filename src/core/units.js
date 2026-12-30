import {
  doc,
  valueTypes,
} from './consts.js';

import {
  isUnd,
} from './helpers.js';

const angleUnitsMap = { 'deg': 1, 'rad': 180 / Math.PI, 'turn': 360 };
const convertedValuesCache = {};

/**
 * @param  {number} value
 * @param {'deg'|'rad'|'turn'} currentUnit
 * @param {'deg'|'rad'|'turn'} unit
 * @return {number}
 * @requires Math.abs(value) <= 1e6
 * @ensures zero: implies(value === 0, result === 0)
 */
const convertAngle = (value, currentUnit, unit) => value * angleUnitsMap[currentUnit] / angleUnitsMap[unit];

/**
* @import {
*   DOMTarget,
* } from '../types/index.js'
*/

/**
 * @param  {DOMTarget} el
 * @param  {number} currentNumber
 * @param  {string} currentUnit
 * @param  {string} unit
 * @param  {valueTypes} type
 * @param  {boolean} [force]
 * @return {number}
 */
export const convertValueUnit = (el, currentNumber, currentUnit, unit, type, force = false) => {
  if (type === valueTypes.UNIT && currentUnit === unit) { // TODO: Check if checking against the same unit string is necessary
    return currentNumber;
  }
  const cachedKey = currentNumber + currentUnit + unit;
  const cached = convertedValuesCache[cachedKey];
  if (!isUnd(cached) && !force) {
    return cached;
  } else {
    let convertedValue;
    if (currentUnit in angleUnitsMap) {
      convertedValue = convertAngle(currentNumber, /** @type {'deg'|'rad'|'turn'} */(currentUnit), /** @type {'deg'|'rad'|'turn'} */(unit));
    } else {
      const baseline = 100;
      const tempEl = /** @type {DOMTarget} */(el.cloneNode());
      const parentNode = el.parentNode;
      const parentEl = (parentNode && (parentNode !== doc)) ? parentNode : doc.body;
      parentEl.appendChild(tempEl);
      const elStyle = tempEl.style;
      // Measure the unit alone: the display, padding, border, size limits and flex sizing of the element would change the width
      elStyle.cssText += 'display:block;padding:0;border:0;min-width:0;max-width:none;flex:none;';
      elStyle.width = baseline + currentUnit;
      const currentUnitWidth = /** @type {HTMLElement} */(tempEl).offsetWidth || baseline;
      elStyle.width = baseline + unit;
      const newUnitWidth = /** @type {HTMLElement} */(tempEl).offsetWidth || baseline;
      const factor = currentUnitWidth / newUnitWidth;
      parentEl.removeChild(tempEl);
      convertedValue = factor * currentNumber;
    }
    convertedValuesCache[cachedKey] = convertedValue;
    return convertedValue;
  }
}
