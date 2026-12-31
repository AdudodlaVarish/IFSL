# IFSL · Intuition First, Solve Later

The homepage previews how a determinant changes when a square flips. Drag the lesson scrollbar or scroll sideways with a trackpad to browse the lessons.

## Direct links for class

Append `#determinant`, `#line-integrals`, `#curl`, or `#surface` to the site URL to open an experiment directly. Press Escape to return home.

### Line integrals in 2D

Follow a cart through a force field. Compare work with, across, and against the force, then use the dot product to add the work along short pieces of a curve. Two routes with the same endpoints give different totals. Close them into a lap, drag the coral corner to resize it, or reverse it to compare signed circulation. The timeline lets you pause and scrub any scene. You can open the curl lesson from the last scene.

The work and circulation examples draw on [OpenStax’s Line Integrals](https://openstax.org/books/calculus-volume-3/pages/6-2-line-integrals) and [Green’s Theorem](https://openstax.org/books/calculus-volume-3/pages/6-4-greens-theorem).

### Curl in 2D

Start with the counterclockwise lap from Line Integrals. Change the loop size to compare circulation, area, and their ratio. Reverse the flow to see the sign of that ratio change while the lap stays counterclockwise. In the fourth scene, use the Derivation slider to follow the two signed edge contributions as a square shrinks to its axle. In the final scene, drag the wheel or use the arrow keys to measure curl at different points. Play and Pause control the animation, and Back and Next keep your place in each unfinished scene. The walkthrough starts paused when reduced motion is enabled.

The lesson draws on [OpenStax’s Divergence and Curl](https://openstax.org/books/calculus-volume-3/pages/6-5-divergence-and-curl) and [MIT OpenCourseWare’s Two Dimensional Curl](https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/03ff53bca18dc4b2ea725a9be4215517_MIT18_02SC_notes_33.pdf).

### Sine surface

On the graph of $z=a\sin(x)\cos(y)$, the gold section at $y=0$ traces $z=a\sin(x)$. Try setting the amplitude to zero, then reversing its sign. What happens to each peak and valley?

The vertex shader evaluates the surface and its normals on a fixed mesh. The fragment shader draws the grid and cross-section. Autonomous motion pauses offscreen and starts disabled for reduced-motion preferences.

### Determinant playground

Drag the colored dots on the grid to reshape the unit square. The readouts show the signed determinant and the unsigned area. The striped corner marks the same corner as the shape moves. Focus a dot and use the arrow keys to move it, or choose **Reset** to restore the current beat’s starting shape.

The walkthrough animates a flip, shear, signed perpendicular height, and the formula `ad − bc` on the same grid. In the formula step, the coral vector slides into an equal-area rectangle as the equations appear. The walkthrough stops at the final challenge. Pause or grab a dot to explore the current example, then choose **Play** to continue. **Free play** unlocks both dots, and **Lesson** returns to the current example. The **−** and **+** buttons and the mouse wheel zoom the grid. The walkthrough starts paused when reduced motion is enabled.

## Development

Use Node.js 24 and npm. The sine surface needs WebGL 2. The Playwright configuration uses installed Chrome.

```sh
npm install
npm run dev
npm test
npm run e2e
npm run build
```

## Rendering

- The 2D determinant playground draws in SVG. The walkthrough updates the points and equations on animation frames while the grid is visible. While paused, the renderer wakes for pointer, keyboard, and layout updates.

## Performance targets

| Test | Target |
| --- | --- |
| iPhone 11 and Galaxy A52 | 60 fps, 16.67 ms per frame |
| Compatible high-refresh displays | 120 fps, 8.33 ms per frame |
| Cold start | Interactive in under one second on the agreed test network |
| Initial JavaScript | Under 100 KB compressed |

These are targets. Physical device and cold-load validation are pending. For reproducible measurements, record the browser, device, display mode, network profile, and cache state. Test sustained orbit, pinch, and repeated drags separately.
