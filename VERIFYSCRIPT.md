# VerifyScript contracts

This branch adds [VerifyScript](https://verifyscript.org) contracts to the calculations of Anime.js: time, easing, color, random, stagger, draggable and SVG values.

```sh
npm ci --ignore-scripts
npm run verify
```

The batch review verified 82 of the 91 tracked contract proofs. The remaining 9 proofs are still unresolved.

The isolated check selects functions with contracts. An isolated arrow function cannot use anything from another file, and most classes here work with DOM elements, callbacks or methods that return `this`. The branch therefore moves some calculations into small functions of the same file, which the public functions use. For example, `Timer.alternate` uses `turnsTo`, and `stagger` uses `gridDistance` and `rangeSpacing`. The JSDoc types say `number`, `string` and `boolean`, as VerifyScript needs. The behavior does not change.

The contracts cover:

- numbers: clamping, rounding, snapping, interpolation, angles and random integers
- time: iterations, durations, progress, speed, frame rate and the direction after a turn
- easing functions, steps and the parameters of a spring
- color channels, hues and the tests for color formats
- stagger distances, the bounds of draggable objects, scroll progress, motion paths, morphing and scrambled text

A `@requires` clause that names an unusual limit, such as `seed !== 0` in `usesSeed`, marks input for which the code does not keep its promise.
