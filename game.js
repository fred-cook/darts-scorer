const STORAGE_KEY = "dartsMatchState";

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

function buildFallbackState() {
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
  };
}

const state = (() => {
  const saved = readState();
  if (!saved) return buildFallbackState();
  return {
    ...buildFallbackState(),
    ...saved,
  };
})();

let mode = "total";
let totalInput = "0";
let dartSegment = "20";
let dartMultiplier = 1;
let currentDarts = [];

const els = {
  scoreboard: document.getElementById("scoreboard"),
  checkoutLiveText: document.getElementById("checkoutLiveText"),
  checkoutRoutesList: document.getElementById("checkoutRoutesList"),
  checkoutNoteText: document.getElementById("checkoutNoteText"),
  undoBtn: document.getElementById("undoBtn"),
  activePlayerText: document.getElementById("activePlayerText"),
  modeSwitch: document.getElementById("modeSwitch"),
  turnValue: document.getElementById("turnValue"),
  turnRemainingText: document.getElementById("turnRemainingText"),
  turnMetaText: document.getElementById("turnMetaText"),
  totalEntryPanel: document.getElementById("totalEntryPanel"),
  dartEntryPanel: document.getElementById("dartEntryPanel"),
  totalKeypad: document.getElementById("totalKeypad"),
  finishCheckWrap: document.getElementById("finishCheckWrap"),
  finishDoubleCheck: document.getElementById("finishDoubleCheck"),
  multiplierButtons: document.getElementById("multiplierButtons"),
  segmentGrid: document.getElementById("segmentGrid"),
  dartPreview: document.getElementById("dartPreview"),
  submitTurnBtn: document.getElementById("submitTurnBtn"),
  nextLegBtn: document.getElementById("nextLegBtn"),
  feedbackText: document.getElementById("feedbackText"),
  historyList: document.getElementById("historyList"),
};

function setFeedback(text, type = "error") {
  els.feedbackText.textContent = text;
  els.feedbackText.className = type === "win" ? "feedback win" : "feedback";
}

function clearFeedback() {
  setFeedback("");
}

function getActivePlayerName() {
  return state.players[state.currentPlayer];
}

function isStandardNumberSegment(segment) {
  const value = Number.parseInt(segment, 10);
  return Number.isInteger(value) && value >= 1 && value <= 20;
}

function dartLabelForSelection(segment, multiplier) {
  if (segment === "outer") return "25";
  if (segment === "bull") return "BULL";

  const number = Number.parseInt(segment, 10);
  if (multiplier === 1) return `S${number}`;
  if (multiplier === 2) return `D${number}`;
  return `T${number}`;
}

function renderScoreboard() {
  const cards = state.players
    .map((name, index) => {
      const score = state.scores[index];
      const wins = state.wins[index] || 0;
      const progress = ((state.startScore - score) / state.startScore) * 100;
      const safeProgress = Math.max(0, Math.min(100, progress));
      const active = index === state.currentPlayer && !state.over;
      const turnFlag = active ? '<span class="turn-flag">Throwing</span>' : "";

      return `
        <article class="player-card ${active ? "active" : ""}" data-player-index="${index}">
          <div class="player-meta">
            <div class="player-name">${name}</div>
            <div class="player-status">Legs won: ${wins}${turnFlag}</div>
          </div>
          <div class="player-score">${score}</div>
          <div class="progress-wrap" aria-hidden="true">
            <div class="progress" style="width: ${safeProgress.toFixed(2)}%"></div>
          </div>
        </article>
      `;
    })
    .join("");

  els.scoreboard.innerHTML = cards;
}

function renderHistory() {
  if (!state.history.length) {
    els.historyList.innerHTML = "<li>No turns yet.</li>";
    return;
  }

  const recent = [...state.history].slice(-10).reverse();
  els.historyList.innerHTML = recent
    .map((turn) => {
      if (turn.win) {
        return `<li><strong>${turn.player}</strong> checked out with <strong>${turn.score}</strong> (${turn.finishLabel})</li>`;
      }

      if (turn.bust) {
        return `<li><strong>${turn.player}</strong> bust (${turn.score}), remains on ${turn.previous}</li>`;
      }

      return `<li><strong>${turn.player}</strong> ${turn.previous} -> ${turn.next} (${turn.score})</li>`;
    })
    .join("");
}

