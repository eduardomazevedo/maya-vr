# Unicorn model studio

This folder is a standalone Blender work area. It does not change the game.

The current pass has a continuous horse body, a longer tapered equine head,
textured chestnut coat, sculptural spiral horn, and layered rainbow mane and
tail. Open `unicorn_blockout.blend` in Blender to inspect and edit the model;
`preview.png` is the current side render. Open `index.html` in a browser to
switch between side, three-quarter, and head-and-neck detail renders. This is a render gallery;
orbiting and editing the model are available in Blender.

To regenerate the scene and render with Blender:

```sh
blender --background --python build_unicorn.py
```

The latest anatomy pass includes a leaner barrel, defined leg segments and
hocks, an offset stance, a fuller muzzle, flat-soled hooves, and hundreds of
individual tapered rainbow hair fibers. The coat bump is reduced so it no
longer resembles pebbled leather. Both camera views render during generation.

The face, anatomical transitions, and hair grooming still need refinement.
The build script regenerates the entire scene: edits made directly in Blender
should be saved under a separate filename before running it again.

The material study uses procedural chestnut pigment variation, fine directional
coat bump and sheen, a gradual darker muzzle, keratin streaks and growth rings
on hooves, and a pearlescent horn. Rainbow fibers use the Cycles Principled Hair
shader. These materials are authored for Blender renders; a future game export
will need texture baking and a separate hair material suitable for realtime use.

The head-and-neck refinement replaces the overlapping throat blobs with a
tapered neck loft. The longer angled face has a defined mandible and a clear
throatlatch behind it; the eyes are smaller and the mane follows the new crest.
The realtime export can be rebuilt with `export_game.py` from this directory
or `blender --background --python unicorn_studio/export_game.py` from the root.
