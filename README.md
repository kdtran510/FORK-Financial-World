# FORK · Fernwood Island

FORK is a financial literacy game prototype. Its main menu puts Fernwood Island behind a compact arcade HUD. Expand Accounts or Progress for the full fictional dashboard. Explore five landmarks to see what buying, saving, banking, and investing involve. The learning level comes from completed learning activities.

## Run on your computer

Open a terminal **inside the repository folder** on your computer. It should contain `package.json`. Use Node.js 22.16 or later in the 22.x series, or Node.js 24 or later.

```bash
npm ci
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173/`. Drag to orbit, scroll or pinch to zoom, and use the camera buttons to rotate, zoom, or reset. Select a landmark in the scene or use the buttons below it. Open the player panel to try a different outfit. Esc closes the details and returns focus to the control used to open them.

```bash
npm run test
npm run check
npm run build
npm run preview
```

The build goes into `dist/`; the preview command serves that build on the address it prints. A browser with WebGL 2 displays the island. The landmark buttons and finance panels also work when 3D rendering is unavailable.

## How it fits together

- **React and TypeScript** render the dashboard and keep navigation, selected landmark, and outfit state in the browser. Vite runs the dev server and builds the app. Tailwind CSS and the stylesheet cover layout and visual styling. Lucide supplies the interface icons.
- **Three.js, React Three Fiber, and Drei** render procedural voxel assets and handle the orthographic camera. Repeated terrain blocks share an instanced geometry. The 3D code is loaded separately from the surrounding dashboard.
- **`src/data/` and `src/lib/`** hold the fictional fixtures and the formulas for net worth, cash flow, savings progress, and learning XP. Account net worth includes the modeled balances and debt. Landmark prices and ownership costs are separate examples.
- **`src/components/`** holds the dashboard, menus, and viewport controls. **`src/rendering/`** holds the 3D scene, camera, and voxel geometry. **`src/game/`** holds player state and learning progression.
- **`assets/`** is the home for imported models, textures, and audio. See [AGENTS.md](AGENTS.md) for the module map, coordinate conventions, and asset policy.

The daily quest previews a future learning activity. Learning history is seeded for this MVP, and outfit changes last until reload. Marketplace, Simulate, Learn, and future actions are labeled previews. The web app uses local assets and fictional data.

See the [React Three Fiber setup guide](https://r3f.docs.pmnd.rs/getting-started/installation) and [Tailwind Vite setup guide](https://tailwindcss.com/docs/installation/using-vite) for framework setup.
