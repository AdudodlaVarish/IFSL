# IFSL · Intuition First, Solve Later

The homepage previews how a determinant changes when a square flips. Drag the lesson scrollbar or scroll sideways with a trackpad to browse the lessons.

## Direct links for class

Append `#determinant`, `#determinant-3d`, `#line-integrals`, `#curl`, or `#surface` to the site URL to open an experiment directly. Press Escape to return home.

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

### 3D determinant playground

Open `#determinant-3d` to return to the cube experiment.

Explore how a linear map changes the volume and orientation of a unit cube. The cyan, coral, and gold arrows are the three columns of the matrix.

## Try it in class

1. Choose **Shear**. Move **Transform** from 0% to 100%. Which dimensions change? Why does the volume stay at one?
2. Choose **Reflection**. Pause at 50%. The cube collapses into a plane. Continue to 100% and compare the determinant with the volume.
3. Drag the gold tip. Open **Matrix** to read its coordinates in the third column. Lock the drag to Z and try to double the volume.

The editor contains the target matrix $A$. At slider position $t$, the displayed map is $B=(1-t)I+tA$. The readouts give $\det B$ and $|\det B|$. Even when the target is a rotation, intermediate maps can change volume.

Dragging a tip adopts the current shape as the new endpoint. A tap preserves the old one. Scrub to 0% to return to the unit cube. **Reset** restores the camera, identity matrix, and free dragging.

| Action | Pointer | Touch |
| --- | --- | --- |
| Orbit | Drag empty space | One finger |
| Pan | Right drag | Two fingers |
| Zoom | Wheel | Pinch |
| Reshape | Drag a tip | Drag a tip |

If two tips overlap, orbit first or edit the corresponding column directly.

## Development

Use Node.js 24 and npm. The sine surface and cube need WebGL 2. The Playwright configuration uses installed Chrome.

```sh
npm install
npm run dev
npm test
npm run e2e
npm run build
```

## Rendering

- The 2D determinant playground draws in SVG. The walkthrough updates the points and equations on animation frames while the grid is visible. While paused, the renderer wakes for pointer, keyboard, and layout updates.
- TypeScript owns the column-major matrix, orthographic camera and pointer state. Picking projects three tips into CSS pixels and maps displacement back onto the view plane or a selected axis.
- WebGL 2 draws the fading grid, instanced cube faces, and instanced arrows and axes in three draw calls. The dashed outline marks the reference cube.
- The frame scheduler sleeps when motion settles. Slider motion updates GPU data independently of the numeric readouts. Sustained slow frames lower the pixel ratio cap from 2 to 1.5 and then 1.
- The **FPS** button reports the last active sample of animation frame intervals, including the peak. It does not measure GPU execution time.

## Performance targets

| Test | Target |
| --- | --- |
| iPhone 11 and Galaxy A52 | 60 fps, 16.67 ms per frame |
| Compatible high-refresh displays | 120 fps, 8.33 ms per frame |
| Cold start | Interactive in under one second on the agreed test network |
| Initial JavaScript | Under 100 KB compressed |

These are targets. Physical device and cold-load validation are pending. For reproducible measurements, record the browser, device, display mode, network profile, and cache state. Test sustained orbit, pinch, and repeated drags separately.
