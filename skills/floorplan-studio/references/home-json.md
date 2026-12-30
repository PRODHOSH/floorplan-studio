# home.json

Lengths are in `units`: `"m"` or `"ft"` (decimal feet, so 12'6" is `12.5`). `x` goes right and `y` goes down, as on the page. Walls `n e s w` mean top, right, bottom and left **on the page**, whatever the compass says.

```json
{
  "name": "Lake View 4B",
  "units": "m",
  "height": 2.8,
  "north": 0,
  "lat": 13,
  "rooms": {
    "living":  { "name": "Living room", "type": "living", "rect": [0, 0, 5.4, 4.6], "printed": [5.4, 4.6], "floor": "oak", "paint": "#f3efe6" },
    "bed":     { "name": "Bedroom", "type": "bedroom", "rect": [5.52, 0, 9.3, 4.6], "printed": [3.78, 4.6] }
  },
  "openings": [
    { "kind": "main", "room": "living", "wall": "w", "at": 3.4, "width": 1.05 },
    { "kind": "door", "room": "bed", "wall": "w", "at": 3.5, "width": 0.9, "to": "living" },
    { "kind": "window", "room": "living", "wall": "n", "at": 1.3, "width": 2.8, "sill": 0.5, "head": 2.3 }
  ],
  "furniture": [
    { "type": "sofa", "room": "living", "wall": "s", "at": "middle", "opt": { "w": 2.4, "c": "#cfc3ae" } },
    { "type": "coffee", "room": "living" }
  ]
}
```

## The home

| Key | Meaning |
|---|---|
| `height` | Floor to ceiling, 2.4 to 3.6 m. Default 2.8 m |
| `north` | Degrees clockwise from the top of the page to north. Up is 0, right is 90, down is 180 |
| `lat` | Latitude, for the height of the sun. South is negative |
| `month`, `hour` | The moment it opens at, such as `2` and `15.5` |
| `walls` | `{ "outer": 0.23, "inner": 0.12 }`. Only `outer` draws walls; the gaps you leave between rooms are the inner ones |
| `outside` | Colour of the outside walls |
| `windows` | `{ "frame": "#4a4640", "grill": true }` |
| `rail` | Balcony rail: `"bars"` or `"glass"` |
| `columns` | `[[left, top, right, bottom], …]` for columns standing in rooms |
| `empty` | Room ids to leave unfurnished |

## Rooms

- `rect` is `[left, top, right, bottom]`, **inside the walls**.
- `printed` is `[across, down]` as printed on the plan. Always give it when the plan does.
- `type`: `living dining kitchen bedroom study bathroom hall balcony utility pooja store`. It decides the first layout, floors and wet walls. Balconies have no walls of their own and get a rail on open sides. `"walls": ["e"]` adds one, for example towards a neighbour.
- **The gap between two rooms is their wall.** Rooms whose edges touch are open to each other. An L-shaped room is two such rooms.
- 16 rooms at most.
- Look: `floor`, `paint`, `tile` (bathrooms), `light` such as `{ "fit": "surface|spots|linear|serial", "k": 2700|3000|4000|5000|6500, "level": 1 }`, and `curtain` such as `{ "kind": "sheer|thick|double|roman|roller|wood", "c": "#e9dfcd", "top": "rod|pelmet|track", "hi": true, "open": 0.8 }`.
- `view`: where a visitor stands, `{ "x": 1, "y": 4, "turn": 45 }`. `turn` 0 looks up the page and 90 looks right. Leave it out and the planner finds the best spot.

## Openings

| `kind` | Default width, bottom, top (m) |
|---|---|
| `main` the front door, exactly one | 1.05, 0, 2.13 |
| `door` | 0.9, 0, 2.1 |
| `open` a gap with no door | 1.2, 0, 2.2 |
| `slider` sliding glass door | 2.1, 0, 2.2 |
| `window` sliding, `casement` hinged | 1.5 or 1.2, 0.95, 2.13 |
| `vent` | 0.6, 1.6, 2.13 |

- `room` and `wall` say where it is. `at` is the distance from that wall's **left or top corner** to the opening. `sill` and `head` are heights from the floor.
- List a door once, from the room it opens into. Use `into` only if it opens the other way.
- `hinge`: `"start"` (default) is the left or top end, `"end"` the other.
- `to` is the room you expect behind it, or `"outside"`. The check tells you if it is not.

## Furniture

Four ways to place a piece:

| Write | Result |
|---|---|
| `"wall": "e", "at": 0.5` | Back against that wall, starting 0.5 from its left or top corner |
| `"wall": "e", "at": "middle"` or `"end"` | Centred, or at the far end |
| `"x": 2.1, "y": 3.4, "turn": 90` | Its centre at that point on the plan. With `turn` 0 it faces down the page; the angle is clockwise |
| nothing | The best free spot. Good for coffee tables, rugs, bedside tables, lamps and plants |

- `opt` holds the piece's own options, always in metres. Only list what differs from the default.
- Order matters for pieces without a position: put a sofa before its coffee table and a bed before its bedside tables.
- As soon as a room has one piece in this list, only what you list is placed there.
- Pieces on a wall take their height from `opt.y`, the bottom edge.

People can also save a design to a file from the More menu and open it again. That file is separate from `home.json`.
