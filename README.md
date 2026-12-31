# Norden Ice Hall — 3D Seat View Booking

An interactive nocturnal 3D stadium seat-booking web app built with **Three.js** and vanilla ES modules (zero build step, ready for GitHub Pages).

## Features

1. **Aerial Arena Overview**
   - Floodlit Nordic ice hockey arena surrounded by a warm-lit concrete plaza, circular ring road with moving traffic light trails, and instanced pine trees.
   - 48 interactive seating sections across Lower Tier (`101–116`), Club Level (`201–216`), and Upper Tier (`301–316`) with the `NORDEN` white-seat mosaic across the north upper deck.
   - Hover any section to illuminate it in rose-pink with a live floating tooltip and synced pricing HUD.
2. **Section Seat Picker**
   - Smooth eased camera fly-in into the selected seating block.
   - Individual 3D contoured seats rendered via `InstancedMesh`: available seats in bright rose-pink, occupied seats in dark charcoal, and hovered free seats highlighted in crisp white with row, seat, and price readouts.
   - Dual continuous scrolling LED ribbon boards displaying fixture announcements.
3. **Eye-Level Seat Sightline (POV)**
   - Fast curved dive with a subtle radial motion-blur pulse into the exact eye-level position of the chosen seat.
   - Drag to look around the ice rink, opposite stands, glowing ribbon boards, and overhead floodlight banks with damped inertia.
4. **Inline Seat Hold**
   - Click `BUY THIS SEAT` to instantly toggle the seat into a held state (`SEAT HELD FOR YOU`) directly inside the live 3D view.

## Controls

- **Aerial View**: Drag to orbit, scroll to zoom, hover a block to inspect pricing, click a block to fly in.
- **Section Picker**: Hover a pink seat for row/seat/price, click to dive into eye-level view, or click `← All Sections` / press `Esc` to return.
- **Seat POV**: Drag (or use Arrow keys) to look around, click `BUY THIS SEAT` to hold/release your seat, or click `← Section` / press `Esc` to return.

## Local Development

Serve the directory with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a WebGL-capable browser.
