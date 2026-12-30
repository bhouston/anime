import {
  colorFunctionExecRgx,
} from './consts.js';

import {
  isRgb,
  isHex,
  isHsl,
  isOklab,
  isOklch,
  isColorFn,
  isUnd,
  PI,
  cos,
  sin,
} from './helpers.js';

/**
 * @import {
 *   ColorArray,
 * } from '../types/index.js'
*/

/**
 * HEX3 / HEX3A / HEX6 / HEX6A Color value string -> RGBA values array
 * @param  {string} hexValue
 * @return {ColorArray}
 */
const hexToRgba = hexValue => {
  const hexLength = hexValue.length;
  const isShort = hexLength === 4 || hexLength === 5;
  return [
    +('0x' + hexValue[1] + hexValue[isShort ? 1 : 2]),
    +('0x' + hexValue[isShort ? 2 : 3] + hexValue[isShort ? 2 : 4]),
    +('0x' + hexValue[isShort ? 3 : 5] + hexValue[isShort ? 3 : 6]),
    ((hexLength === 5 || hexLength === 9) ? +(+('0x' + hexValue[isShort ? 4 : 7] + hexValue[isShort ? 4 : 8]) / 255).toFixed(3) : 1)
  ]
}

/**
 * @param  {number} p
 * @param  {number} q
 * @param  {number} t
 * @return {number}
 * @requires -1 <= t && t <= 2 && 0 <= p && p <= 1 && 0 <= q && q <= 1
 * @ensures upper: implies(1 / 6 <= t && t < 1 / 2, result === q)
 */
const hue2rgb = (p, q, t) => {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  return t < 1 / 6 ? p + (q - p) * 6 * t :
         t < 1 / 2 ? q :
         t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 :
         p;
}

/**
 * HSL channels 0-1 -> RGBA values array
 * @param  {number} h
 * @param  {number} s
 * @param  {number} l
 * @param  {number} alpha
 * @return {ColorArray}
 */
const hslChannelsToRgba = (h, s, l, alpha) => {
  const q = l < .5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    alpha,
  ];
}

/**
 * Gamma encoded sRGB channel 0-1 -> channel 0-255, clipped to the sRGB gamut
 * @param  {number} c
 * @return {number}
 * @requires !Number.isNaN(c)
 * @ensures inRange: 0 <= result && result <= 255
 * @ensures whole: Number.isInteger(result)
 * @ensures off: implies(c <= 0, result === 0)
 * @ensures full: implies(c >= 1, result === 255)
 */
const srgbChannel = c => Math.round((c < 0 ? 0 : c > 1 ? 1 : c) * 255);

/**
 * Linear sRGB channel 0-1 -> gamma encoded sRGB channel 0-255, clipped to the sRGB gamut
 * @param  {number} linear
 * @return {number}
 * @requires !Number.isNaN(linear)
 * @ensures inRange: 0 <= result && result <= 255
 * @ensures off: implies(linear <= 0, result === 0)
 */
const linearToSrgbChannel = linear => {
  const c = linear < 0 ? 0 : linear > 1 ? 1 : linear;
  return srgbChannel(c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055);
}

/**
 * Gamma encoded channel 0-1 -> linear channel 0-1, the transfer sRGB and Display P3 share
 * @param  {number} c
 * @return {number}
 * @requires 0 <= c && c <= 1
 * @ensures zero: implies(c === 0, result === 0)
 * @ensures dark: implies(c <= .04045, result === c / 12.92)
 * @ensures positive: result >= 0
 */
const srgbToLinear = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);

/**
 * Oklab channels -> RGBA values array
 * @param  {number} L
 * @param  {number} a
 * @param  {number} b
 * @param  {number} alpha
 * @return {ColorArray}
 */
const oklabChannelsToRgba = (L, a, b, alpha) => {
  const l = Math.pow((L + .3963377774 * a + .2158037573 * b), 3);
  const m = Math.pow((L - .1055613458 * a - .0638541728 * b), 3);
  const s = Math.pow((L - .0894841775 * a - 1.291485548 * b), 3);
  return [
    linearToSrgbChannel(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s),
    linearToSrgbChannel(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s),
    linearToSrgbChannel(-.0041960863 * l - .7034186147 * m + 1.707614701 * s),
    alpha,
  ];
}

