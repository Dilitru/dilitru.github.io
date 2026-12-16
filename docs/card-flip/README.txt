FLIP MATCH (Game Zone) - TV version for GitHub Pages
=====================================================
Plain HTML/CSS/JS, no build step. Tested in Chrome 55 (old Android TV floor).

Put it on GitHub Pages:
1. Upload EVERYTHING inside this folder (index.html, style.css, fonts.css,
   game.js and the assets folder) to the root of your repository.
   Keep the files separate - do not merge them into one file.
2. Repository Settings > Pages > Source: "Deploy from a branch",
   branch "main", folder "/ (root)". Save.
3. Open https://<your-user>.github.io/<repo>/ on the TV.

Settings you may want to edit are at the top of game.js
(GAME_TIME, PAIRS_TO_WIN, MATCH_SHOW_MS, PRIZES).
The game instructions text is in index.html, marked PLACEHOLDER.
