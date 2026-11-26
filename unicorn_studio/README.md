# Unicorn model studio

This folder is a standalone Blender work area. It does not change the game.

The first pass is a horse-proportioned blockout with a warm coat, sculptural
spiral horn, and separate rainbow locks for the mane, forelock, and tail. Open
`unicorn_blockout.blend` in Blender to inspect and edit the model. `preview.png`
is the current camera render.

To regenerate the scene and render with Blender:

```sh
blender --background --python build_unicorn.py
```

This is intentionally a first silhouette pass. We can shape the head, joints,
pose, and hair together from the render before adding finer anatomy and shaders.
