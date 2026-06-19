const STORAGE_KEY = "dartsMatchState";

const els = {
  player1Input: document.getElementById("player1Input"),
  player2Input: document.getElementById("player2Input"),
  starterButtons: document.getElementById("starterButtons"),
  starterP1Btn: document.getElementById("starterP1Btn"),
  starterP2Btn: document.getElementById("starterP2Btn"),
  startScoreSelect: document.getElementById("startScoreSelect"),
  startMatchBtn: document.getElementById("startMatchBtn"),
  resumeMatchBtn: document.getElementById("resumeMatchBtn"),
};

let selectedStarter = 0;

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function buildInitialState() {
  const startScore = Number.parseInt(els.startScoreSelect.value, 10);
  const player1 = (els.player1Input.value || "Player 1").trim().slice(0, 18) || "Player 1";
  const player2 = (els.player2Input.value || "Player 2").trim().slice(0, 18) || "Player 2";

  return {
    startScore,
    players: [player1, player2],
    scores: [startScore, startScore],
    wins: [0, 0],
    currentPlayer: selectedStarter,
    legStarter: selectedStarter,
    mugsAwayStarter: null,
    history: [],
    over: false,
    lastWinner: null,
  };
}

function refreshStarterButtons() {
  const p1 = (els.player1Input.value || "Player 1").trim().slice(0, 18) || "Player 1";
  const p2 = (els.player2Input.value || "Player 2").trim().slice(0, 18) || "Player 2";

  els.starterP1Btn.textContent = p1;
  els.starterP2Btn.textContent = p2;

  els.starterP1Btn.classList.toggle("active", selectedStarter === 0);
  els.starterP2Btn.classList.toggle("active", selectedStarter === 1);
}

function bootstrapResume() {
  const state = readState();
  if (!state || !Array.isArray(state.players) || !Array.isArray(state.scores)) return;

  els.resumeMatchBtn.hidden = false;
  if (state.players[0]) els.player1Input.value = state.players[0];
  if (state.players[1]) els.player2Input.value = state.players[1];
  if (state.startScore) els.startScoreSelect.value = String(state.startScore);
  if (typeof state.legStarter === "number") {
    selectedStarter = state.legStarter;
  } else if (typeof state.currentPlayer === "number") {
    selectedStarter = state.currentPlayer;
  }

  refreshStarterButtons();
}

els.starterButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const index = Number.parseInt(button.dataset.playerIndex || "0", 10);
  if (!Number.isFinite(index)) return;
  selectedStarter = index;
  refreshStarterButtons();
});

els.player1Input.addEventListener("input", refreshStarterButtons);
els.player2Input.addEventListener("input", refreshStarterButtons);

els.startMatchBtn.addEventListener("click", () => {
  const state = buildInitialState();
  writeState(state);
  window.location.href = "game.html";
});

els.resumeMatchBtn.addEventListener("click", () => {
  window.location.href = "game.html";
});

bootstrapResume();
refreshStarterButtons();
