# Field Journal sprites

All four PNG atlases are 4704 × 72 pixels: 48 rotation frames at 96 × 72 pixels, followed by a duplicate of the first frame. Each frame is 4:3. Use `background-size: 4900% 100%` and animate background position from 0% to 100% with `steps(48, end)`; reduced motion should show the first frame.

- `journal-car.png`: original approved FORK journal concept art, extracted without alteration from the local `fernwood-journal-review.html` review artifact.
- `journal-home.png`, `journal-cash.png`, `journal-investments.png`: original FORK voxel art, prerendered from `Cottage`, `Bank`, and `Oak` in `src/rendering/voxels/`. They follow the same project license as those source models. No third-party art is incorporated.

Regenerate the three model atlases with `node scripts/generate-journal-sprites.mjs` (Python 3 and Pillow required). No generator or 3D renderer runs in the browser.

## Interface materials

The `ui/` directory contains low-resolution material patterns and pixel icons. Shared styles in `src/components/ui/gameMaterials.css` and `landmarkMaterials.css` pair these with solid paper and destination colors. Keep grain and weave to decorative accents, and use solid fills behind labels and controls.
