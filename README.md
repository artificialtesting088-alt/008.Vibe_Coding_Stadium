# Estadio Santiago Bernabéu — 3D Seat View Booking

An interactive nocturnal 3D stadium seat-booking web app built with **Three.js** and vanilla ES modules (zero build step, ready for GitHub Pages), inspired by MotionSites' 3D Seat View Booking experience.

## Features

1. **Aerial Stadium Overview**
   - Renovated modern **Estadio Santiago Bernabéu** wrapped in brushed metallic silver horizontal louvers with illuminated concourse bands, set amidst Paseo de la Castellana avenues, warm streetlamps, moving traffic trails, and nocturnal Madrid skyline silhouettes.
   - 48 interactive seating sections across Lower Bowl (`101–116`), VIP Club (`201–216`), and Upper Tier (`301–316`) with the crisp white `BERNABEU` seat mosaic across Lateral Este (`309–312`).
   - Hover any section to illuminate it in Championship Gold with a live floating tooltip and synced Euro pricing HUD.
2. **Section Seat Picker**
   - Smooth eased camera fly-in into the selected seating block.
   - Individual 3D contoured seats rendered via `InstancedMesh`: available seats in Championship Gold, occupied seats in dark slate-navy, and hovered free seats highlighted in crisp Real Madrid white with row, seat, and price readouts.
   - Dual continuous scrolling LED ribbon boards displaying El Clásico matchday announcements.
3. **Eye-Level Seat Sightline (POV)**
   - Fast curved dive with a subtle radial motion-blur pulse into the exact eye-level position of the chosen seat.
   - Drag to look around the striped emerald FIFA football pitch, white goal frames & nets, opposite stands, glowing LED ribbons, suspended 360° halo scoreboard, and overhead floodlights with damped inertia.
4. **Inline Seat Hold**
   - Click `BUY THIS SEAT` to toggle the seat into a held state (`SEAT HELD FOR YOU`) directly inside the live 3D view.

## Controls

- **Aerial View**: Drag to orbit, scroll to zoom, hover a block to inspect pricing, click a block to fly in.
- **Section Picker**: Hover a gold seat for row/seat/price, click to dive into eye-level view, or click `← All Sections` / press `Esc` to return.
- **Seat POV**: Drag (or use Arrow keys) to look around, click `BUY THIS SEAT` to hold/release your seat, or click `← Section` / press `Esc` to return.

## Local Development

Serve the directory with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a WebGL-capable browser.
