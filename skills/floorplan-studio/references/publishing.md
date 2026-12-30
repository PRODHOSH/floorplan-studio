# Putting it online

`npm run build` in the project makes a plain website in `dist/`. Any host for static files works, and it also runs from a sub-folder.

**Ask who should see it.** A home's plan shows its layout, its entrances and what is inside. Private is the default. "Nobody knows the link" is not private. Leave the address out of `name`: it appears in the page title.

## Private, for a few people

On Cloudflare, a Worker with Access in front asks for an email address and sends a one-time code. It is free for small groups. The person signs in, creates the account and presses deploy; prepare everything up to that point.

1. Add `wrangler.jsonc` next to `package.json`:

   ```json
   { "name": "home-planner", "compatibility_date": "2026-12-01", "workers_dev": true, "preview_urls": false, "assets": { "directory": "./dist" } }
   ```

2. **Lock it before the home goes up.** Deploy once with an empty page in `dist/index.html`. In the Cloudflare dashboard open the Worker, then Access, protect all traffic, and allow only the email addresses they give you.
3. Open the address in a private window. It must ask for an email. Only then run `npm run build` and `npx wrangler deploy`.
4. Test again in a private window, and also a direct file such as `/assets/…`.

Any host with a real login works as well. A password typed into the page itself does not protect the files.

## Public

Fine for a show home or an invented one. Deploy `dist/` to any static host. Check first that `home.json` has no names, address or notes, because it is part of the site.

## Sharing without a website

The camera button saves a picture. More, "Save design to a file" gives a small file that anyone with the same project can open.
