# Imported assets

Place models in `assets/models/`, textures in `assets/textures/`, and audio in `assets/audio/`. Create each subfolder when adding its first asset. Keep procedural voxel geometry in `src/rendering/voxels/`.

Use web-ready files and record the source and license alongside imported media. Prefer a self-contained `.glb` for runtime models. Keep a `.gltf` source next to its companion buffers and textures. Reference runtime media with a static Vite URL so it resolves in both development and production, for example `new URL('../../assets/models/island.glb', import.meta.url).href` from `src/rendering/`. [Vite asset handling](https://vite.dev/guide/assets)

## Large files

Track individual imported media files of **10 MiB or larger** with Git LFS before their first commit. Use the exact path of the file being added.

```bash
git lfs install
git lfs track --filename "assets/models/island.glb"
git add .gitattributes assets/models/island.glb
git lfs ls-files
```

Commit the generated `.gitattributes` with the asset. In a checkout that uses LFS, run `git lfs pull` before building if the media files are missing. Small optimized assets can stay in regular Git. [GitHub Git LFS setup](https://docs.github.com/en/repositories/working-with-files/managing-large-files/configuring-git-large-file-storage)

The HUD uses the Latin Bitcount Prop Single WOFF2 from Fontsource 5.3.1. See the [SIL Open Font License](../public/licenses/bitcount-OFL.txt) and [font specimen](https://fonts.google.com/specimen/Bitcount%20Prop%20Single).
