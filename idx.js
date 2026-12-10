(() => {
  if (window.__IDX_AGENT__ || document.getElementById("idx-agent")) {
    return;
  }

  const NETWORK_HOSTS = new Set([
    "getops.net",
    "getops.org",
    "livibe.org",
    "livibe.studio",
    "livive.net",
    "livive.org",
    "lodolite.net",
    "lodolite.studio",
    "seek-depth.net",
    "seekdepth.net",
    "seekdepth.org",
  ]);
  const SESSION_KEY = "idx-agent-greeted-v1";

  const start = () => {
    if (document.getElementById("idx-agent")) {
      return;
    }
    window.__IDX_AGENT__ = true;

    const host = document.createElement("div");
    host.id = "idx-agent";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          position: fixed;
          right: max(1rem, env(safe-area-inset-right));
          bottom: max(1rem, env(safe-area-inset-bottom));
          z-index: 999999;
          display: block;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }
        .wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: .5rem;
        }
        .bubble {
          max-width: min(18rem, calc(100vw - 2rem));
          padding: .7rem .9rem;
          border: 1px solid #d1d5db;
          border-radius: .9rem;
          background: #fff;
          color: #111827;
          box-shadow: 0 12px 30px rgba(15, 23, 42, .18);
          font-size: .95rem;
          line-height: 1.4;
          cursor: pointer;
        }
        .bubble[hidden] {
          display: none;
        }
        .mascot {
          width: 52px;
          height: 52px;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          filter: drop-shadow(0 6px 10px rgba(15, 23, 42, .2));
        }
        .mascot:focus-visible {
          outline: 2px solid #2563eb;
          outline-offset: 3px;
          border-radius: 50%;
        }
        svg {
          display: block;
          width: 100%;
          height: 100%;
        }
      </style>
      <div class="wrap">
        <div class="bubble" role="status" aria-live="polite" hidden>
          Hello! Welcome to the SeekDepth Network. I'm INDEX.
        </div>
        <button class="mascot" type="button" aria-label="INDEX, network assistant">
          <svg viewBox="0 0 52 52" aria-hidden="true" focusable="false">
            <polygon points="26,2.5 49.5,26 26,49.5 2.5,26" fill="#c6cfdb"
              stroke="#a4b1c3" stroke-width="2" stroke-linejoin="round"></polygon>
            <circle cx="20" cy="26" r="2.6" fill="#0a0b0e"></circle>
            <circle cx="32" cy="26" r="2.6" fill="#0a0b0e"></circle>
          </svg>
        </button>
      </div>
    `;

    document.body.appendChild(host);

    const bubble = shadow.querySelector(".bubble");
    const mascot = shadow.querySelector(".mascot");

    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (error) {}

    let referrerHost = "";
    try {
      referrerHost = new URL(document.referrer)
        .hostname.toLowerCase()
        .replace(/^www\./, "");
    } catch (error) {}

    const intro = document.getElementById("network-intro");
    const introOpen = intro && !intro.hidden;
    const fromNetwork = NETWORK_HOSTS.has(referrerHost);

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch (error) {}

    if (seen || fromNetwork || introOpen) {
      return;
    }

    const hide = () => {
      bubble.hidden = true;
    };

    bubble.hidden = false;
    window.setTimeout(hide, 9000);
    bubble.addEventListener("click", hide, { once: true });
    mascot.addEventListener("click", hide, { once: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
