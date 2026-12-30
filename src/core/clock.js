import {
  maxFps,
  tickModes,
} from './consts.js';

import {
  defaults,
} from './globals.js';

import {
  fromMs,
} from './helpers.js';

// VerifyScript checks a class together with its own file only, so this value repeats the one in consts.js.
const minRate = 1e-7;
const tickNone = 0;
const tickAuto = 1;

/**
 * @import {
 *   Tickable,
 *   Tween,
 * } from '../types/index.js'
*/

/**
 * @param  {number} lead
 * @param  {number} longest
 * @return {number}
 * @requires !Number.isNaN(lead) && 0 <= longest
 * @ensures inRange: 0 <= result && result <= longest
 * @ensures unchanged: implies(0 <= lead && lead <= longest, result === lead)
 */
const clampLead = (lead, longest) => lead < 0 ? 0 : lead > longest ? longest : lead;

/*
 * Base class to control framerate and playback rate.
 * Inherited by Engine, Timer, Animation and Timeline.
 */
export class Clock {

  /** @param {number} [initTime] */
  constructor(initTime = 0) {
    // Start _deltaTime as negative zero so V8 stores it as a double, then reset it to zero, see the Timer constructor.
    /** @type {number} */
    this._deltaTime = -0;
    this._deltaTime = 0;
    /** @type {number} */
    this._currentTime = initTime;
    /** @type {number} */
    this._lastTickTime = initTime;
    /** @type {number} */
    this._startTime = initTime;
    // Start _skippedTime as negative zero so V8 stores it as a double, a timer then keeps its class at its first decimal time.
    /** @type {number} */
    this._skippedTime = -0;
    this._skippedTime = 0;
    /** @type {number} */
    this._fps = maxFps;
    /** @type {number} */
    this._speed = 1;
    /** @type {boolean} */
    this._hasChildren = false;
    /** @type {Tickable|Tween} */
    this._head = null;
    /** @type {Tickable|Tween} */
    this._tail = null;
  }

  get deltaTime() {
    return fromMs(this._deltaTime);
  }

  /**
   * @returns {number}
   * @ensures Object.is(result, this._fps)
   */
  get fps() {
    return this._fps;
  }

  set fps(frameRate) {
    const fr = +frameRate;
    const fps = fr < minRate ? minRate : fr;
    if (fps > defaults.frameRate) defaults.frameRate = fps;
    this._fps = fps;
  }

  /**
   * @returns {number}
   * @ensures Object.is(result, this._speed)
   */
  get speed() {
    return this._speed;
  }

  /**
   * @param {number} playbackRate
   * @requires !Number.isNaN(playbackRate)
   * @ensures positive: this._speed >= 1e-7
   * @ensures given: implies(playbackRate >= 1e-7, this._speed === playbackRate)
   */
  set speed(playbackRate) {
    const pbr = +playbackRate;
    this._speed = pbr < minRate ? minRate : pbr;
  }

  /**
   * @param  {number} time
   * @param  {number} [period] The time since the previous frame of the display
   * @returns {number}
   */
  requestTick(time, period = 1000 / this._fps) {
    const frameDuration = 1000 / this._fps;
    const elapsed = time - this._lastTickTime;
    // Tick the frame nearest to the next slot, a frame less than half a display frame before the slot is nearer than the frame after it.
    // A display slower than the frame rate ticks each frame, a second call at the same time has no display frame and does not tick.
    const tolerance = (period < frameDuration ? period : frameDuration) * .5;
    if (elapsed + tolerance < frameDuration) return tickNone;
    // Move the slots back by the time an early frame comes before its slot, up to 1% of a frame, so a display up to 1% faster than the frame rate skips no frame.
    const lead = clampLead(frameDuration - elapsed, frameDuration * .01);
    // Keep the slots for a frame up to 1.5 tolerances late so the noise of a frame time loses no update, a larger factor gives two short intervals after a late frame.
    const isNearSlot = elapsed < frameDuration + tolerance * 1.5;
    // Move the slots by one frame of the frame rate, so a faster display keeps the frame rate.
    // Start them at a later frame, so the stale slots of a timer that ran without a limit give no update right after it.
    this._lastTickTime = isNearSlot ? this._lastTickTime + frameDuration - lead : time;
    return tickAuto;
  }

}
