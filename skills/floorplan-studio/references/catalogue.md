# Catalogue

Written by `tools/catalogue.mjs` from the planner's own code. Sizes are width × depth × height in metres. The number in brackets is the default. `opt` lengths are always metres, also in a home drawn in feet. Left and right are as you face the piece.

## Shared choices

- **finish**: a wood (`teak` Teak, `oak` Oak, `walnut` Walnut, `ash` Ash) or any hex colour. House colours: `#f3f0e8` Chalk, `#e3d8c3` Oat, `#cbb79a` Sand, `#b98d6b` Clay, `#9c4f36` Terracotta, `#7d8a72` Sage, `#38513f` Forest, `#8fa3ad` Mist blue, `#21425a` Ink blue, `#6d6a66` Slate, `#3a3532` Charcoal, `#7a3443` Mulberry.
- **cloth**: any hex colour. House colours: `#e9e1d2` Oat, `#cfc3ae` Flax, `#a89a86` Stone, `#6f675d` Taupe, `#3c3b3a` Graphite, `#b5653f` Rust, `#c99a45` Turmeric, `#7e8a6d` Sage, `#2f4a3f` Forest, `#7d97a5` Mist blue, `#22435c` Ink blue, `#8c4551` Mulberry. `fab` is linen / velvet / boucle / leather.
- **metal**: gold / brass / steel / black / bronze.
- **doors**: where a piece lists "doors", it takes `style` (`flat` Plain, `shaker` Shaker, `fluted` Fluted, `arch` Arch, `cane` Cane, `louvre` Louvre, `glass` Glass, `mirror` Mirror, `smoke` Black mirror, `chevron` Criss-cross, `paper` Floral arch, `lines` Line arches), `c` finish, `two` second finish or `""`, `gloss` true/false, `hand` (`none` No handle, `bar` Bar, `knob` Knob, `cup` Cup, `ring` Drop ring, `long` Full length), `met` metal, and `pap` paper when `style` is `paper`.
- **paper**: `flower` Flowers and stones, `cross` Small crosses, `star` Red stars, `leaf` Golden leaves, `bloom` Block print.
- **Floors** (`rooms.*.floor`): `marble` White marble, `marbleS` White marble, matte, `cream` Cream marble, `oak` Oak plank, `walnut` Walnut plank, `grey` Grey plank, `slate` Grey stone, `terracotta` Terracotta, `granite` Speckled granite.
- **Bathroom wall tiles** (`rooms.*.tile`): `marble` White marble, `cream` Cream marble, `sage` Sage, `blue` Mist blue, `clay` Clay.

## Cupboards

