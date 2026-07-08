# Darts Scorer (v2)

[![Tests](https://github.com/s-maddrellmander/darts-scorer/actions/workflows/tests.yml/badge.svg)](https://github.com/s-maddrellmander/darts-scorer/actions/workflows/tests.yml)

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
- Checkout guide with up to three valid 3-dart routes for the active score
- Bust rules applied (including leaving 1)
- Undo last turn
- Start next leg while keeping match wins
- Match state persisted in local storage
- End-to-end test suite with Playwright
- CI test execution on pushes to all branches, pull requests, and nightly schedule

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

## Test Suite

Prerequisites:

- Node.js 20+
- npm
- Python 3

Install dependencies:

```
npm install
```

Install Playwright browser:

```
npx playwright install --with-deps chromium
```

Run tests:

```
npm test
```

Workflow file:

- `.github/workflows/tests.yml`

Triggers:

- Push to all branches
- Pull requests
- Nightly schedule (`02:17 UTC`)
- Manual (`workflow_dispatch`)

## Host on your server

Upload all files in this directory to any static web root.

No build step and no backend required.
