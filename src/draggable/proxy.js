const noop = () => {};

/**
 * @param  {number} x
 * @param  {number} y
 * @param  {number} width
 * @param  {number} height
 * @return {{ top: number, right: number, bottom: number, left: number }}
 * @requires Math.abs(x) <= 1e9 && Math.abs(y) <= 1e9 && 0 <= width && width <= 1e9 && 0 <= height && height <= 1e9
 * @ensures top: Object.is(result.top, y)
 * @ensures vertical: result.top <= result.bottom
 */
const boxToRect = (x, y, width, height) => ({
  top: y,
  right: x,
  bottom: y + height,
  left: x + width,
});

/**
 * @typedef {Object} ProxiedBox
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

export class DOMProxy {
  /** @param {ProxiedBox} el */
  constructor(el) {
    /** @type {ProxiedBox} */
    this.el = el;
    this.zIndex = 0;
    this.parentElement = null;
    this.classList = {
      add: noop,
      remove: noop,
    }
  }

  /**
   * @returns {number}
   */
  get x() { return this.el.x || 0 };
  /**
   * @param {number} v
   */
  set x(v) { this.el.x = v };

  /**
   * @returns {number}
   */
  get y() { return this.el.y || 0 };
  /**
   * @param {number} v
   */
  set y(v) { this.el.y = v };

  /**
   * @returns {number}
   */
  get width() { return this.el.width || 0 };
  /**
   * @param {number} v
   */
  set width(v) { this.el.width = v };

  /**
   * @returns {number}
   */
  get height() { return this.el.height || 0 };
  /**
   * @param {number} v
   */
  set height(v) { this.el.height = v };

  /**
   * @returns {{ top: number, right: number, bottom: number, left: number }}
   */
  getBoundingClientRect() {
    return boxToRect(this.x, this.y, this.width, this.height);
  }
}