- **`suite`** Three part wardrobe and study, 3.9 × 0.6 × 2.76; back to a wall, needs 0.6 in front. `w` 1.2–3.6 (2.5), `n` 2 / 3 (3), `p1` first part: doors / mirror / dress / drawers / glass / open (doors), `p2` second part: doors / mirror / dress / drawers / glass / open (dress), `p3` third part: doors / mirror / dress / drawers / glass / open (doors), `side` study table: left / right / none (right), `sw` study width: 0.8–2 (1.4), `ped` drawers under the desk: true/false, `nook` bookshelf at the other end: true/false, `nw` bookshelf width: 0.35–0.9 (0.54), `back` behind the desk: wood / paper / cork (wood), `wood` finish, `loft` boxes up to the ceiling: true/false, `split` true/false, `chair` true/false, doors.
- **`corner`** Corner dresser, 0.59 × 0.61 × 2.79; back to a wall, needs 0.6 in front. `w` 0.5–1.1 (0.595), `mid` middle: mirror / shelf (mirror), `lit` light inside: true/false, `tray` pull-out table: true/false, `wood` finish, doors.
- **`wardrobe`** Wardrobe, 1.8 × 0.6 × 2.1; back to a wall, needs 0.6 in front. `w` 0.9–3.6 (1.8), `tall` height: std / loft / full (std), `kind` doors: hinge / slide (hinge), `mid` mirror in the middle: true/false, `drawers` true/false, `inside` mix / hang / shelf (mix), `lit` light inside: true/false, doors.
- **`slider`** Sliding wardrobe, 2.1 × 0.6 × 2.76; back to a wall, needs 0.5 in front. `w` 0.9–3.6 (2.1), `tall` height: std / loft / full (full), `kind` doors: hinge / slide (slide), `mid` mirror in the middle: true/false, `drawers` true/false, `inside` mix / hang / shelf (mix), `lit` light inside: true/false, doors.
- **`chest`** Chest of drawers, 0.9 × 0.45 × 0.82; back to a wall, needs 0.5 in front. `w` 0.6–1.6 (0.9), doors.
- **`sideboard`** Sideboard, 1.6 × 0.42 × 0.78; back to a wall, needs 0.5 in front. `w` 0.8–2.4 (1.6), doors.
- **`crockery`** Crockery unit, 1.1 × 0.42 × 2; back to a wall, needs 0.5 in front. `w` 0.7–1.8 (1.1), doors.
- **`shoes`** Shoe cabinet, 0.9 × 0.34 × 1.05; back to a wall, needs 0.5 in front. `w` 0.6–1.6 (0.9), doors.
- **`bookshelf`** Bookshelf, 1.1 × 0.32 × 1.9; back to a wall. `w` 0.5–2.4 (1.1), `h` 0.8–2.76 (1.9), `doors` none / glass / smoke (none), `met` metal, `c` finish, `two` finish.

## Beds

- **`bed`** Bed, 1.61 × 2.18 × 1.2; back to a wall, needs 0.6 in front. `size` size: single / double / queen / king (queen), `head` headboard: channel / low / arch / wide / slat / cane (channel), `fab` linen / velvet / boucle / leather (linen), `c` cloth, `wood` finish, `duvet` cloth, `throw` throw: cloth, `store` true/false.
- **`bedside`** Bedside table, 0.48 × 0.4 × 0.52; back to a wall. `w` 0.36–0.7 (0.48), doors.
- **`diwan`** Diwan, 1.9 × 0.8 × 0.75; back to a wall, needs 0.5 in front. `w` 1.5–2.2 (1.9), `fab` linen / velvet / boucle / leather (linen), `c` cloth, `wood` finish, `pil` bolsters: cloth.

## Seating

- **`bay`** Window seat with storage, 2.1 × 0.52 × 0.47; back to a wall, needs 0.5 in front. `w` 1–3.2 (2.1), `d` 0.4–0.75 (0.52), `base` under the seat: drawers / doors (drawers), `side` shelf tower: none / left / right / both (none), `fab` linen / velvet / boucle / leather (linen), `fc` seat colour: cloth, `np` cushions: 0–6 (4), `pil` cushion colour: cloth, `pil2` second cushion colour: cloth, `throw` throw blanket: true/false, `wood` finish, doors.
- **`sofa`** Sofa, 2.2 × 0.92 × 0.85; back to a wall, needs 0.5 in front. `w` 1.4–3.2 (2.2), `shape` straight / left / right (straight), `arm` arms: round / slim / none (round), `fab` linen / velvet / boucle / leather (boucle), `c` cloth, `pil` cushions: cloth.
- **`armchair`** Armchair, 0.82 × 0.99 × 1.02; needs 0.4 in front. `fab` linen / velvet / boucle / leather (boucle), `c` cloth.
- **`lounge`** Lounge chair, 1 × 1.2 × 1.17; needs 0.4 in front.
- **`pouf`** Pouf, 0.5 × 0.5 × 0.42. `w` 0.35–0.9 (0.5), `h` 0.3–0.5 (0.42), `fab` linen / velvet / boucle / leather (boucle), `c` cloth.

## TV

