# IFSL agent guide

IFSL stands for Intuition First, Solve Later. It teaches mathematics through short interactive lessons where learners can see an idea develop, play with it, and recognize it in the equation that follows.

## Product principles

- **Make it fast.** Opening a lesson, playing it, dragging, and scrubbing should feel immediate and smooth on desktop and phones. Treat stutter, flicker, shifting readouts, and jumps on resume as bugs. See the [performance targets](#performance-targets).
- **Make it easy.** Lessons are available immediately with no signup. Keep controls obvious, responsive, and easy to discover. Give the grid and the main interaction as much space as possible.
- **Make it worth playing with.** Aim for the pleasure of figuring something out for yourself. Let learners predict, try, and see the result quickly. A short experiment or challenge should let them use the insight they just gained.

## Lesson design

- Start new lessons in 2D. Use the simplest example that exposes the idea. Keep the determinant walkthrough centered on signed area.
- Research new mathematical topics before building the lesson. Check the definitions, signs, units, and example values against reliable sources. Record useful references with the lesson documentation.
- Build from a concrete observation to a comparison, then to the general idea and its formula. When a prerequisite exists, reuse a familiar example and link back to the prerequisite where useful. Let learners choose when to open another lesson.
- Let the visual demonstrate each mathematical operation. Rotate a copy when introducing a perpendicular, slide a vector along its guide when showing a shear, and draw the projection when explaining the dot product. Introduce symbols after the learner can point to what they represent.
- Reveal the matching equation as the visual develops. Keep numerical readouts, colors, movement, and notation consistent. Show the separate contributions before compressing them into shorthand. Give the later derivation steps and final result extra time to sink in.
- Use smooth, continuous playback with an easy way to pause, step through, or scrub. Returning to a paused scene and pressing Play should continue from the same visible position and phase. Restart or Reset should be deliberate. Start paused for reduced-motion preferences.
- Give learners a way to explore through direct manipulation where it helps. Keep pointer, touch, and keyboard interactions usable. Support zoom when it helps them inspect the grid.

## Visual and writing style

- Use the [IFSL YouTube channel](https://www.youtube.com/@IntutionFirstSL) as the brand reference. Follow the existing dark navy grid with cyan, coral, and gold accents in `src/styles/tokens.css`.
- Keep the visuals playful and cartoony, with simple shapes and animation that makes the mathematical action easy to see. Use the same accent for a visual component and its matching equation term. Give projected or transformed quantities a distinct color when that distinction matters.
- Preserve the compact masthead and give the grid priority. On desktop, keep the questions, explanations, and equations in a consistent right-hand panel with room for the math. Keep prompts compact to make that room. On phones, stack the layout so the visual and controls are easy to reach.
- Use familiar mathematical typography with readable fractions, vectors, and properly sized brackets. The current lessons use MathML and the shared math font tokens. Use tabular figures and consistent decimal precision for animated counters so the digits stay in place.
- Write like a curious guide. Ask concrete questions tied to what's visible, use short explanations, and make each line of text earn its place.

## Current lesson sequence

| Lesson | Teaching throughline |
| --- | --- |
| Dot Product | Start with a diagonal pull on a cart. Separate the projection arrow from its signed length and use a right triangle to connect both to cosine. Motivate the dot product with work, compute it from coordinates, then use it to recover both projections. Give learners time to read the final dialogue in each step before they choose Next. |
| Determinant | Signed area, flattening and flipping, then shear and perpendicular height. Show the rotated cyan copy and the coral vector sliding into an equal-area rectangle before the formula. |
| Line Integrals | Follow a cart with, across, and against a force. Highlight the signed projection along the step, which gives work per unit distance. Multiply by step length, add the short contributions along a curve, and compare routes. End at circulation with an optional link to Curl. |
| Curl | Assume Line Integrals as the prerequisite and start with its counterclockwise lap. Shrink the loop to compare circulation with area. Reverse the flow while keeping the lap direction fixed. In the derivation, split the line integral into its components, show the four signed edge contributions, then group opposite edges and take the limit. |

- Dot Product references include [OpenStax’s The Dot Product](https://openstax.org/books/calculus-volume-3/pages/2-3-the-dot-product) and the [College of Charleston’s signed projection notes](https://lemesurierb.people.charleston.edu/math221-study-guide/chapter2-section3-the-dot-product.html).
- Line Integrals references include [OpenStax’s Line Integrals](https://openstax.org/books/calculus-volume-3/pages/6-2-line-integrals) and [Green’s Theorem](https://openstax.org/books/calculus-volume-3/pages/6-4-greens-theorem).
- Curl references include [OpenStax’s Divergence and Curl](https://openstax.org/books/calculus-volume-3/pages/6-5-divergence-and-curl) and [MIT OpenCourseWare’s Two Dimensional Curl](https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/03ff53bca18dc4b2ea725a9be4215517_MIT18_02SC_notes_33.pdf).

## Development and repository workflow

- This is a Vite and TypeScript site. `index.html` holds the lesson shells and carousel cards, `src/main.ts` handles hash routes, and lesson logic lives under `src/modules`. Reuse the existing SVG, MathML, shared styles, and render loop.
- Keep per-frame work light. Update animated values only when needed, and let the render loop sleep when a lesson is paused or hidden. Check animated numbers and diagram layout at both desktop and phone widths.
- Use Node.js 24 and npm. Start the local preview with `npm run dev` and share the direct lesson URL when handing back a UI change. See the [README](README.md) for setup.
- Run `npm run build` and `npm test` for code changes. Use the relevant Playwright browser tests through `npm run e2e` for interaction changes. The browser suite uses installed Chrome. When changing playback, verify pause, scene navigation, and resume. When changing math or layout, verify the displayed values and that the equations fit.

For each user prompt that changes the repository, push the current branch once after the work is complete. Include all commits for that prompt in the same push.

## Performance targets

| Test | Target |
| --- | --- |
| iPhone 11 and Galaxy A52 | 60 fps, 16.67 ms per frame |
| Compatible high-refresh displays | 120 fps, 8.33 ms per frame |
| Cold start | Interactive in under one second on the agreed test network |
| Initial JavaScript | Under 100 KB compressed |

Physical device and cold-load validation are pending. Record the browser, device, display mode, network profile, and cache state. Test playback, scrubbing, and repeated drags separately.
