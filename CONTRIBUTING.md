# Contributing

Thanks for wanting to help. You don't have to be a 3D person. A clear bug report, a better sentence in a guide or a new chair are all useful.

## Contents

- [Ways to help](#ways-to-help)
- [Set it up](#set-it-up)
- [Find your way around](#find-your-way-around)
- [Make a change](#make-a-change)
- [Name your branch](#name-your-branch)
- [Write your commits](#write-your-commits)
- [Add a piece of furniture](#add-a-piece-of-furniture)
- [Check your work](#check-your-work)
- [Open a pull request](#open-a-pull-request)
- [Using AI](#using-ai)
- [Privacy and pictures](#privacy-and-pictures)

## Ways to help

| You want to | Start here |
|---|---|
| Report something broken | [Open an issue](https://github.com/PRODHOSH/floorplan-studio/issues/new/choose) |
| Suggest a piece or a feature | [Open an issue](https://github.com/PRODHOSH/floorplan-studio/issues/new/choose) |
| Fix a bug or improve a guide | Go ahead and send a pull request |
| Build something large | Open an issue first, so nobody works for a week on something that won't fit |
| Report a security problem | Email, as described in [SECURITY.md](SECURITY.md) |

Testing in Safari, in Firefox and on Windows is especially welcome. So far the planner has only been tested in Chrome on a Mac.

## Set it up

You need [Node](https://nodejs.org) 20 or newer and Chrome, Edge or Chromium. Fork the repo, then:

```bash
git clone https://github.com/YOUR-NAME/floorplan-studio
cd floorplan-studio/skills/floorplan-studio/assets/planner
npm install
npm run dev
```

Open the address it prints. You should see Banyan House, the sample home:

![The planner showing Banyan House from above, with the furniture list on the right](docs/planner.webp)

Changes to the code show up as soon as you save.

## Find your way around

| Folder | What is in it |
|---|---|
| `skills/floorplan-studio/SKILL.md` | What the agent reads first |
| `skills/floorplan-studio/references` | Guides the agent opens when it needs them |
| `skills/floorplan-studio/scripts` | Checks a plan, takes photos, tests the planner |
| `skills/floorplan-studio/assets/planner` | The planner itself |
| `examples` | Invented homes to test with |
| `tools` | Makes the pictures, textures and the furniture list |

[extending.md](skills/floorplan-studio/references/extending.md) says what each source file does.

## Make a change

1. Make a branch from `main`.
2. Change one thing. If you notice something else on the way, give it its own branch.
3. Leave the rest alone. Please don't reformat files, rename things or update packages unless that is the change.
4. [Check your work](#check-your-work).
5. Open a pull request.

## Name your branch

Write `type/what-it-does`, in small letters with dashes. Someone should know what is inside without opening it.

| Type | For | Example |
|---|---|---|
| `piece/` | New furniture | `piece/bunk-bed` |
| `feature/` | Something new the planner can do | `feature/copy-room-colours` |
| `fix/` | A bug | `fix/wardrobe-jumps-through-wall` |
| `skill/` | How the agent reads plans or asks questions | `skill/read-millimetre-plans` |
| `docs/` | Guides and README | `docs/windows-setup` |

Names such as `patch-1`, `update`, `my-changes` or `final-v2` tell nobody anything. Please rename those before you open a pull request.

## Write your commits

One commit does one thing. Say what it does, in a short line that starts with a verb:

| Good | Not so good |
|---|---|
| `Stop wardrobes from jumping through walls` | `fix bug` |
| `Add a bunk bed with drawers` | `changes` |
| `Explain how to read plans in millimetres` | `update docs, fix door, new colours` |

## Add a piece of furniture

This is the best place to start. A good piece has real sizes, rounded edges and a few options of its own, like this kitchen:

![A green kitchen selected in the planner, with its door designs and colours in the side panel](docs/edit.webp)

1. Read "A new piece" in [extending.md](skills/floorplan-studio/references/extending.md). When you work in this repo, change the planner in `skills/floorplan-studio/assets/planner`.
2. Build the piece and add its line to `CATALOG` in `src/furniture.js`.
3. With `npm run dev` still running, open a second terminal in the main folder. Take the picture for the list and update the written catalogue. Use your piece's own key in place of `stool`:

   ```bash
   node tools/thumbs.mjs stool
   ```

   ```bash
   node tools/catalogue.mjs
   ```

4. Put it in a room and look at it from two sides, by day and at night.

## Check your work

Run these from the main folder:

```bash
node skills/floorplan-studio/scripts/test.mjs skills/floorplan-studio/assets/planner
```

```bash
node skills/floorplan-studio/scripts/look.mjs skills/floorplan-studio/assets/planner
```

The first one uses the planner like a person would and should end with "All good." The second one photographs every room into `assets/planner/shots`.

Then open those photos and look at them. A test can't tell you that a chair is ugly.

If you changed how plans are read, run this too:

```bash
node skills/floorplan-studio/scripts/check.mjs examples/brick-cottage/home.json
```

## Open a pull request

The template asks what changed, why, and what it looks like now. For anything you can see, add a picture from before and one from after, taken from the same spot.

Keep it small. A small pull request gets read properly. A huge one waits.

You may be asked to change something. That is normal, and it isn't about you.

## Using AI

Use AI as much as you like. This project was made with Claude Opus 5.6, so it would be odd to say anything else.

There are two rules.

**You own what you submit.** Read every line before you send it. Know what it does and why it is there, because you may be asked. Agents like to tidy up files nobody asked about, so check the diff and take out whatever doesn't belong.

**Write to people yourself.** Issues, pull request descriptions and replies should come from you, not from a model. Generated text is long, says little, and nobody enjoys reading it. Short is fine. Imperfect English is fine too. If you prefer to write in your own language and translate it, that's also fine.

A pull request may be closed if its author can't explain it.

## Privacy and pictures

- **Never add a real home.** No real plans, addresses, names or photos of someone's rooms, in code or in issues. Use the sample homes or invent one.
- **Only add files you may share.** CC0 is easiest. [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com) are good places to look. List every model, texture and picture in [CREDITS.md](CREDITS.md), including those made with an image generator.
- By sending a contribution you agree that it is shared under the project's [MIT licence](LICENSE).
