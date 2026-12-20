# Optional vehicle models

The game checks for `rickshaw.glb`, `cng.glb`, and `leguna.glb` here first. If the local files are unavailable, it tries the source URLs configured in `src/App.tsx`; while those assets load or if they fail, the procedural vehicle meshes remain available as a graceful fallback.