- **`tv`** TV and stand, 1.5 × 0.42 × 1.6; back to a wall, needs 0.5 in front. `inch` screen: 43 / 50 / 55 / 65 / 75 (55), `on` screen on: true/false, `panel` none / fluted / slab / stone / paper (none), `ledge` true/false, `wood` true/false, `fc` wood finish: finish, `vines` true/false, `bell` temple bell: true/false, `pc` panel finish: finish, `glow` edge light: true/false, `unit` tv stand: float / stand / low / curve / none (float), `criss` true/false, `props` true/false, `w` 1.2–3.4 (1.5), doors.
- **`tvwall`** Wallpaper TV wall. A ready-made `tv`: Patterns, carved frame, long unit. Same options as `tv`.
- **`tvcurve`** Pillar TV wall. A ready-made `tv`: Turned pillar, slab, curved green unit. Same options as `tv`.

## Tables

- **`dining`** Dining set, 2.5 × 1.7 × 0.97. `seats` 4 / 6 / 8 (6), `shape` rect / oval / round (rect), `top` top: wood / marble / granite / glass (wood), `wood` finish, `chair` soft / wood (soft), `bench` true/false, `fab` linen / velvet / boucle / leather (linen), `c` cloth.
- **`coffee`** Coffee table, 0.95 × 0.95 × 0.38. `shape` round / rect (round), `w` 0.6–1.4 (0.95), `h` 0.28–0.5 (0.38), `top` top: wood / marble / granite / glass (marble), `base` base: drum / legs (drum), `wood` finish.
- **`sidetable`** Side table, 0.45 × 0.45 × 0.5. `shape` round / rect (round), `w` 0.3–0.7 (0.45), `h` 0.35–0.7 (0.5), `top` top: wood / marble / granite / glass (wood), `base` base: drum / legs (legs), `wood` finish.

## Kitchen

- **`bar`** Round counter with shelves, 1.25 × 0.42 × 0.92; back to a wall. `w` 0.7–2.4 (1.25), `d` 0.3–0.65 (0.42), `end` round end: left / right (right), `c` finish, `top` top: white / marble / dark (white), `shelves` true/false, `sw` shelf width: 0.3–1.4 (0.56), `sc` shelf colour: finish, `props` true/false.
- **`run`** Kitchen run, 3 × 0.62 × 2.2; back to a wall, needs 0.9 in front. `w` 0.9–5 (3), `wood` finish, `top` counter: white / sand / grey / black / marble (white), `sink` sink: none / left / middle / right (right), `hob` stove: none / left / middle / right (left), `n` 2 / 3 / 4 (3), `hood` chimney: none / pyramid / slant / slim (pyramid), `hm` chimney metal: metal, `upper` none / closed / glass (glass), `d1` first drawers: veg / cook / dry / store / pans (veg), `d2` second drawers: veg / cook / dry / store / pans (cook), `bottles` true/false, `tiles` true/false, `tc` tile colour: finish, `lit` light under the cupboards: true/false, `props` true/false, doors.
- **`overhead`** Overhead cabinets, 0.95 × 0.34 × 0.7; hangs on a wall. `w` 0.4–3 (0.95), `h` 0.4–1.3 (0.7), `y` 0.1–2.4 (1.5), `lit` light underneath: true/false, doors.
- **`fridge`** Fridge, 0.66 × 0.68 × 1.76; back to a wall, needs 0.6 in front. `kind` type: single / double / side (double), `fin` finish: steel / black / white / wine / blue (steel).
- **`hob`** Gas stove, 0.7 × 0.42 × 0.13; stands on the floor or on another piece. `n` 2 / 3 / 4 (3), `top` top: glass / steel (glass), `pot` pots on it: true/false.
- **`chimney`** Chimney, 0.6 × 0.48 × 0.8; hangs on a wall. `kind` shape: pyramid / slant (pyramid), `w` 0.6–0.9 (0.6), `met` metal, `y` 0.1–2.4 (1.55).
- **`dish`** Dishwasher, 0.6 × 0.58 × 0.85; back to a wall, needs 0.5 in front.
- **`micro`** Microwave, 0.5 × 0.36 × 0.29; stands on the floor or on another piece.
- **`purifier`** Water purifier, 0.28 × 0.22 × 0.5; hangs on a wall. `y` 0.1–2.4 (1.35).
- **`washer`** Washing machine, 0.6 × 0.58 × 0.85; back to a wall, needs 0.5 in front. `c` #f2f2ef / #8f9295 / #2b2d30 (#f2f2ef).

