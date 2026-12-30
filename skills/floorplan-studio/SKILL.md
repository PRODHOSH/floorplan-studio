---
name: floorplan-studio
description: Turns a floor plan (PDF, scan, photo, sketch or a list of room sizes) into a realistic 3D interior planner that runs in the browser, where people walk through their home at true size and add, move and restyle furniture, wardrobes, modular kitchens, TV walls, pooja units, partitions, curtains, floors and lights. Use when someone shares a floor plan or blueprint, or asks to see a house, flat, apartment or office in 3D, build a virtual walkthrough, plan or furnish rooms, try interior designs or cupboards before a renovation, or change a planner made with this skill.
license: MIT
---

# Floorplan Studio

A floor plan goes in. A 3D planner comes out: real sizes, real sunlight, furniture you can drag around. No Blender and no overnight renders.

The planner is already built, in `assets/planner`. **Your work is one file, `home.json`,** and the judgement behind it: reading the plan correctly, asking the right few questions, and furnishing the rooms like a good designer. Leave the 3D code alone unless someone wants a piece it does not have.

Needs Node 20+ and Chrome, Edge or Chromium.

## Steps

Copy this list and tick it off:

```
- [ ] 1 Read the plan
- [ ] 2 Ask what the plan cannot tell
- [ ] 3 Write home.json, check it, compare the drawings
- [ ] 4 Get a yes on the drawing
- [ ] 5 Furnish
- [ ] 6 Look at every room and fix
- [ ] 7 Test and hand over
```

### 1. Read the plan

Open the picture at full size. Zoom into every room and read each printed size twice. Follow [references/reading-plans.md](references/reading-plans.md): it covers feet and inches, sizes that include walls, and how to tell a window from a sliding door.

If you only have a list of room sizes, arrange the rooms yourself and say that the arrangement is yours.

### 2. Ask what the plan cannot tell

One round, four questions at most. Offer choices, put your suggestion first, and skip whatever you already know.

1. **What is it for?** Moving in, renovating, renting out, or just seeing it. This decides how much to furnish.
2. **Which way is north, and which city?** Only if the plan has no arrow. The sunlight depends on it. Never guess it silently.
3. **What must be there?** What stays, what they plan to buy or have built, and anything the household needs: a prayer corner, a work desk, a cot, a wheelchair turning.
4. **What should it feel like?** Give three directions made for this home, one sentence each. Photos of rooms they like are even better.

Also ask about anything you truly could not read, naming the room. If they are away or said "just build it", choose, write your choices down in one short list, and go on.

### 3. Write home.json

```bash
node <skill>/scripts/new.mjs <project>       # copies the planner and installs it
```

Replace the sample in `<project>/home.json`. The format is in [references/home-json.md](references/home-json.md). Put the size printed on the plan in `printed` for every room: the check compares it with what you drew. Leave out `furniture` for now.

```bash
node <skill>/scripts/check.mjs <project> --png
```

It lists every room and opening, finds overlaps, doors that lead nowhere and rooms you cannot reach, and draws `plan.png`. Fix every "must fix" line. Then put `plan.png` beside the original and compare: the outline, each door and which way it swings, each window, the balcony. **A plan can pass the check and still be wrong. Only the comparison catches a missing window or a mirrored flat.**

### 4. Get a yes

Show `plan.png` and ask whether it matches the home. Name what you were unsure about. Everything after this rests on it, so wait for the answer unless they told you to go ahead.

### 5. Furnish

Read [references/design.md](references/design.md), then choose from [references/catalogue.md](references/catalogue.md). Set the large pieces by wall and position. Let the planner place small ones by leaving their position out. Pick one wood, one metal and two colours for the whole home and repeat them.

Rooms you do not mention get a simple first layout, which is fine for a quick look and never the final design.

### 6. Look and fix

```bash
node <skill>/scripts/look.mjs <project>                       # model, plan and every room
node <skill>/scripts/look.mjs <project> --rooms living --views none --hour 19
```

**Open the pictures and look at them.** The script catches overlaps, blocked doors, covered windows and tight gaps. It cannot see that a room is dull, that the colours fight, or that the sofa faces a wall. For each room ask: would this be on the first page of a designer's portfolio? Does it feel like the people you asked about? Then change `home.json` and look again. Two or three rounds are normal.

Fix every "must fix". For each "look at", fix it or be able to say why it is fine.

### 7. Test and hand over

```bash
node <skill>/scripts/test.mjs <project>
```

Then start it with `npm run dev` in the project, show it running, and tell them:

- how to start it, and that everything can be changed by clicking on it
- what you assumed, such as ceiling height, wall thickness, north or an unreadable size
- that it is for planning: measure on site before ordering or building anything

If they want it online, read [references/publishing.md](references/publishing.md). A floor plan shows where someone lives and how to get in, so keep it private unless they say otherwise.

## When you need more

| Read | When |
|---|---|
| [references/reading-plans.md](references/reading-plans.md) | Before reading any plan |
| [references/home-json.md](references/home-json.md) | Writing or changing `home.json` |
| [references/catalogue.md](references/catalogue.md) | Choosing pieces, finishes and their options |
| [references/design.md](references/design.md) | Furnishing, colours, lighting, clearances |
| [references/extending.md](references/extending.md) | They want a piece, floor or feature that does not exist, or a photo copied exactly |
| [references/publishing.md](references/publishing.md) | Putting it online, private or public |

## What goes wrong

- **Sizes written with the walls included.** Add the rooms and walls along one side and compare with the overall size. If it is off by a wall or two, the printed sizes are not inner sizes.
- **A mirrored home.** `x` goes right and `y` goes down, exactly as on the page. Check one corner room against the original.
- **One door listed twice.** A door between two rooms belongs to one of them only, the room it opens into.
- **An L-shaped room.** Draw it as two rooms that touch. Where rooms touch there is no wall.
- **Old furniture still showing.** The browser keeps what the person changed. After an edit to `home.json` the new home opens, and their version waits under More, "My earlier changes".
- **A blank page or no light.** The machine has no working WebGL 2. The scripts say so; do not try to fix the planner.
- **Pieces you cannot find.** Do not fake one by stretching another. Say it is missing, use the nearest, or build it with `extending.md`.