function buildCheckoutRoutes(score) {
  if (score < 2 || score > 170) return [];

  const setupShots = [];
  for (let n = 20; n >= 1; n -= 1) {
    setupShots.push({ score: 3 * n, label: `T${n}` });
  }
  for (let n = 20; n >= 1; n -= 1) {
    setupShots.push({ score: 2 * n, label: `D${n}` });
  }
  for (let n = 20; n >= 1; n -= 1) {
    setupShots.push({ score: n, label: `S${n}` });
  }
  setupShots.push({ score: 25, label: "25" });
  setupShots.push({ score: 50, label: "BULL" });

  const finishShots = [];
  for (let n = 20; n >= 1; n -= 1) {
    finishShots.push({ score: 2 * n, label: `D${n}` });
  }
  finishShots.push({ score: 50, label: "BULL" });

  const results = [];
  const seen = new Set();

  for (const z of finishShots) {
    if (z.score === score) {
      const key = z.label;
      if (!seen.has(key)) {
        seen.add(key);
        results.push([z.label]);
      }
    }
  }

  for (const a of setupShots) {
    for (const z of finishShots) {
      if (a.score + z.score === score) {
        const combo = [a.label, z.label];
        const key = combo.join(" ");
        if (!seen.has(key)) {
          seen.add(key);
          results.push(combo);
        }
      }
    }
  }

  for (const a of setupShots) {
    for (const b of setupShots) {
      for (const z of finishShots) {
        if (a.score + b.score + z.score === score) {
          const combo = [a.label, b.label, z.label];
          const key = combo.join(" ");
          if (!seen.has(key)) {
            seen.add(key);
            results.push(combo);
          }
        }
      }
    }
  }

  return results.slice(0, 3).map((r) => r.join("  "));
}

function renderCheckoutPanel(liveText, routes = [], noteText = "") {
  els.checkoutLiveText.textContent = liveText;
  els.checkoutNoteText.textContent = noteText;

  const fixedRouteSlots = [0, 1, 2].map((index) => {
    const route = routes[index];
    if (route) {
      return `<li><span>Path ${index + 1}</span><strong>${route}</strong></li>`;
    }

    return `<li class="route-empty"><span>Path ${index + 1}</span><strong>--</strong></li>`;
  });

  els.checkoutRoutesList.innerHTML = fixedRouteSlots.join("");
}

function getPendingTurnScore() {
  if (mode === "total") {
    const value = Number.parseInt(totalInput, 10);
    return Number.isFinite(value) ? value : 0;
  }

  return currentDarts.reduce((sum, d) => sum + d.value, 0);
}

function getProvisionalRemaining() {
  return state.scores[state.currentPlayer] - getPendingTurnScore();
}

function updateTurnRemainingDisplay() {
  if (state.over) {
    els.turnRemainingText.textContent = "Leg done";
    return;
  }

  const remaining = getProvisionalRemaining();
  if (remaining < 0 || remaining === 1) {
    els.turnRemainingText.textContent = "Bust";
    return;
  }

  if (remaining === 0) {
    els.turnRemainingText.textContent = "Out";
    return;
  }

  els.turnRemainingText.textContent = `Left ${remaining}`;
}