## Study & pooja

- **`desk`** Study desk, 1.2 × 0.58 × 1.95; back to a wall, needs 0.7 in front. `w` 0.9–2 (1.2), `wood` finish, `c` finish, `legs` legs: metal / panel (metal), `met` metal, `drawers` true/false, `shelf` true/false.
- **`mandir`** Pooja with lotus doors, 0.94 × 0.46 × 2.35; back to a wall, needs 0.5 in front. `w` 0.7–1.4 (0.94), `h` 1.8–2.76 (2.35), `dep` depth: 0.34–0.7 (0.46), `c` finish, `met` metal, `glass` rib / clear / smoke (rib), `low` lower panels: cane / wood (cane), `green` #1d3527 / #5a1f22 / #1f3046 / #2a211b (#1d3527), `lotus` true/false.
- **`pooja`** Pooja unit, 0.8 × 0.41 × 1.62; back to a wall, needs 0.6 in front. `w` 0.6–1.3 (0.75), `dep` depth: 0.3–0.6 (0.36), `c` finish.

## Lights & fans

- **`fan`** Ceiling fan, 1.3 × 1.3 × 0.45; hangs from the ceiling. `kind` style: three / four / classic (three), `wood` finish, `met` metal, `spin` running: true/false.
- **`pendant`** Hanging light, 0.42 × 0.42 × 0.3; hangs from the ceiling. `kind` style: cane / dome / drum / globe / row (cane), `drop` hangs down: 0.4–1.7 (1.25), `k` warmth: 2700 / 4000 / 6500 (2700), `c` cloth, `met` metal.
- **`floorlamp`** Floor lamp, 0.46 × 0.46 × 1.6. `kind` style: tripod / straight / arc (tripod), `k` warmth: 2700 / 4000 / 6500 (2700), `c` cloth, `met` metal.
- **`lamp`** Table lamp, 0.3 × 0.3 × 0.45; stands on the floor or on another piece. `base` base: ceramic / brass / wood (ceramic), `k` warmth: 2700 / 4000 / 6500 (2700), `c` cloth.
- **`ac`** Split AC, 0.88 × 0.2 × 0.29; hangs on a wall. `y` 0.1–2.4 (2.32).

## Decor

- **`rug`** Rug, 2.3 × 1.6 × 0.02; lies on the floor. `shape` rect / round (rect), `w` 0.8–4 (2.3), `d` 0.6–3 (1.6), `pat` pattern: plain / border / stripe / kilim / moroccan / medallion (moroccan), `c` cloth, `c2` pattern colour: cloth, `mat` weave: wool / jute (wool), `fringe` true/false.
- **`person`** Person for scale, 0.55 × 0.3 × 1.68. `h` 0.9–1.95 (1.68).
- **`art`** Wall art, 0.6 × 0.04 × 0.74; hangs on a wall. `art` picture: 0–5, `set` arrange: one / three (one), `ratio` tall / square / wide (tall), `w` 0.3–1.4 (0.55), `y` 0.1–2.4 (1.25), `frame` finish, `mat` white border: true/false.
- **`mirror`** Mirror, 0.6 × 0.04 × 1.5; hangs on a wall. `shape` arch / round / rect / ornate (arch), `w` 0.35–1.2 (0.6), `h` 0.5–2 (1.5), `y` 0.1–2.4 (0.35), `frame` metal.
- **`plant`** Plant, 0.6 × 0.6 × 1.34; stands on the floor or on another piece. `kind` plant: tall / bushy / small (tall), `s` scale: 0.6–1.5 (1).
- **`vase`** Small things, 0.24 × 0.24 × 0.35; stands on the floor or on another piece. `kind` which: brass / ceramic / pot / elephant / diya / basket / bowl (brass), `s` scale: 0.5–1.6 (1).

