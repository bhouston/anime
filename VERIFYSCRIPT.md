# VerifyScript contracts

This branch adds [VerifyScript](https://verifyscript.org) contracts to the calculations of Anime.js: time, easing, color, random, stagger, draggable and SVG values.

```sh
npx verifyscript@0.0.22 check --isolated \
  src/adapters/three/object3d.js \
  src/adapters/three/resolvers.js \
  src/animation/animation.js \
  src/core/clock.js \
  src/core/colors.js \
  src/core/consts.js \
  src/core/helpers.js \
  src/core/transforms.js \
  src/core/units.js \
  src/core/values.js \
  src/draggable/draggable.js \
  src/draggable/proxy.js \
  src/easings/cubic-bezier/index.js \
  src/easings/eases/parser.js \
  src/easings/none.js \
  src/easings/spring/index.js \
  src/easings/steps/index.js \
  src/engine/engine.js \
  src/events/scroll.js \
  src/layout/layout.js \
  src/svg/drawable.js \
  src/svg/morphto.js \
  src/svg/motionpath.js \
  src/text/scramble.js \
  src/text/split.js \
  src/timeline/timeline.js \
  src/timer/timer.js \
  src/utils/number.js \
  src/utils/random.js \
  src/utils/stagger.js \
  src/waapi/waapi.js
```

The check verifies 91 functions and methods with no diagnostics.

`--isolated` checks one file at a time and skips functions without contracts. An isolated arrow function cannot use anything from another file, and most classes here work with DOM elements, callbacks or methods that return `this`. The branch therefore moves some calculations into small functions of the same file, which the public functions use. For example, `Timer.alternate` uses `turnsTo`, and `stagger` uses `gridDistance` and `rangeSpacing`. The JSDoc types say `number`, `string` and `boolean`, as VerifyScript needs. The behavior does not change.

The contracts cover:

- numbers: clamping, rounding, snapping, interpolation, angles and random integers
- time: iterations, durations, progress, speed, frame rate and the direction after a turn
- easing functions, steps and the parameters of a spring
- color channels, hues and the tests for color formats
- stagger distances, the bounds of draggable objects, scroll progress, motion paths, morphing and scrambled text

A `@requires` clause that names an unusual limit, such as `seed !== 0` in `usesSeed`, marks input for which the code does not keep its promise.
