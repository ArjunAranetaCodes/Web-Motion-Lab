# Reproduce Second Floor

Second Floor is a standalone contemporary dance studio template. Its six scenes share a fixed viewport, with a full-bleed photo on Home and title-based navigation below the stage.

## Run the template

1. Copy the entire [Second Floor folder](./) into your project. Keep the HTML, CSS, JavaScript, and JPEGs together.
2. Open [index.html](./index.html) in a modern browser. The template uses plain HTML, CSS, and JavaScript and requires no build or dependencies.
3. For a standalone copy, update the footer’s Draftroom link, which points to `../../draftroom.html`. To integrate it with Draftroom as it is here, use the **Dance template** link in the [Draftroom homepage](../../draftroom.html).

## Rebuild or adapt the effects

| Feature | Implementation |
| --- | --- |
| Fixed stage | Keep the header, `main#stage`, and `.scene-controls` as separate rows. In [style.css](./style.css), `.fixed-scenes` sets the document to `100dvh` and locks its overflow. Each scene can scroll internally if its content exceeds the available height. |
| Scene navigation | Keep each scene as a direct child of `#stage`, in display order. Give it an ID and add a matching link to `.scene-controls`. Home uses `#top` as its navigation alias. In [motion.js](./motion.js), `showPanel` hides the other scenes, updates `aria-current`, and writes the fragment for direct links and browser history. |
| Scroll and swipe | The wheel handler accumulates 42 pixels at a scene edge, then waits for a gap of more than 180 ms between wheel events before accepting another gesture. Touch swipes advance at the edge after 60 pixels of vertical travel. Arrow and Page keys support the same navigation. |
| Scene wipe | `showPanel` adds seven horizontal strips in the outgoing scene’s background color. Each strip exits left over 550 ms, with offsets from 0 to 250 ms. The incoming scene stays in place beneath the strips. Elements marked `.reveal` rise and sharpen as their scene appears. |
| Header and buttons | The `.opening` curtain lifts before the header and masked headline lines enter in stages. A `.roll-button` contains a corner layer and two stacked copies of its label. The second copy has `aria-hidden="true"`. Hover and keyboard focus roll the text upward, sweep in the accent color, and move the corners outward. |
| Full-bleed Home image | Use `#home .hero-art` as an absolutely positioned, edge-to-edge image layer. A gradient keeps the copy readable above the photo. The stage area between the shared header and scene navigation defines the banner size. |
| Cursor ribbon | Place `canvas.hero-ribbon` directly inside Home. `drawRibbon` connects recent mouse samples with quadratic curves, tapers the trail as samples age, and eases the photo toward the pointer. The canvas ignores pointer input, so links stay clickable. |
| First-class photos | Keep the `.steps button` and `.journey-art .photo` elements in matching order. `selectStep` updates `aria-pressed` and moves the `.current` class to crossfade to the matching image. |

The page provides ordinary anchor navigation when JavaScript is disabled. With reduced motion enabled, the template skips the opening animation, scene wipes, and cursor effects.

## Replace the photos

The supplied JPEGs make the current template reproducible without generating new assets. To substitute your own photos, keep the filenames or update the `.shot-1` through `.shot-4` mappings in [style.css](./style.css). Update the corresponding image descriptions in [index.html](./index.html) when the subject changes.

- [hall.jpg](./hall.jpg) is the Home banner and first journey image.
- [floorwork.jpg](./floorwork.jpg) is used in The Studio and Faculty.
- [balance.jpg](./balance.jpg) and [rehearsal.jpg](./rehearsal.jpg) are used in Faculty and the first-class sequence.

## Verify in a browser

- Reload Home. Check that the banner fills the stage and the headline stays legible at desktop and mobile widths.
- Move the mouse across the banner, then away. Check that the ribbon fades and the image settles. Hover and tab to the main buttons to check both animation triggers.
- Click each scene title. Check the active highlight and use browser Back and Forward to verify history.
- Try a wheel gesture, Page Down, and an upward swipe. Check that the document stays fixed, the strips reveal the next scene, and tall content scrolls within its scene before advancing.
- Open **Your First Class** and select each step. Then enable your system’s reduced-motion preference and confirm that all scenes and controls remain usable.

The motion reference is the [Aerine demo on Jiro Build](https://jiro.build/templates/health-wellness/contemporary-dance-studio-website-aerine).
