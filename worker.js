/**
 * Cloudflare Worker for the SeekDepth / idx.getops.net generated sites.
 *
 * Each published hostname is routed to its folder on the GitHub Pages index:
 *   https://<domain>/            -> https://idx.getops.net/<domain>/
 *   https://<domain>/favicon.ico -> https://idx.getops.net/<domain>/favicon.ico
 *
 * Deploy this file as the Worker script. The ORIGIN and BUILD values can be
 * supplied as Worker variables; the defaults below keep local/testing simple.
 */

const PUBLISHED = new Set([
  "getops.net",
  "getops.org",
  "livibe.org",
  "livibe.studio",
  "livive.org",
  "lodolite.net",
  "lodolite.studio",
  "seek-depth.net",
  "seekdepth.net",
  "seekdepth.org",
]);

const DEFAULTS = {
  origin: "https://idx.getops.net",
  build: "dev",
};

const CANONICAL_STATUS = 301;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed\n", {
        status: 405,
        headers: { allow: "GET, HEAD" },
      });
    }

    const isTestSurface =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname.endsWith(".workers.dev");

    const requested = (
      isTestSurface
        ? url.searchParams.get("host") || url.hostname
        : url.hostname
    ).toLowerCase();

    const host = requested.replace(/^www\./, "");

    // Canonical host: 301 any www.<published-domain> to its apex, keeping
    // the path and query string. Unknown hosts fall through to the 404 below.
    if (requested.startsWith("www.") && PUBLISHED.has(host)) {
      let search = url.search;
      if (isTestSurface) {
        const params = new URLSearchParams(url.search);
        params.delete("host");
        const qs = params.toString();
        search = qs ? `?${qs}` : "";
      }

      const target = `https://${host}${url.pathname}${search}`;

      console.info({
        message: "idx-canonical-redirect",
        requestHost: url.hostname,
        from: requested,
        to: target,
      });

      return new Response(null, {
        status: CANONICAL_STATUS,
        headers: {
          location: target,
          "cache-control": "public, max-age=3600",
          "x-idx-host": host,
          "x-idx-canonical": "apex",
        },
      });
    }

    const isFavicon = url.pathname === "/favicon.ico";

    console.info({
      message: "idx-router",
      requestHost: url.hostname,
      routedHost: host,
      path: url.pathname,
    });

    if (!PUBLISHED.has(host)) {
      return new Response("Not Found\n", { status: 404 });
    }

    if (url.pathname !== "/" && url.pathname !== "/index.html" && !isFavicon) {
      return new Response("Not Found\n", { status: 404 });
    }

    // Origin is the dedicated index host. Each published domain is its own
    // sub-folder on that host: https://idx.getops.net/<host>/
    const originPath = isFavicon ? `/${host}/favicon.ico` : `/${host}/`;
    const origin = new URL(
      `${originPath}?v=${encodeURIComponent(env.BUILD || DEFAULTS.build)}`,
      env.ORIGIN || DEFAULTS.origin,
    );

    const upstream = await fetch(origin, {
      method: request.method,
      headers: { "user-agent": "idx-router/0.2" },
      cf: {
        cacheEverything: true,
        cacheTtl: isFavicon ? 86400 : 60,
      },
      redirect: "manual",
    });

    if (upstream.status !== 200) {
      console.error({
        message: "idx-upstream-error",
        host,
        origin: origin.toString(),
        status: upstream.status,
      });
      return new Response("Upstream unavailable\n", { status: 502 });
    }

    const headers = new Headers(upstream.headers);
    headers.set(
      "content-type",
      isFavicon ? "image/x-icon" : "text/html; charset=utf-8",
    );
    headers.set(
      "cache-control",
      isFavicon ? "public, max-age=86400" : "public, max-age=300",
    );
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
    if (!isFavicon) {
      headers.set("x-robots-tag", "noindex");
    }
    headers.set("x-idx-host", host);
    headers.set("x-idx-build", env.BUILD || DEFAULTS.build);

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: 200,
      headers,
    });
  },
};