function renderCheckoutGuide() {
  if (state.over) {
    renderCheckoutPanel(
      "Leg finished",
      [],
      "Start next leg to see live checkout guidance for the new thrower."
    );
    return;
  }

  const startRemaining = state.scores[state.currentPlayer];
  const pending = getPendingTurnScore();
  const remaining = startRemaining - pending;

  if (pending > 0 && (remaining < 0 || remaining === 1)) {
    renderCheckoutPanel(
      `${getActivePlayerName()} on ${startRemaining}. Entered ${pending}, bust leave.`,
      [],
      "This turn cannot finish. Submit for bust or adjust entry."
    );
    return;
  }

  if (pending > 0 && remaining === 0) {
    renderCheckoutPanel(
      `${getActivePlayerName()} on ${startRemaining}. Entered ${pending}, out attempt.`,
      [],
      "Finishing dart must be a double or bull."
    );
    return;
  }

  if (remaining > 170 || remaining < 2) {
    if (pending > 0) {
      renderCheckoutPanel(
        `${getActivePlayerName()} on ${startRemaining}. Entered ${pending}, left ${remaining}.`,
        [],
        "No 3-dart finish available from this leave."
      );
    } else {
      renderCheckoutPanel(
        `${getActivePlayerName()} to throw on ${remaining}.`,
        [],
        "No 3-dart finish available yet."
      );
    }
    return;
  }

  const routes = buildCheckoutRoutes(remaining);
  if (!routes.length) {
    if (pending > 0) {
      renderCheckoutPanel(
        `${getActivePlayerName()} on ${startRemaining}. Entered ${pending}, left ${remaining}.`,
        [],
        "No valid 3-dart route ends on a double or bull from this leave."
      );
    } else {
      renderCheckoutPanel(
        `${getActivePlayerName()} to throw on ${remaining}.`,
        [],
        "No valid 3-dart route ends on a double or bull from this leave."
      );
    }
    return;
  }

  if (pending > 0) {
    renderCheckoutPanel(
      `${getActivePlayerName()} on ${startRemaining}. Entered ${pending}, left ${remaining}.`,
      routes,
      "Three suggested checkout paths from the current leave."
    );
  } else {
    renderCheckoutPanel(
      `${getActivePlayerName()} to throw on ${remaining}.`,
      routes,
      "Three suggested checkout paths from current score."
    );
  }
}

function renderActivePlayerText() {
  if (state.over) {
    const winner = state.lastWinner == null ? "Winner" : state.players[state.lastWinner];
    els.activePlayerText.textContent = `${winner} won the leg.`;
    return;
  }

  let text = `Turn now: ${getActivePlayerName()}`;
  if (!state.history.length && state.currentPlayer === state.mugsAwayStarter) {
    text += " (mugs away)";
  }

  els.activePlayerText.textContent = text;
}

function renderMode() {
  const modeButtons = [...els.modeSwitch.querySelectorAll(".mode")];
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle("active", active);
  });

  els.totalEntryPanel.hidden = mode !== "total";
  els.dartEntryPanel.hidden = mode !== "dart";
  els.turnMetaText.hidden = mode !== "dart";
}

function updateTotalInput(value) {
  const safe = Math.max(0, Math.min(180, value));
  totalInput = String(safe);
  els.turnValue.textContent = totalInput;
  updateTurnRemainingDisplay();
  renderCheckoutGuide();

  if (!state.over) {
    const remaining = state.scores[state.currentPlayer] - safe;
    els.finishCheckWrap.hidden = remaining !== 0;
    if (remaining !== 0) {
      els.finishDoubleCheck.checked = false;
    }
  }
}

function updateMultiplierAvailability() {
  const allowMultiplier = isStandardNumberSegment(dartSegment);
  const buttons = [...els.multiplierButtons.querySelectorAll(".mult")];

  buttons.forEach((btn) => {
    const mult = Number.parseInt(btn.dataset.mult, 10);
    btn.disabled = !allowMultiplier && mult > 1;
  });

  if (!allowMultiplier) {
    dartMultiplier = 1;
  }
}

function renderSegmentSelection() {
  const buttons = [...els.segmentGrid.querySelectorAll("button")];
  buttons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.segment === dartSegment);
  });
}

function updateDartPreview() {
  updateMultiplierAvailability();
  renderSegmentSelection();

  els.dartPreview.textContent = dartLabelForSelection(dartSegment, dartMultiplier);

  const buttons = [...els.multiplierButtons.querySelectorAll(".mult")];
  buttons.forEach((btn) => {
    btn.classList.toggle("active", Number.parseInt(btn.dataset.mult, 10) === dartMultiplier);
  });
}

function updateDartTurnDisplay() {
  if (!currentDarts.length) {
    els.turnValue.textContent = "0";
    els.turnMetaText.hidden = false;
    els.turnMetaText.textContent = "Tap up to 3 dart segments";
    updateTurnRemainingDisplay();
    renderCheckoutGuide();
    return;
  }

  const labels = currentDarts.map((d) => d.label).join("  |  ");
  const total = currentDarts.reduce((sum, d) => sum + d.value, 0);
  els.turnValue.textContent = String(total);
  els.turnMetaText.hidden = false;
  els.turnMetaText.textContent = labels;
  updateTurnRemainingDisplay();
  renderCheckoutGuide();
}