/**
 * A channel token -> number. A token that is not a number, like 'none', reads as zero and a percentage maps to its reference value
 * @param  {string} token
 * @param  {number} percentReference
 * @return {number}
 * @requires token.length > 0
 * @ensures number: !Number.isNaN(result)
 */
const parseChannel = (token, percentReference) => (token[token.length - 1] === '%' ? parseFloat(token) / 100 * percentReference : parseFloat(token)) || 0;

/**
 * A channel token -> number between zero and its reference value, like CSS clamps it
 * @param  {string} token
 * @param  {number} reference
 * @return {number}
 * @requires token.length > 0 && 0 <= reference && reference <= 1000
 * @ensures inRange: 0 <= result && result <= reference
 */
const clampedChannel = (token, reference) => {
  const channel = parseChannel(token, reference);
  return channel < 0 ? 0 : channel > reference ? reference : channel;
}

/**
 * A hue token -> turns, a number without unit reads as degrees
 * @param  {string} token
 * @return {number}
 * @requires token.length > 0
 * @ensures number: !Number.isNaN(result)
 */
const parseHue = token => parseChannel(token, 360) / (token.endsWith('turn') ? 1 : token.endsWith('grad') ? 400 : token.endsWith('rad') ? 2 * Math.PI : 360);

/**
 * All in one color converter that converts a color string value into an array of RGBA values
 * @param  {String} colorString
 * @return {ColorArray}
 */
export const convertColorStringValuesToRgbaArray = colorString => {
  // Read the channel tokens, a color function starts them with its color space name.
  // One exec with capture groups, a global match of the tokens cost 11 percent on color setup.
  const tokens = colorFunctionExecRgx.exec(colorString);
  if (!tokens) return isHex(colorString) ? hexToRgba(colorString) : [0, 0, 0, 1];
  const first = isColorFn(colorString) ? 2 : 1;
  const t0 = tokens[first], t1 = tokens[first + 1], t2 = tokens[first + 2], t3 = tokens[first + 3];
  const alpha = isUnd(t3) ? 1 : clampedChannel(t3, 1);
  if (isRgb(colorString)) return [clampedChannel(t0, 255), clampedChannel(t1, 255), clampedChannel(t2, 255), alpha];
  if (isHsl(colorString)) return hslChannelsToRgba(parseHue(t0), clampedChannel(t1, 100) / 100, clampedChannel(t2, 100) / 100, alpha);
  // Scale a, b and chroma percentages to .4, their peak in oklab and oklch.
  if (isOklab(colorString)) return oklabChannelsToRgba(parseChannel(t0, 1), parseChannel(t1, .4), parseChannel(t2, .4), alpha);
  if (isOklch(colorString)) {
    const chroma = parseChannel(t1, .4);
    const hue = parseHue(t2) * 2 * PI;
    return oklabChannelsToRgba(parseChannel(t0, 1), chroma * cos(hue), chroma * sin(hue), alpha);
  }
  if (first === 2) {
    const space = tokens[1];
    const c0 = parseChannel(t0, 1), c1 = parseChannel(t1, 1), c2 = parseChannel(t2, 1);
    if (space === 'srgb') return [srgbChannel(c0), srgbChannel(c1), srgbChannel(c2), alpha];
    if (space === 'srgb-linear') return [linearToSrgbChannel(c0), linearToSrgbChannel(c1), linearToSrgbChannel(c2), alpha];
    if (space === 'display-p3') {
      const r = srgbToLinear(c0), g = srgbToLinear(c1), b = srgbToLinear(c2);
      return [
        linearToSrgbChannel(1.2249401762805 * r - .2249401762805 * g),
        linearToSrgbChannel(-.042056954709 * r + 1.042056954709 * g),
        linearToSrgbChannel(-.01963755459 * r - .07863604555 * g + 1.09827360014 * b),
        alpha,
      ];
    }
  }
  return [0, 0, 0, 1];
}
