const { test, expect } = require("@playwright/test");

async function startMatch(page, options = {}) {
  await page.goto("/index.html");
  if (options.player1) {
    await page.getByLabel("Player 1").fill(options.player1);
  }
  if (options.player2) {
    await page.getByLabel("Player 2").fill(options.player2);
  }
  if (options.startScore) {
    await page.locator("#startScoreSelect").selectOption(String(options.startScore));
  }
  if (typeof options.starter === "number") {
    await page.locator(`#starterButtons button[data-player-index=\"${options.starter}\"]`).click();
  }
  await page.locator("#startMatchBtn").click();
  await expect(page).toHaveURL(/\/game\.html/);
}

function stateWith(overrides) {
  return {
    startScore: 501,
    players: ["Player 1", "Player 2"],
    scores: [501, 501],
    wins: [0, 0],
    currentPlayer: 0,
    legStarter: 0,
    mugsAwayStarter: null,
    history: [],
    over: false,
    lastWinner: null,
    ...overrides,
  };
}

test("setup starts match with selected starter", async ({ page }) => {
  await startMatch(page, { player1: "Sam", player2: "Fred", starter: 1, startScore: 301 });

  await expect(page.locator(".player-card.active .player-name")).toContainText("Fred");
  await expect(page.locator(".player-card").first()).toContainText("Sam");
  await expect(page.locator(".player-card").nth(1)).toContainText("Fred");
});

test("total mode submit and undo restores prior state", async ({ page }) => {
  await startMatch(page);

  await page.locator("#totalKeypad button[data-key='4']").click();
  await page.locator("#totalKeypad button[data-key='5']").click();
  await expect(page.locator("#turnValue")).toHaveText("45");

  await page.locator("#submitTurnBtn").click();
  await expect(page.locator(".player-card").first().locator(".player-score")).toHaveText("456");
  await expect(page.locator(".player-card.active .player-name")).toContainText("Player 2");

  await page.locator("#undoBtn").click();
  await expect(page.locator(".player-card").first().locator(".player-score")).toHaveText("501");
  await expect(page.locator(".player-card.active .player-name")).toContainText("Player 1");
});

test("dart mode undo removes one in-progress dart", async ({ page }) => {
  await startMatch(page);

  await page.locator(".mode[data-mode='dart']").click();
  await page.locator("#segmentGrid button[data-segment='20']").click();

  await expect(page.locator("#turnValue")).toHaveText("20");
  await expect(page.locator("#turnMetaText")).toContainText("S20");
  await expect(page.locator("#undoBtn")).toHaveText("Undo Dart");

  await page.locator("#undoBtn").click();
  await expect(page.locator("#turnValue")).toHaveText("0");
  await expect(page.locator("#turnMetaText")).toContainText("Tap up to 3 dart segments");
  await expect(page.locator("#undoBtn")).toHaveText("Undo");
});

test("mode switch shows only one entry panel", async ({ page }) => {
  await startMatch(page);

  await expect(page.locator("#totalEntryPanel")).toBeVisible();
  await expect(page.locator("#dartEntryPanel")).toBeHidden();

  await page.locator(".mode[data-mode='dart']").click();
  await expect(page.locator("#dartEntryPanel")).toBeVisible();
  await expect(page.locator("#totalEntryPanel")).toBeHidden();

  await page.locator(".mode[data-mode='total']").click();
  await expect(page.locator("#totalEntryPanel")).toBeVisible();
  await expect(page.locator("#dartEntryPanel")).toBeHidden();
});

test("checkout panel keeps one path row", async ({ page }) => {
  await startMatch(page);
  await expect(page.locator("#checkoutRoutesList li")).toHaveCount(1);
});

test("checkout guidance provides one concrete route when available", async ({ page }) => {
  await page.addInitScript((seed) => {
    localStorage.setItem("dartsMatchState", JSON.stringify(seed));
  }, stateWith({ startScore: 501, scores: [158, 158], currentPlayer: 0 }));

  await page.goto("/game.html");

  const routeTexts = await page.locator("#checkoutRoutesList li strong").allTextContents();
  const concreteRoutes = routeTexts.filter((text) => text.trim() !== "--");

  expect(concreteRoutes.length).toBe(1);
  expect(concreteRoutes[0]).toContain("T20");
});

test("exact total finish wins leg without extra confirmation", async ({ page }) => {
  await page.addInitScript((seed) => {
    localStorage.setItem("dartsMatchState", JSON.stringify(seed));
  }, stateWith({ startScore: 40, scores: [40, 40] }));

  await page.goto("/game.html");
  await page.locator("#totalKeypad button[data-key='4']").click();
  await page.locator("#totalKeypad button[data-key='0']").click();
  await page.locator("#submitTurnBtn").click();

  await expect(page.locator("#feedbackText")).toContainText("wins the leg");
  await expect(page.locator(".player-card").first().locator(".player-score")).toHaveText("0");
  await expect(page.locator(".player-card").first()).toContainText("Legs won: 1");
  await expect(page.locator("#nextLegBtn")).toBeVisible();
});

test("winner increments legs and next leg starts with loser", async ({ page }) => {
  await page.addInitScript((seed) => {
    localStorage.setItem("dartsMatchState", JSON.stringify(seed));
  }, stateWith({ startScore: 501, scores: [32, 40], currentPlayer: 0, legStarter: 0 }));

  await page.goto("/game.html");
  await page.locator(".mode[data-mode='dart']").click();
  await page.locator("#multiplierButtons button[data-mult='2']").click();
  await page.locator("#segmentGrid button[data-segment='16']").click();
  await page.locator("#submitTurnBtn").click();

  await expect(page.locator("#feedbackText")).toContainText("wins the leg");
  await expect(page.locator(".player-card").first()).toContainText("Legs won: 1");
  await expect(page.locator("#nextLegBtn")).toBeVisible();

  await page.locator("#nextLegBtn").click();
  await expect(page.locator(".player-card.active .player-name")).toContainText("Player 2");
  await expect(page.locator(".player-card").first().locator(".player-score")).toHaveText("501");
  await expect(page.locator(".player-card").nth(1).locator(".player-score")).toHaveText("501");
});