function pushHistory(entry) {
  state.history.push(entry);
  writeState(state);
}

function rotatePlayer() {
  state.currentPlayer = (state.currentPlayer + 1) % state.players.length;
}

function setCurrentPlayer(index) {
  if (!Number.isFinite(index) || index < 0 || index >= state.players.length) return;
  if (state.over) {
    setFeedback("Leg finished. Start next leg.");
    return;
  }
  if (state.currentPlayer === index) return;

  state.currentPlayer = index;
  state.mugsAwayStarter = null;
  resetTurnEntry();
  clearFeedback();
  renderAll();
}

function getTurnPayload() {
  if (mode === "total") {
    const score = Number.parseInt(totalInput, 10);
    if (!Number.isFinite(score) || score < 0 || score > 180) {
      return { error: "Enter a valid total between 0 and 180." };
    }

    return {
      score,
      finishDouble: els.finishDoubleCheck.checked,
      finishLabel: els.finishDoubleCheck.checked ? "double confirmed" : "not confirmed",
      detail: `Total ${score}`,
    };
  }

  if (!currentDarts.length) {
    return { error: "Add at least one dart in dart mode." };
  }

  const score = currentDarts.reduce((sum, d) => sum + d.value, 0);
  const last = currentDarts[currentDarts.length - 1];

  return {
    score,
    finishDouble: last.isDouble,
    finishLabel: last.label,
    detail: currentDarts.map((d) => d.label).join(" "),
  };
}

function resetTurnEntry() {
  totalInput = "0";
  els.finishDoubleCheck.checked = false;
  currentDarts = [];
  dartSegment = "20";
  dartMultiplier = 1;
  updateTotalInput(0);
  updateDartPreview();
  updateDartTurnDisplay();
}

function updateUndoButtonState() {
  const hasPendingDartEdits = mode === "dart" && currentDarts.length > 0;
  els.undoBtn.disabled = !hasPendingDartEdits && state.history.length === 0;
  els.undoBtn.textContent = hasPendingDartEdits ? "Undo Dart" : "Undo";
}

function submitTurn() {
  clearFeedback();

  if (state.over) {
    setFeedback("Leg finished. Start next leg.");
    return;
  }

  const payload = getTurnPayload();
  if (payload.error) {
    setFeedback(payload.error);
    return;
  }

  const player = state.currentPlayer;
  const previous = state.scores[player];
  const next = previous - payload.score;

  const baseline = {
    playerIndex: player,
    player: state.players[player],
    previous,
    score: payload.score,
    next,
    mode,
    detail: payload.detail,
    finishLabel: payload.finishLabel,
    prevOver: state.over,
    prevCurrentPlayer: state.currentPlayer,
    prevScores: [...state.scores],
    prevWins: [...state.wins],
    prevLastWinner: state.lastWinner,
    prevMugsAwayStarter: state.mugsAwayStarter,
  };

  if (next < 0 || next === 1) {
    pushHistory({ ...baseline, bust: true, win: false, next: previous });
    rotatePlayer();
    resetTurnEntry();
    setFeedback(next === 1 ? "Bust on 1 (double-out required)." : "Bust. Score stays the same.");
    renderAll();
    return;
  }

  if (next === 0 && !payload.finishDouble) {
    pushHistory({ ...baseline, bust: true, win: false, next: previous });
    rotatePlayer();
    resetTurnEntry();
    setFeedback("Bust. Finishing dart must be a double or bull.");
    renderAll();
    return;
  }

  state.scores[player] = next;

  if (next === 0) {
    state.over = true;
    state.lastWinner = player;
    state.wins[player] = (state.wins[player] || 0) + 1;
    pushHistory({ ...baseline, bust: false, win: true, next: 0 });
    setFeedback(`${state.players[player]} wins the leg.`, "win");
    resetTurnEntry();
    renderAll();
    return;
  }

  pushHistory({ ...baseline, bust: false, win: false });
  rotatePlayer();
  resetTurnEntry();
  renderAll();
}

