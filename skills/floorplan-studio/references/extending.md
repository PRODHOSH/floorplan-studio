# Changing the planner itself

Everything is plain JavaScript with three.js, in `src/`. Change the copy in the project, not the skill.

| File | Holds |
|---|---|
| `plan-core.js` | Reads `home.json`: walls, openings, mistakes. Also used by `check.mjs` |
| `shell.js` | Walls, floors, doors, windows, rails |
| `furniture.js` | The catalogue, at the end: one line for each piece |
| `cupboards.js`, `kitchen.js`, `bath.js`, `tvwall.js`, `panels.js`, `extras.js`, `mandir.js` | How the larger pieces are made |
| `parts.js`, `geo.js` | Building blocks: rounded boxes, cylinders, turned shapes, door fronts, handles, cushions |
| `materials.js` | Woods, metals, fabrics, floors, papers |
| `planner.js` | Adding, moving, snapping, clearances, first layouts |
| `lighting.js`, `shaders.js`, `post.js` | Sun, lamps, bounced light, camera look |
| `nav.js`, `ui.js`, `style.css` | Moving around and the panels |

## A new piece

1. **Get the real sizes.** From a photo, use something known: a door is about 2.1 m, a kitchen counter 0.85 to 0.9 m, a floor tile often 0.6 m. List every part you can see before building, and count things: doors, drawers, slats.
2. Write a function that takes the options and returns `build([[shape, material], …])`. The origin is at the bottom centre, the back is towards −z, units are metres. `kitchen.js` shows drawers that open, `cupboards.js` shows doors.
3. Add one line to `CATALOG` with name, defaults, size, function, options and rules:

   ```js
   stool: D('Seating', 'Bar stool', { h: .75, c: '#7e8a6d', wood: 'oak' }, (o) => [.38, o.h, .38], stool,
     [R('h', 'Height', .45, .8), COL, WOOD()], { front: .3 }),
   ```

   `back: true` stands against walls. `mount` is `floor`, `wall`, `ceiling`, `top` (can stand on others) or `rug`. `front` is the free space it needs. `rooms` lists room types. `light` adds a lamp.
4. Add a square picture for the list, `public/thumbs/<type>.webp`. A transparent crop from `look.mjs --bare` is enough.
5. Look at it from two sides and close up, beside the photo. Then run `test.mjs`.

What makes it look real: rounded edges (`rbox` with 2 to 6 mm), gaps of 2 to 3 mm between doors, thickness you can see, feet or a recessed base, and grain running the right way. What makes it look fake: perfect boxes, one flat colour, parts that float or sink into each other.

## A new floor, paper or tile

Put a seamless `.webp` in `public/tex` and add a line to `FLOORS`, `PAPERS` or `WALLTILES` in `materials.js`. Use pictures you have the right to use. Poly Haven and ambientCG are CC0.

## Keep these rules

- **Bounced light belongs to rooms.** A thing you add outside the catalogue needs `M.assignRoom(object, roomId)`, or it is lit wrongly.
- **Two flat surfaces in the same place flicker.** Keep 1 mm between them.
- **Merge parts.** `build` joins everything with the same material. Hundreds of loose meshes are slow.
- **See-through things cast no shadow.** Use `M.clearGlass`.
- **Never move doors, columns or walls in code.** Change `home.json`, so the check still works.
- After a change to `plan-core.js`, run `check.mjs` on the project again.
