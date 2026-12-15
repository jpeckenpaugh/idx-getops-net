export function createExperience(ctx, siteConfig) {
  const { chip, IS_INDEX_EMBED, EMBED_AUTOSTART } = ctx;
  const SIZE = 4;
  const DIRECTIONS = [
    "ArrowLeft",
    "ArrowDown",
    "ArrowRight",
    "ArrowUp",
  ];
  const DIRECTION_LABELS = {
    ArrowLeft: "left",
    ArrowDown: "down",
    ArrowRight: "right",
    ArrowUp: "up",
  };
  const DIRECTION_REASONS = {
    ArrowLeft:
      "It keeps the high cupcakes on the left and leaves room to build a row.",
    ArrowDown:
      "It keeps the high cupcakes on the bottom row, where they are easier to defend.",
    ArrowRight:
      "It opens a merge on the right without moving the board up.",
    ArrowUp:
      "It is the only move that improves the position.",
  };

  let driving = false;
  let driveToken = 0;
  let coachDirection = null;
  const embedded = IS_INDEX_EMBED;

  const homeView = {
    type: "experience",
    key: "cupcake:home",
    experienceId: "cupcake",
    panel: "home",
  };
  const viewForPanel = (panel) => ({
    type: "experience",
    key: `cupcake:${panel}`,
    experienceId: "cupcake",
    panel,
  });

  const control = () =>
    window.cupcake && window.cupcake.control
      ? window.cupcake.control
      : null;

  const clearSuggest = () => {
    document
      .querySelectorAll("[data-move]")
      .forEach((button) => button.classList.remove("idx-suggest"));
  };

  const suggest = (direction) => {
    clearSuggest();
    if (!direction) {
      return;
    }
    document
      .querySelectorAll("[data-move]")
      .forEach((button) =>
        button.classList.toggle(
          "idx-suggest",
          button.dataset.move === direction,
        ),
      );
  };

  const evaluateLine = (line) => {
    let smooth = 0;
    let increasing = 0;
    let decreasing = 0;
    let merges = 0;
    for (let index = 1; index < line.length; index += 1) {
      const previous = line[index - 1];
      const current = line[index];
      if (previous && current) {
        smooth -= Math.abs(previous - current);
      }
      if (previous > current) {
        decreasing += current - previous;
      } else if (current > previous) {
        increasing += previous - current;
      }
      if (previous && previous === current) {
        merges += 1;
      }
    }
    return {
      smooth,
      monotonicity: Math.max(increasing, decreasing),
      merges,
    };
  };

  const evaluateBoard = (board) => {
    let empty = 0;
    let smooth = 0;
    let monotonicity = 0;
    let merges = 0;
    let maxTile = 0;
    let maxIndex = 0;
    board.forEach((tier, index) => {
      if (!tier) {
        empty += 1;
      }
      if (tier > maxTile) {
        maxTile = tier;
        maxIndex = index;
      }
    });

    const lines = [];
    for (let row = 0; row < SIZE; row += 1) {
      lines.push(board.slice(row * SIZE, row * SIZE + SIZE));
    }
    for (let column = 0; column < SIZE; column += 1) {
      lines.push(
        Array.from(
          { length: SIZE },
          (_, row) => board[row * SIZE + column],
        ),
      );
    }
    lines.forEach((line) => {
      const result = evaluateLine(line);
      smooth += result.smooth;
      monotonicity += result.monotonicity;
      merges += result.merges;
    });

    const corners = [0, 3, 12, 15];
    const corner = corners.includes(maxIndex) ? maxTile : 0;
    return (
      empty * 270 +
      monotonicity * 47 +
      smooth * 7 +
      merges * 10 +
      corner * 12
    );
  };

  const chooseMove = (board) => {
    const game = control();
    if (!game) {
      return null;
    }
    let best = null;
    let bestScore = -Infinity;
    DIRECTIONS.forEach((direction) => {
      const result = game.simulate(board, direction);
      if (!result || !result.changed) {
        return;
      }
      const score = evaluateBoard(result.board);
      if (score > bestScore) {
        bestScore = score;
        best = direction;
      }
    });
    return best;
  };

  const stopDrive = (message = "") => {
    driving = false;
    driveToken += 1;
    ctx.setDriving(false);
    clearSuggest();
    if (message) {
      ctx.showGameNote(message, "", null, 3000);
    } else {
      ctx.hideGameNote();
    }
  };

  const startDrive = () => {
    const game = control();
    if (!game) {
      ctx.showGameNote(
        "I can't reach the game yet. Try again in a moment.",
        "",
        null,
        4000,
      );
      return;
    }
    if (game.getState().finished) {
      game.restart();
    }
    driving = true;
    const token = (driveToken += 1);
    ctx.hideAssistant();
    ctx.setDriving(true);
    clearSuggest();
    const drivingNote = () => {
      ctx.showGameNote(
        "INDEX is playing — press any arrow to take over.",
        "Stop",
        () => stopDrive("Your turn."),
        120000,
      );
    };
    drivingNote();

    const step = async () => {
      if (!driving || token !== driveToken) {
        return;
      }
      const currentGame = control();
      if (!currentGame) {
        stopDrive();
        return;
      }
      const state = currentGame.getState();
      if (state.finished) {
        driving = false;
        ctx.setDriving(false);
        ctx.showGameNote(
          `Game over — I got ${state.score.toLocaleString()} kcal.`,
          "New game",
          () => {
            const nextGame = control();
            if (nextGame) {
              nextGame.restart();
              startDrive();
            }
          },
          20000,
        );
        return;
      }
      const direction = chooseMove(state.board);
      if (!direction) {
        stopDrive("No moves left.");
        return;
      }
      const result = await currentGame.move(direction);
      if (!driving || token !== driveToken) {
        return;
      }
      if (result && result.points >= 500) {
        ctx.showGameNote(
          `Nice — ${result.points.toLocaleString()} kcal. Still driving.`,
          "Stop",
          () => stopDrive("Your turn."),
          120000,
        );
      }
      window.setTimeout(step, 280);
    };

    step();
  };

  const isGameInput = (event) => {
    if (event.type === "keydown") {
      return Object.hasOwn(DIRECTION_LABELS, event.key);
    }
    if (event.type === "click") {
      const target =
        event.target && event.target.closest
          ? event.target.closest("[data-move], #restart")
          : null;
      return Boolean(target);
    }
    return false;
  };

  const userTookOver = (event) => {
    if (!isGameInput(event)) {
      return;
    }
    if (driving) {
      stopDrive("Your turn.");
      return;
    }
    if (coachDirection) {
      coachDirection = null;
      clearSuggest();
    }
  };

  const backButton = `<button type="button" class="back" data-action="back">← Back</button>`;

  const guestPanel = () => `
    <div class="prompt">2048 Cupcakes</div>
    <p class="experience-copy">I'm INDEX. I can take the wheel and play a round, or explain how the game works first.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="drive">Take the wheel</button>
      <button type="button" class="chip experience-action" data-experience-action="panel:rules">Explain the game</button>
      <button type="button" class="chip experience-action" data-experience-action="dismiss">Not now</button>
    </div>
  `;

  const homePanel = () => {
    if (embedded) {
      return guestPanel();
    }
    return `
      <div class="prompt">2048 Cupcakes</div>
      <p class="experience-copy">I can take the wheel, coach you through a move, explain the strategy, or tell you how this one was made.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="drive">Take the wheel</button>
        <button type="button" class="chip experience-action" data-experience-action="coach">Coach me</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:rules">Rules</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:strategy">Strategy</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:story">How this was made</button>
        <button type="button" class="chip experience-action" data-experience-action="network">Other games</button>
      </div>
    `;
  };

  const rulesPanel = () => `
    ${backButton}
    <div class="prompt">How to play</div>
    <p class="experience-copy">Use the arrow keys or the buttons. Matching cupcakes merge into the next tier and add the new cupcake's calories to your score.</p>
    <p class="experience-copy">Work toward <strong>White Chocolate Peppermint</strong> (2048). When no moves remain, the game is over.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="panel:strategy">Strategy</button>
      <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
    </div>
  `;

  const strategyPanel = () => `
    ${backButton}
    <div class="prompt">Strategy</div>
    <p class="experience-copy">Keep your highest cupcake in a corner. Build rows that only grow toward that corner. Avoid moving up unless you have no choice.</p>
    <p class="experience-copy">Empty cells matter more than tidy rows. A merge that keeps the board open is usually better than a merge that traps the big cupcake.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="coach">Coach me</button>
      <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
    </div>
  `;

  const storyPanel = () => `
    ${backButton}
    <div class="prompt">How this was made</div>
    <p class="experience-copy">This game was built during a roughly 50-minute lesson with two younger students using <strong>GPT Astra</strong>.</p>
    <p class="experience-copy">The first four commits span about 25 minutes. The repo is the evidence, not proof of a bigger claim.</p>
    <p class="experience-copy">
      <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/d6ea0fc" target="_blank" rel="noopener noreferrer">11:59 — Initial commit</a><br>
      <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/e3041b4" target="_blank" rel="noopener noreferrer">12:01 — Core game</a><br>
      <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/9949251" target="_blank" rel="noopener noreferrer">12:05 — Photorealistic style</a><br>
      <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/16dafad" target="_blank" rel="noopener noreferrer">12:24 — Holiday styles, game over</a>
    </p>
    <div class="chips">
      <a class="chip" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commits/main" target="_blank" rel="noopener noreferrer">View the commits</a>
      <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
    </div>
  `;

  const coachPanel = () => {
    if (!coachDirection) {
      return `
        ${backButton}
        <div class="prompt">Coach</div>
        <p class="experience-copy">There are no legal moves left. Start a new game and I'll help you build a corner.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
        </div>
      `;
    }
    const label = DIRECTION_LABELS[coachDirection];
    const reason = DIRECTION_REASONS[coachDirection];
    return `
      ${backButton}
      <div class="prompt">Coach</div>
      <p class="experience-copy">I'd go <strong>${label}</strong>. ${reason}</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="coach:play">Play that move</button>
        <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
      </div>
    `;
  };

  const panels = {
    home: homePanel,
    rules: rulesPanel,
    strategy: strategyPanel,
    story: storyPanel,
    coach: coachPanel,
  };

  const render = (panel) => {
    const build = panels[panel];
    if (!build) {
      return null;
    }
    if (panel !== "coach") {
      clearSuggest();
    }
    return {
      html: build(),
      accessory: "game",
      avatar: "game",
    };
  };

  const onAction = (action) => {
    if (action === "home") {
      clearSuggest();
      coachDirection = null;
      ctx.navigate(homeView, { reset: true });
      return;
    }
    if (action === "network") {
      if (!embedded) {
        ctx.openNetwork();
      }
      return;
    }
    if (action === "dismiss") {
      ctx.hideAssistant();
      return;
    }
    if (action === "drive") {
      startDrive();
      return;
    }
    if (action === "coach") {
      const game = control();
      if (!game) {
        return;
      }
      const state = game.getState();
      coachDirection = state.finished
        ? null
        : chooseMove(state.board);
      suggest(coachDirection);
      ctx.navigate(viewForPanel("coach"));
      return;
    }
    if (action === "coach:play") {
      const direction = coachDirection;
      clearSuggest();
      coachDirection = null;
      if (direction) {
        const game = control();
        if (game) {
          game.move(direction);
        }
      }
      ctx.navigate(homeView, { reset: true });
      ctx.hideAssistant();
      return;
    }
    if (action.startsWith("panel:")) {
      const panel = action.slice(6);
      if (panels[panel]) {
        if (panel !== "coach") {
          clearSuggest();
        }
        ctx.navigate(viewForPanel(panel));
      }
    }
  };

  const mount = () => {
    ctx.blink();
    window.addEventListener("keydown", userTookOver, true);
    document.addEventListener("click", userTookOver, true);
    if (embedded) {
      window.setTimeout(
        () => {
          if (ctx.isDismissed()) {
            return;
          }
          ctx.hideGameNote();
          ctx.navigate(homeView, { reset: true });
        },
        EMBED_AUTOSTART ? 450 : 1200,
      );
      return;
    }
    window.setTimeout(() => {
      if (ctx.isDismissed()) {
        return;
      }
      ctx.showGameNote(
        "I'm INDEX. I can play this. Want me to take the wheel?",
        "Take the wheel",
        startDrive,
        15000,
      );
    }, 2600);
  };

  return {
    id: "cupcake",
    defaultAvatar: "game",
    homeLabel: "Play with INDEX",
    openOnClick: true,
    open() {
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onAction,
    mount,
  };
}

