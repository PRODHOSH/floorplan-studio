# Security

Found a way this project could put someone's home, files or computer at risk? Please tell me privately first.

**Email [hello@prodhosh.me](mailto:hello@prodhosh.me)** with "Floorplan Studio security" in the subject. Please don't open a public issue for it.

## Contents

- [What to write](#what-to-write)
- [What happens next](#what-happens-next)
- [What counts](#what-counts)
- [Which version is covered](#which-version-is-covered)
- [Keep your own home private](#keep-your-own-home-private)

## What to write

- What goes wrong, and what someone could do with it
- The steps to see it happen
- Your browser, your system and the version of the code (`git log -1` shows it)
- A screenshot or a small file that shows it, if you have one

Use a sample home. Please don't send your own floor plan.

## What happens next

A person reads your email and answers. This is a small project, so give it a few days. Once the problem is fixed you'll be told, and thanked by name if you'd like that. Please keep it private until then.

## What counts

| Please email | A normal issue is fine |
|---|---|
| The planner sends a plan or a design somewhere | A crash or a blank page |
| Opening someone's `home.json` or design file runs their code | A door or wall in the wrong place |
| A script changes files outside the project folder | A piece that looks wrong |
| Following the publishing guide leaves a private home open to strangers | A slow computer |
| A text or file in the skill makes an agent do something harmful | A question about how it works |

A problem in a package this project uses, such as three.js or Vite, is best reported to that package. If it puts people here at risk, send an email as well.

## Which version is covered

The newest version on `main`. Older copies don't get separate fixes, so update before you report.

## Keep your own home private

A floor plan shows where the doors are and how rooms connect. A few habits help:

- The planner runs on your computer and sends nothing anywhere. The agent you give the plan to does see it, so check what that service keeps.
- Leave your address and full name out of `home.json`. The file becomes part of the site if you publish it.
- A link nobody knows is not a lock. Before you put your home online, follow [the publishing guide](skills/floorplan-studio/references/publishing.md).
- Don't put real plans in issues or pull requests. Those are public.
