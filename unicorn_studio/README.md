# Unicorn model studio

This folder is a standalone Blender work area. It does not change the game.

The current pass has a continuous horse body, a longer tapered equine head,
textured chestnut coat, sculptural spiral horn, and layered rainbow mane and
tail. Open `unicorn_blockout.blend` in Blender to inspect and edit the model;
`preview.png` is the current side render.

To regenerate the scene and render with Blender:

```sh
blender --background --python build_unicorn.py
```

The body and face are still being refined, and the hair needs more natural
volume and variation. The build script is the editable source for each pass.
