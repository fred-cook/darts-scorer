# Darts Scorer (v2)

Mobile-first darts scoring you can host as plain static files.

## Current features

- Two-page flow:
  - setup page for player names and starting score
  - game page for scoring and match play
- Two-player X01 match with legs won tracking
- Double-out checkout required to win a leg (bull counts as double)
- Two score entry styles:
  - total mode (quick totals + keypad)
  - dart mode (single/double/triple selector + numeric dart input)
- Checkout guide with up to two valid 3-dart routes for the active score
- Bust rules applied (including leaving 1)
- Undo last turn
- Start next leg while keeping match wins
- Match state persisted in local storage

## Files

- index.html (setup page)
- game.html (scoring page)
- styles.css
- setup.js
- game.js

## Run locally

From this folder:

python3 -m http.server 8080

Then open:

http://localhost:8080

## Host on your server

Upload all files in this directory to any static web root.

No build step and no backend required.
