# FORK repository guide

FORK is a frontend financial literacy prototype. Use React, TypeScript, Vite, Tailwind CSS, and Lucide for the interface. The 3D engine is Three.js, rendered through React Three Fiber with Drei camera controls.

## Run and verify

Run these commands at the repository root using Node.js 22.16+ in the 22.x series or Node.js 24+.

```bash
npm ci
npm run dev
```

Vite prints the local URL, usually `http://localhost:5173/`.

```bash
npm run test
npm run check
npm run build
npm run preview
```

`npm run build` runs TypeScript and writes the production build to `dist/`. `npm run preview` serves the built files.

## Module boundaries

| Location | Responsibility |
| --- | --- |
| `src/rendering/` | Three.js scene, camera, lights, picking, and visual animation. `voxels/` contains procedural geometry. |
| `src/components/` | Dashboard, menus, focus and keyboard handling, and the world viewport and its controls. |
| `src/game/` | Session player state and learning progression. Place player movement and collision here when those features are added. |
| `src/data/` and `src/lib/` | Fictional fixtures and reusable financial calculations. |
| `src/types/` | Shared contracts such as `LandmarkId` and `WorldPoint`. |
| `assets/` | Imported model, texture, and audio files. See [the asset guide](assets/README.md). |

`src/App.tsx` connects the systems. Keep the scene lazy-loaded through the world viewport. Pass render state through props and return picking events as landmark IDs. Keep menu state in the UI and player state in `src/game/`. For future movement, keep simulation math and collision in `src/game/movement/`, feed it input from the UI, and pass its resulting transforms to the renderer. The current island has static player placement, decorative animation, and camera orbit.

## Interface conventions

The current Fernwood UI uses Jersey 10 for headings and key actions, and Chakra Petch for body text and labels. Prefer solid, high-contrast controls and warm paper surfaces. Keep textures on selected decorative elements. Use destination colors and the existing pixel illustrations for identity. Do not apply island daylight filters to interface surfaces.

Shared materials, landmark styles, HUD and transient overlays live in `src/components/ui/`. Journal, Simulate and related dialogs share `src/components/dashboard/planner.css`. Opening screens and the welcome and tour overlays use `src/components/intro/arrival.css`. The backpack and its destinations use `src/components/ui/backpack.css`. Shared sound controls are in `AudioControl.tsx` and illustrated headers use `PlannerStamp.tsx`.

Check desktop and compact layouts when changing gameplay UI. Verify keyboard focus and dismissal, reduced-motion behavior, and short landscape screens where tour cards and landmark previews share space with the HUD.

## World coordinates and units

- Use Three.js right-handed coordinates and `[x, y, z]` order. `+Y` is up, and the island occupies the XZ plane. `+X` is the east axis and `+Z` is the south axis when laying out the island. The default camera looks in from positive X, Y, and Z. Landmark fronts generally face local `+Z`.
- One world unit is one terrain tile along X or Z. The plaza is at `y = 0` and the upper lawn is at `y = 0.8`. Use `src/rendering/layout.ts` for terrain heights, stair treads, pond level and landmark anchors. Place model group origins at ground level. `Box` takes a center position and full dimensions along each axis.
- Use radians for rotations and seconds for animation time. Express future movement rates in world units per second. Keep viewport pixels and camera zoom in the rendering or UI layer.

## Assets

Prefer procedural geometry for simple voxel props. Put imported media under `assets/models/`, `assets/textures/`, or `assets/audio/`. Follow [the asset guide](assets/README.md) for compression, Vite references, and LFS tracking for files 10 MiB or larger.