## Bathroom

- **`wc`** Toilet, 0.62 × 0.72 × 0.8; back to a wall, needs 0.5 in front. `kind` type: floor / hung (floor), `c` finish.
- **`basin`** Basin with cabinet, 0.71 × 0.48 × 2.05; back to a wall, needs 0.55 in front. `w` 0.5–1.6 (0.7), `mirror` true/false, `lit` mirror light: true/false, doors.
- **`shower`** Shower, 0.95 × 0.9 × 2.22; back to a wall, needs 0.4 in front. `w` 0.75–1.8 (0.95), `d` 0.7–1.4 (0.9), `glass` none / front / left / right (front), `met` metal.

## Water

- **`aquarium`** Aquarium, 1 × 0.4 × 1.22; stands on the floor or on another piece, needs 0.4 in front. `w` 0.6–1.6 (1), `stand` true/false, `c` finish.
- **`urli`** Brass urli, 0.62 × 0.62 × 0.16; stands on the floor or on another piece. `w` 0.35–1 (0.6), `met` metal.

## Panels & partitions

- **`arches`** Arched wall panels, 2.05 × 0.04 × 1.36; hangs on a wall. `fill` picture: flower / cross / star / leaf / bloom / peacock / pond / print / plain / cane / mirror (peacock), `pic` starts with: 0 / 1 / 2 / 3 / 4 / 5 (0), `tone` paper: #ffffff / #fbf4ee / #f6dfd6 / #dfe8d6 / #dbe6ee (#ffffff), `plain` cloth, `n` 1 / 2 / 3 (3), `shape` arch / capsule / rect (arch), `w` 0.3–0.9 (0.5), `h` 0.7–2.2 (1.3), `gap` space between: 0.04–0.6 (0.24), `y` 0.1–2.4 (0.95), `frame` finish, `fw` frame width: 0.016–0.06 (0.03), `lines` true/false, `drops` true/false.
- **`reel`** Floral panels with gold drops. A ready-made `arches`: Wallpaper panels, gold strips. Same options as `arches`.
- **`screen`** Brass and glass partition, 1.55 × 0.07 × 2.8; end to a wall. `n` 1–8 (4), `pw` panel width: 0.24–0.56 (0.36), `long` tall panels: mix / print / glass / smoke / cane (glass), `pic` starts with: 0 / 1 / 2 / 3 / 4 / 5 (0), `tone` paper: #ffffff / #fbf4ee / #f6dfd6 / #dfe8d6 / #dbe6ee (#ffffff), `ring` circles: match / cane / glass / smoke / mirror (smoke), `swap` start with the circle below: true/false, `met` metal, `gap` space between: 0–0.2 (0.03), `rod` rods at top and bottom: 0.08–0.45 (0.2).
- **`krishna`** Pichwai partition, 2.19 × 0.07 × 2.8; end to a wall. `n` 1–8 (5), `pw` panel width: 0.24–0.56 (0.4), `long` tall panels: mix / print / glass / smoke / cane (mix), `pic` starts with: 0 / 1 / 2 / 3 / 4 / 5 (0), `tone` paper: #ffffff / #fbf4ee / #f6dfd6 / #dfe8d6 / #dbe6ee (#ffffff), `ring` circles: match / cane / glass / smoke / mirror (match), `swap` start with the circle below: true/false, `met` metal, `gap` space between: 0–0.2 (0.04), `rod` rods at top and bottom: 0.08–0.45 (0.2).
- **`partition`** Partition, 1.4 × 0.07 × 2.4; end to a wall. `kind` type: slat / glass / jaali / wall (slat), `w` 0.5–3.4 (1.4), `h` 1–2.76 (2.4), `c` finish, `met` metal.
