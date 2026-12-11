# The Rise of Doom

An unofficial, six-chapter Avengers: Doomsday fan experience built with React, TypeScript, Vite, Three.js, React Three Fiber, Drei, GSAP ScrollTrigger, Lenis and React Three Postprocessing.

## Run locally

Use Node.js 22.12 or later. From this directory run:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the localhost URL printed by Vite. To build and serve the production files run `npm run build` and `npm run preview`. All art, fonts, shaders and geometry load locally.

## Experience

Scroll to travel through each chapter. The bottom chapter selector and the Chapters menu allow direct jumps. In Worlds Collide, use the arrow buttons to change the featured character. Sound starts muted. The finale counts down to midnight on December 18, 2026 in the visitor’s local timezone.

The opening combines a licensed model preview projected onto a sculpted facial relief, a separate environmental matte and real-time lighting. The visible relief recedes during the opening scroll and hands off to an independently modeled multi-part mask. The following shots use articulated plates, a shader-driven rift, instanced rubble, a vaulted hall and an extruded Avengers emblem. The character gallery presents fan interpretations of the characters.

## Production notes

- [Six-frame storyboard](docs/storyboard.jpg)
- [Asset and source manifest](public/credits.html)
- [Desktop capture](docs/screenshots/desktop.png) and [mobile capture](docs/screenshots/mobile.png)
- Run `node docs/verify.mjs` with the local server running and Google Chrome installed. Set `TEST_URL` to check another local URL.
- Reduced-motion visitors receive static chapter camera positions and on-demand rendering. Native HTML remains available with JavaScript disabled. WebGL failure leaves poster compositions and accessible navigation.
- The WebGL bundle loads separately from the interface. Desktop browsers with sRGB S3TC support use a mipmapped BC3 opening texture. Other profiles use WebP artwork. Device pixel ratio and post-processing step down under sustained slow frames. A real-device GPU benchmark is required to establish sustained 60 FPS.
