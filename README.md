# Floorplan Studio

Give your AI agent a floor plan. Get back a home you can walk through, furnish and argue about before anyone buys a sofa.

Made with Claude Opus 5.6 · [MIT licence](LICENSE)

![A furnished flat seen from above, then its living room as the sofa changes colour and evening falls, then the kitchen and a bedroom](docs/tour.gif)

It is a skill for coding agents such as Claude Code. The agent reads your plan, asks a few questions, draws the plan back so you can correct it, and then opens a 3D planner in your browser. Everything in that planner can be moved, resized and restyled by hand, so you don't have to go back to the agent for every change.

## Contents

- [From a drawing to a home](#from-a-drawing-to-a-home)
- [Install](#install)
- [What you can do in the planner](#what-you-can-do-in-the-planner)
- [Try the sample home](#try-the-sample-home)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Good to know](#good-to-know)
- [Help out](#help-out)
- [How this was made](#how-this-was-made)
- [Licence](#licence)

## From a drawing to a home

| The plan, as the agent understood it | The home |
|---|---|
| ![A clean floor plan with room names and sizes](docs/plan.webp) | ![The same home in the planner, with a list of furniture beside it](docs/planner.webp) |

You approve the left side before work starts on the right. A wrong wall is cheap to fix there.

## Install

```bash
npx skills add PRODHOSH/floorplan-studio
```

Or copy it by hand. For Claude Code:

```bash
git clone https://github.com/PRODHOSH/floorplan-studio
cp -r floorplan-studio/skills/floorplan-studio ~/.claude/skills/
```

For another agent, put the same folder wherever it keeps its skills. You need Node 20 or newer and Chrome, Edge or Chromium.

Then attach a plan and ask:

> Here's the floor plan of our new flat. Show it to me in 3D. We want a small pooja corner, and I work from home.

A PDF, a scan, a phone photo or a pencil sketch with sizes will do. So will a list of rooms and their sizes.

## What you can do in the planner

![A green L-shaped kitchen being edited, with door designs and colours in a side panel](docs/edit.webp)

- **Walk around** at eye level, or look down on the whole home, or use the flat plan.
- **Add any of 57 pieces**: wardrobes, L-shaped kitchens, TV walls, bookshelves, pooja units, brass partitions, window seats, bathrooms, lights, fans. Most have their own options for size, doors, wood and colour.
- **Drag things.** They line up with walls and each other, and tell you when a door can't open or a gap is too tight.
- **Open** the drawers and cupboards to see how they are laid out inside.
- **Change the light.** The sun follows the real direction, month and hour for your city. After dark, the lamps take over.
- **Measure**, save a picture, or save the design to a file.

It also works on a phone.

<table>
<tr>
<td><img src="docs/second_bed.webp" alt="Bedroom with patterned arched wardrobes and a study corner"></td>
<td><img src="docs/evening.webp" alt="Living room in the evening with a brass partition and a lit pooja unit"></td>
</tr>
<tr>
<td><img src="docs/ensuite.webp" alt="Green tiled bathroom with a walk-in shower"></td>
<td><img src="docs/dining.webp" alt="Round marble dining table under a green lamp"></td>
</tr>
</table>

These are screenshots of the planner, not renders made somewhere else.

## Try the sample home

You don't need an agent for this.

```bash
cd skills/floorplan-studio/assets/planner
npm install
npm run dev
```

That opens Banyan House, an invented two bedroom flat. Two more homes are in [`examples`](examples): a brick cottage measured in feet and a one-room loft. Both list only walls, doors and windows. The planner furnished them itself.

## How it works

```mermaid
flowchart LR
    A[Your floor plan] --> B[A few questions]
    B --> C[Plan drawn back to you]
    C -- Not right --> B
    C -- Looks right --> D[Rooms furnished]
    D --> E[Every room photographed]
    E -- Something is off --> D
    E -- All good --> F[You walk in]
```

The whole home is one text file, `home.json`:

```json
{ "name": "Living room", "type": "living", "rect": [0, 0, 5.4, 4.6], "printed": [5.4, 4.6], "floor": "oak" }
```

The agent writes that file and leaves the 3D code alone. Three scripts keep it honest:

| Script | What it does |
|---|---|
| `check.mjs` | Compares every room with the size printed on your plan, finds doors that lead nowhere, and draws the plan |
| `look.mjs` | Photographs each room and lists anything that overlaps or blocks a door |
| `test.mjs` | Uses the planner like a person would: adds, drags, turns, undoes, walks into every room, reloads |

The format is described in [home-json.md](skills/floorplan-studio/references/home-json.md), and every piece in [catalogue.md](skills/floorplan-studio/references/catalogue.md).

## Tech stack

| Part | Built with | What it does here |
|---|---|---|
| 3D | [three.js](https://threejs.org) 0.187 | Draws the home and works out the light, live in the browser |
| Soft shadows in corners | [N8AO](https://github.com/N8python/n8ao) | Makes furniture sit on the floor instead of floating |
| Camera look | [postprocessing](https://github.com/pmndrs/postprocessing) | Exposure, glow and smooth edges |
| Movement | [GSAP](https://gsap.com) | Opening doors and flying between rooms |
| Interface | Plain JavaScript and CSS | The panels, with no framework to learn |
| Building | [Vite](https://vite.dev) 8 | Starts the planner and packs it for the web |
| Checks | Node and [puppeteer-core](https://pptr.dev) | Clicks through the planner in a real browser |

There is no Blender, no backend and no account, and nothing to wait for overnight.

## Good to know

- Walls are straight and meet at right angles. A slanted wall becomes the nearest rectangle.
- One floor at a time, up to 16 rooms.
- It is for planning, not for building. Measure on site before you order anything.
- It has been tested in Chrome on a Mac. If something looks wrong in Safari, Firefox or on Windows, please open an issue.

**Your plan stays with you.** The planner runs on your own computer and sends nothing anywhere. Your agent does see the plan, as it sees any file you give it. A floor plan shows how to get into a home, so the skill suggests a login before putting one online.

## Help out

New furniture is very welcome, and so are bug reports from browsers I haven't tried. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to set things up, name your branch and add a piece. Security problems go by email, as [SECURITY.md](SECURITY.md) explains.

You can use AI for your code. Just know what it does, and write your issues and pull requests yourself.

## How this was made

The code, the guides and the sample homes were made with Claude Opus 5.6, directed by a person who wanted to see their own flat before furnishing it. The wall art came from an image generator, and 16 small models and the wood and fabric textures come from Poly Haven. The rest of the furniture is built in code. [CREDITS.md](CREDITS.md) lists everything.

## Licence

[MIT](LICENSE). The libraries, models and typeface keep their own licences.
