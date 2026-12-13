# Wedding e-invitations (GitHub Pages)

Static site, no build step.

- `index.html`: homepage linking to the three invites.
- `classic/`, `water/`, `sakura/`: each is a complete, standalone invite. Copy one folder to start a new client.

## Publish on GitHub Pages

1. Create a repository and upload the contents of this folder to the root (keep `.nojekyll`).
2. In the repository go to **Settings > Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. After a minute the site is live at `https://<user>.github.io/<repo>/`.

## Editing an invite

Each invite folder has a `config.js` with every name, date, venue, seat count, dress code, RSVP deadline and the Google Form link. Images live in that folder's `images/`. Fonts are Google Fonts.

- `theme`: `"classic"`, `"water"` or `"sakura"`.
- `decor`: optional `corner`, `background`, `rings`, `gate`, `moon` images (transparent PNG/WebP).
- `couple.photoFramed: true` shows a photo that already has its own frame as-is.
- Per-guest links: `?guest=Santos%20Family&seats=4`.

Placeholders to replace before sending: the Google Form URL (`rsvp.formUrl`), map screenshots and venue details, and the couple photos in Classic and Sakura.