function undoTurn() {
  if (mode === "dart" && currentDarts.length > 0) {
    currentDarts.pop();
    updateDartTurnDisplay();
    updateUndoButtonState();
    clearFeedback();
    return;
  }

  const last = state.history.pop();
  if (!last) return;

  state.over = last.prevOver;
  state.currentPlayer = last.prevCurrentPlayer;
  state.scores = [...last.prevScores];
  state.wins = [...last.prevWins];
  state.lastWinner = last.prevLastWinner;
  state.mugsAwayStarter =
    typeof last.prevMugsAwayStarter === "number" ? last.prevMugsAwayStarter : null;

  writeState(state);
  clearFeedback();
  renderAll();
}

function startNextLeg() {
  const previousWinner = state.lastWinner;
  let starter = (state.legStarter + 1) % state.players.length;
  let mugsAwayStarter = null;

  if (state.players.length === 2 && typeof previousWinner === "number") {
    const loser = previousWinner === 0 ? 1 : 0;
    starter = loser;
    mugsAwayStarter = starter;
  }

  state.legStarter = starter;
  state.currentPlayer = starter;
  state.mugsAwayStarter = mugsAwayStarter;
  state.scores = [state.startScore, state.startScore];
  state.over = false;
  state.lastWinner = null;
  state.history = [];
  writeState(state);
  resetTurnEntry();
  clearFeedback();
  renderAll();
}

function handleTotalKey(key) {
  if (key === "clear") {
    updateTotalInput(0);
    clearFeedback();
    return;
  }

  if (key === "back") {
    if (totalInput.length <= 1) {
      updateTotalInput(0);
    } else {
      updateTotalInput(Number.parseInt(totalInput.slice(0, -1), 10));
    }
    return;
  }

  const candidate = totalInput === "0" ? key : `${totalInput}${key}`;
  const value = Number.parseInt(candidate, 10);
  if (value > 180) {
    setFeedback("Max turn score is 180.");
    return;
  }

  updateTotalInput(value);
  clearFeedback();
}

function addDart() {
  if (currentDarts.length >= 3) {
    setFeedback("A turn can contain at most 3 darts.");
    return;
  }

  let value = 0;
  let label = "MISS";
  let isDouble = false;

  if (dartSegment === "outer") {
    value = 25;
    label = "25";
  } else if (dartSegment === "bull") {
    value = 50;
    label = "BULL";
    isDouble = true;
  } else {
    const number = Number.parseInt(dartSegment, 10);
    value = number * dartMultiplier;
    label = dartLabelForSelection(dartSegment, dartMultiplier);
    isDouble = dartMultiplier === 2;
  }

  currentDarts.push({ segment: dartSegment, multiplier: dartMultiplier, value, label, isDouble });
  updateDartTurnDisplay();
  updateUndoButtonState();
  clearFeedback();
}

function renderAll() {
  renderScoreboard();
  renderHistory();
  updateTurnRemainingDisplay();
  renderCheckoutGuide();
  renderActivePlayerText();
  renderMode();

  updateUndoButtonState();
  els.submitTurnBtn.disabled = state.over;
  els.nextLegBtn.hidden = !state.over;
  writeState(state);
}

els.modeSwitch.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || !button.dataset.mode) return;
  mode = button.dataset.mode;
  clearFeedback();
  renderMode();
  if (mode === "total") {
    els.turnValue.textContent = totalInput;
    els.turnMetaText.hidden = true;
  } else {
    updateDartTurnDisplay();
  }
  updateUndoButtonState();
});

els.totalKeypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  handleTotalKey(button.dataset.key || "");
});

els.scoreboard.addEventListener("click", (event) => {
  const card = event.target.closest(".player-card");
  if (!card) return;
  const index = Number.parseInt(card.dataset.playerIndex || "-1", 10);
  setCurrentPlayer(index);
});

els.multiplierButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) {
    if (button?.disabled) {
      setFeedback("Double and triple apply only to 1-20.");
    }
    return;
  }

  dartMultiplier = Number.parseInt(button.dataset.mult || "1", 10);
  updateDartPreview();
  clearFeedback();
});

els.segmentGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  dartSegment = button.dataset.segment || "20";
  updateDartPreview();
  addDart();
});

els.submitTurnBtn.addEventListener("click", submitTurn);
els.undoBtn.addEventListener("click", undoTurn);
els.nextLegBtn.addEventListener("click", startNextLeg);

window.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    if (!state.over) {
      submitTurn();
    } else {
      startNextLeg();
    }
  }
});

updateTotalInput(0);
updateDartPreview();
updateDartTurnDisplay();
renderAll();
