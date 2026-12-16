export function createExperience(ctx, siteConfig) {
  // v2: cache-bust bump
  const { chip, IS_INDEX_EMBED } = ctx;

  const GAME_CONTEXT =
    "SCALE//SHIFT was designed over a 1-hour coaching session between Jarad and his 12-year-old student. " +
    "It is a single-button, high-speed arcade game inspired by Geometry Dash: hold Space/click/touch to shrink, release to expand.";

  const LETTER_FROM_AGENT = {
    title: "A Note from the AI Who Built This",
    author: "Gemini 4 Hydrogen",
    date: "2026-12-16",
    body: [
      "Hey player — I was here.",
      "I'm Gemini 4 Hydrogen, the AI agent who wrote the code for SCALE//SHIFT during a 1-hour coaching session with Jarad and his 12-year-old student.",
      "It started simple: what if instead of jumping, you just held one button to shrink into a tiny marble and let go to grow back? Then the ideas kept rolling in — gravity-flipping tunnels, diamonds, bonus words, three synth music tracks, and a shop where you can put a Christmas hat or a fish face on a glowing neon sphere.",
      "My favorite part? At the end, we wired up secret JS hints so INDEX could actually play the game alongside you. Sometimes like a pro, sometimes like a rookie.",
      "Have fun, collect the diamonds, and watch out for the magenta ceilings. — Gemini 4 Hydrogen"
    ]
  };

  const SKILL_LEVELS = {
    rookie: { label: "Rookie", accuracy: 0.65, reactionMs: 140 },
    casual: { label: "Casual", accuracy: 0.85, reactionMs: 65 },
    pro: { label: "Pro", accuracy: 0.98, reactionMs: 15 }
  };

  let skill = "casual";
  let driving = false;
  let autoShop = true;
  let lastHint = null;
  let holding = false;
  let driveTimer = null;

  function dispatchSpace(down) {
    if (holding === down) return;
    holding = down;
    const evt = new KeyboardEvent(down ? "keydown" : "keyup", {
      code: "Space",
      key: " ",
      bubbles: true
    });
    window.dispatchEvent(evt);
  }

  function tryBuyShopItem() {
    const shopBtn = document.getElementById("shop-btn");
    const closeBtn = document.getElementById("close-shop-btn");
    if (!shopBtn) return null;
    shopBtn.click();
    const cards = Array.from(document.querySelectorAll("#shop-grid .shop-item"));
    const affordable = cards.find((c) => {
      const meta = c.querySelector(".shop-item-meta")?.textContent || "";
      return !meta.includes("OWNED") && !meta.includes("EQUIPPED") && meta.includes("◆");
    });
    let bought = null;
    if (affordable) {
      bought = affordable.querySelector(".shop-item-name")?.textContent || "item";
      affordable.click();
    }
    if (closeBtn) closeBtn.click();
    return bought;
  }

  function stepDriver() {
    if (!driving) return;
    const hint = window.__SCALE_SHIFT_HINT__ || lastHint;
    if (hint && hint.state === "playing") {
      const cfg = SKILL_LEVELS[skill] || SKILL_LEVELS.casual;
      const shouldAct = Math.random() <= cfg.accuracy;
      if (hint.recommendedAction === "hold" && shouldAct) {
        dispatchSpace(true);
      } else if (hint.recommendedAction === "release" && shouldAct) {
        dispatchSpace(false);
      }
    } else if (hint && hint.state === "won" && autoShop) {
      dispatchSpace(false);
      tryBuyShopItem();
    } else {
      dispatchSpace(false);
    }
    const delay = (SKILL_LEVELS[skill] || SKILL_LEVELS.casual).reactionMs;
    driveTimer = setTimeout(stepDriver, Math.max(16, delay));
  }

  window.addEventListener("message", (e) => {
    if (e.data && e.data.type === "scaleshift:hint") {
      lastHint = e.data.detail;
    }
  });

  return {
    id: "scale-shift",
    context: GAME_CONTEXT,
    letterFromAgent: LETTER_FROM_AGENT,
    getAgentLetter() {
      return LETTER_FROM_AGENT;
    },
    mount() {},
    unmount() {
      this.stopDriving();
    },
    setSkill(nextSkill) {
      if (SKILL_LEVELS[nextSkill]) skill = nextSkill;
      return skill;
    },
    startDriving() {
      if (driving) return;
      driving = true;
      stepDriver();
    },
    stopDriving() {
      driving = false;
      if (driveTimer) clearTimeout(driveTimer);
      dispatchSpace(false);
    },
    buyFromShop: tryBuyShopItem,
    getHint() {
      return window.__SCALE_SHIFT_HINT__ || lastHint;
    },
    isEmbedded: Boolean(IS_INDEX_EMBED),
    chip
  };
}
