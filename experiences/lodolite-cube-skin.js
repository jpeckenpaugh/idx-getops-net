// Shared Lodolite cube avatar skin for lodolite.studio and its subdomains.
// Loaded after idx.js; replaces the default SVG body with a 3D blue cube
// drawn from the index-cube sprite sheet while leaving the shared INDEX
// button, eyes, accessories, events, and chat behavior intact.
(() => {
  const SCRIPT_URL = new URL(
    (document.currentScript && document.currentScript.src) ||
      "https://idx.getops.net/experiences/lodolite-cube-skin.js",
    window.location.href,
  );
  const SPRITE_URL = new URL("lodolite-cube.webp", SCRIPT_URL);
  SPRITE_URL.search = SCRIPT_URL.search;

  const SKIN_MARK = "__idxLodoliteCubeSkin";
  const SIZE = 96;
  const COLUMNS = 8;
  const POSES = 48;

  function attach(host) {
    if (!host || host[SKIN_MARK]) return Boolean(host);
    const root = host.shadowRoot;
    const button = root && root.querySelector(".mascot");
    const body = button && button.querySelector(".avatar-body-group");
    if (!root || !button || !body) return false;
    if (button.querySelector(":scope > canvas")) {
      host[SKIN_MARK] = true;
      return true;
    }
    host[SKIN_MARK] = true;
    setup(host, root, button);
    return true;
  }

  function watchLegacy() {
    if (attach(document.getElementById("idx-agent"))) return;
    const observer = new MutationObserver(() => {
      if (attach(document.getElementById("idx-agent"))) observer.disconnect();
    });
    setTimeout(() => observer.disconnect(), 8000);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  async function setup(host, root, button) {
    const sheet = new Image();
    sheet.src = SPRITE_URL.href;
    try {
      await sheet.decode();
    } catch (_) {
      host[SKIN_MARK] = false;
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      host[SKIN_MARK] = false;
      return;
    }

    function draw(pose) {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(
        sheet,
        (pose % COLUMNS) * SIZE,
        Math.floor(pose / COLUMNS) * SIZE,
        SIZE,
        SIZE,
        0,
        0,
        SIZE,
        SIZE,
      );
    }

    // Shared INDEX stores its navigation angle on the mascot, modulo 360.
    const angle = () =>
      parseFloat(button.style.getPropertyValue("--avatar-angle")) || 0;
    let heading = angle();
    let position = ((POSES - (heading * POSES) / 360) % POSES + POSES) % POSES;
    draw(position);

    const style = document.createElement("style");
    style.textContent = `
      .mascot { display: grid; grid-template: 100% / 100%; place-items: center; }
      .mascot .avatar-body-group { display: none; }
      .mascot .eye circle { fill: url(#idx-avatar-ink); }
      .mascot :is(.eyes, .accessory) {
        filter: drop-shadow(0 0.6px 0.7px rgba(10, 25, 55, 0.24));
      }
      .mascot > canvas, .mascot > svg {
        grid-area: 1 / 1;
        width: 100%;
        height: 100%;
        scale: var(--cube-scale, 1);
        pointer-events: none;
      }
      .mascot > canvas { filter: drop-shadow(0 2px 4px #289eff38); }
      @media (prefers-reduced-motion: no-preference) {
        .mascot:not(.is-entering) > :is(canvas, svg) {
          animation: studio-float 3.6s ease-in-out infinite;
        }
        @keyframes studio-float {
          0%, 100% { translate: 0 2px; }
          50% { translate: 0 -2px; }
        }
      }
    `;
    root.append(style);
    button.prepend(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ease = (t) => t * t * (3 - 2 * t);
    let animation;
    let destination = position;
    const wrap = (pose) => ((pose % POSES) + POSES) % POSES;

    function animateTo(end, spin = false) {
      cancelAnimationFrame(animation);
      const start = performance.now();
      const from = position;
      const duration = spin ? (1000 * 50) / 30 : 380;
      button.style.removeProperty("--cube-scale");

      function step(now) {
        const t = reduced.matches
          ? 1
          : Math.max(0, Math.min(1, (now - start) / duration));
        position = from + (end - from) * ease(t);
        draw(wrap(Math.round(position)));
        if (spin) {
          button.style.setProperty(
            "--cube-scale",
            0.5 + 0.5 * ease(Math.abs(2 * t - 1)),
          );
        }
        if (t < 1) {
          animation = requestAnimationFrame(step);
        } else {
          animation = null;
          position = destination = wrap(end);
        }
      }
      step(start);
    }

    // Follow actual navigation, including keyboard actions and the 270° ↔ 0° seam.
    const navigation = new MutationObserver(() => {
      const next = angle();
      if (next === heading) return;
      const delta = ((next - heading + 540) % 360) - 180;
      heading = next;
      destination -= (delta * POSES) / 360;
      // If navigation interrupts a full spin, resume from its nearest revolution.
      destination += Math.round((position - destination) / POSES) * POSES;
      animateTo(destination);
    });
    navigation.observe(button, { attributes: true, attributeFilter: ["style"] });

    button.addEventListener("click", () => {
      if (!animation && !reduced.matches) animateTo(position + POSES, true);
    });
  }

  if (window.idxReady) {
    window.idxReady.then(attach);
  } else {
    watchLegacy();
  }
})();
