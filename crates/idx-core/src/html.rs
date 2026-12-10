//! Deterministic static HTML and CNAME generation.
//!
//! Output contains no timestamps, random values, or environment-specific data,
//! so repeated builds from the same manifest are byte-for-byte identical.

use alloc::format;
use alloc::string::String;
use alloc::vec::Vec;

use crate::manifest::Manifest;

/// Contents of a GitHub Pages style `CNAME` file.
pub fn cname_contents(domain: &str) -> String {
    let mut out = String::with_capacity(domain.len() + 1);
    out.push_str(domain);
    out.push('\n');
    out
}

/// Render the unified SeekDepth Network landing page.
///
/// Every generated site receives the same network overview: all properties and
/// their roles are listed, each property links to every site it owns, and the
/// current property and domain are marked as active.
pub fn render_network_page(manifest: &Manifest, current_domain: &str) -> String {
    let network = escape_html(&manifest.network);
    let page_title = escape_html(&format!("{current_domain} — {network} Network"));
    let description = escape_html(&format!(
        "{network} Network — explore {current_domain} and the rest of the network."
    ));
    let mut network_hosts: Vec<&str> = manifest.sites().map(|site| site.domain.as_str()).collect();
    network_hosts.sort_unstable();
    let network_hosts = network_hosts
        .iter()
        .map(|host| format!("\"{host}\""))
        .collect::<Vec<_>>()
        .join(", ");

    let mut out = String::new();
    out.push_str("<!doctype html>\n");
    out.push_str("<html lang=\"en\">\n<head>\n");
    out.push_str("<meta charset=\"utf-8\">\n");
    out.push_str("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n");
    out.push_str("<link rel=\"icon\" href=\"favicon.ico\" sizes=\"any\">\n");
    out.push_str("<script src=\"https://idx.getops.net/idx.js\" defer></script>\n");
    out.push_str(&format!("<title>{page_title}</title>\n"));
    out.push_str(&format!(
        "<meta name=\"description\" content=\"{description}\">\n"
    ));
    out.push_str("<style>\n");
    out.push_str(
        ":root{color-scheme:light dark;--muted:#6b7280;--line:#d1d5db;--accent:#2563eb;--surface:#fff}*{box-sizing:border-box}body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;line-height:1.6;background:#f9fafb;color:#111827}main{max-width:48rem;margin:0 auto;padding:4rem 1.5rem}.properties{list-style:none;margin:0;padding:0;display:grid;gap:1rem}.property{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:.75rem;padding:1.25rem 1.5rem}.property h3{margin:0;font-size:1.15rem}.property-link{color:inherit;text-decoration:none}.property-link::after{content:\"\";position:absolute;inset:0;border-radius:.75rem}.role{display:inline-block;margin:.35rem 0;padding:.15rem .55rem;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:.8rem}.links{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:.45rem;margin:.6rem 0 0}.links a{display:inline-block;padding:.25rem .65rem;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-size:.95rem}.links a.is-current{background:var(--accent);border-color:var(--accent);color:#fff}.links a:not(.is-current):hover{border-color:var(--accent)}.property.is-active{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.property.is-active h3{color:var(--accent)}.intro{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:rgba(17,24,39,.78);cursor:pointer}.intro[hidden]{display:none}.intro-card{width:100%;max-width:36rem;background:var(--surface);border:1px solid var(--line);border-radius:1rem;padding:2rem;box-shadow:0 24px 60px rgba(0,0,0,.25)}.intro h1{margin:0 0 .75rem;font-size:2rem}.intro p{margin:0;font-size:1.1rem}body.intro-open{overflow:hidden}a{color:var(--accent)}\n",
    );
    out.push_str("</style>\n</head>\n<body>\n");
    out.push_str("<div id=\"network-intro\" class=\"intro\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"network-intro-title\" hidden>\n");
    out.push_str("<div class=\"intro-card\">\n");
    out.push_str(&format!(
        "<h1 id=\"network-intro-title\">{network} Network</h1>\n"
    ));
    out.push_str(&format!(
        "<p>The {network} network brings together {count} properties across enterprise, education, and studio domains. Explore the network below.</p>\n",
        count = manifest.properties.len()
    ));
    out.push_str("</div>\n</div>\n");
    out.push_str("<script>\n");
    out.push_str("(() => {\n");
    out.push_str(&format!("  const NETWORK = new Set([{network_hosts}]);\n"));
    out.push_str("  const intro = document.getElementById(\"network-intro\");\n");
    out.push_str("  if (!intro) return;\n");
    out.push_str("  const key = \"idx-intro-seen-v1\";\n");
    out.push_str("  let seen = false;\n");
    out.push_str("  try { seen = localStorage.getItem(key) === \"1\"; } catch {}\n");
    out.push_str("  let referrer = \"\";\n");
    out.push_str("  try {\n");
    out.push_str("    referrer = new URL(document.referrer).hostname.toLowerCase().replace(/^www\\./, \"\");\n");
    out.push_str("  } catch {}\n");
    out.push_str("  if (seen || NETWORK.has(referrer)) {\n");
    out.push_str("    try { localStorage.setItem(key, \"1\"); } catch {}\n");
    out.push_str("    return;\n");
    out.push_str("  }\n");
    out.push_str("  intro.hidden = false;\n");
    out.push_str("  document.body.classList.add(\"intro-open\");\n");
    out.push_str("  intro.addEventListener(\"click\", () => {\n");
    out.push_str("    intro.hidden = true;\n");
    out.push_str("    document.body.classList.remove(\"intro-open\");\n");
    out.push_str("    try { localStorage.setItem(key, \"1\"); } catch {}\n");
    out.push_str("  }, { once: true });\n");
    out.push_str("})();\n");
    out.push_str("</script>\n");
    out.push_str("<main>\n");
    out.push_str("<ul class=\"properties\">\n");

    for property in &manifest.properties {
        let name = escape_html(&property.name);
        let mut roles: Vec<&str> = Vec::new();
        for site in &property.sites {
            let role = site.tld_role.label();
            if !roles.contains(&role) {
                roles.push(role);
            }
        }

        let first_site = property
            .sites
            .iter()
            .min_by(|left, right| left.domain.cmp(&right.domain))
            .expect("validated property has at least one site");
        let first_url = escape_html(&first_site.final_url);
        let is_active = property
            .sites
            .iter()
            .any(|site| site.domain == current_domain);
        let property_class = if is_active {
            "property is-active"
        } else {
            "property"
        };

        out.push_str(&format!("<li class=\"{property_class}\">\n"));
        out.push_str(&format!(
            "<h3><a class=\"property-link\" href=\"{first_url}\">{name}</a></h3>\n"
        ));
        out.push_str(&format!(
            "<p class=\"role\">{}</p>\n",
            escape_html(&roles.join(" · "))
        ));

        out.push_str("<p class=\"links\">\n");
        for site in &property.sites {
            let url = escape_html(&site.final_url);
            let label = escape_html(&site.domain);
            if site.domain == current_domain {
                out.push_str(&format!(
                    "<a class=\"site is-current\" href=\"{url}\" aria-current=\"page\">{label}</a>\n"
                ));
            } else {
                out.push_str(&format!("<a class=\"site\" href=\"{url}\">{label}</a>\n"));
            }
        }
        out.push_str("</p>\n");
        out.push_str("</li>\n");
    }

    out.push_str("</ul>\n</main>\n</body>\n</html>\n");
    out
}

fn escape_html(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for character in value.chars() {
        match character {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            character => out.push(character),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const SEED: &str = include_str!("../../../sites.json");

    #[test]
    fn cname_is_exact() {
        assert_eq!(cname_contents("seekdepth.net"), "seekdepth.net\n");
    }

    #[test]
    fn network_page_is_deterministic_and_lists_properties() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let first = render_network_page(&manifest, "getops.net");
        let second = render_network_page(&manifest, "getops.net");

        assert_eq!(first, second);
        assert!(first.starts_with("<!doctype html>"));
        assert!(first.contains("SeekDepth Network"));
        assert!(first.contains("getops.net"));
        assert!(first.contains("<link rel=\"icon\" href=\"favicon.ico\" sizes=\"any\">"));
        assert!(first.contains("<script src=\"https://idx.getops.net/idx.js\" defer></script>"));
        assert!(first.contains("<title>getops.net — SeekDepth Network</title>"));
        assert!(!first.contains("Coming Soon"));
        assert!(!first.contains("is coming soon"));

        assert_eq!(first.matches("class=\"property is-active\"").count(), 1);
        assert_eq!(first.matches("aria-current=\"page\"").count(), 1);
        assert_eq!(first.matches("class=\"site is-current\"").count(), 1);
        assert!(first.contains(
            "<a class=\"site is-current\" href=\"https://getops.net/\" aria-current=\"page\">getops.net</a>"
        ));
        assert!(first.contains(
            "<li class=\"property is-active\">\n<h3><a class=\"property-link\" href=\"https://getops.net/\">GetOps</a></h3>"
        ));

        for (property, url) in [
            ("GetOps", "https://getops.net/"),
            ("Livibe", "https://livibe.org/"),
            ("Livive", "https://www.livive.net/"),
            ("Lodolite", "https://lodolite.net/"),
            ("SeekDepth", "https://seek-depth.net/"),
        ] {
            let link = format!("<h3><a class=\"property-link\" href=\"{url}\">{property}</a></h3>");
            assert!(first.contains(&link), "missing property link {link}");
        }

        for property in ["SeekDepth", "Livive", "Lodolite", "Livibe", "GetOps"] {
            assert!(first.contains(property), "missing property {property}");
        }
        for role in ["Enterprise", "Education", "Studio"] {
            assert!(first.contains(role), "missing role {role}");
        }
        for url in [
            "https://getops.net/",
            "https://getops.org/",
            "https://livibe.org/",
            "https://www.livibe.studio/",
            "https://www.livive.net/",
            "https://livive.org/",
            "https://lodolite.net/",
            "https://lodolite.studio/",
            "https://seek-depth.net/",
            "https://seekdepth.net/",
            "https://seekdepth.org/",
        ] {
            assert!(first.contains(url), "missing site link {url}");
        }

        for removed in [
            "Network properties",
            "Managed by the SeekDepth network domain index",
            "contains no tracking",
        ] {
            assert!(!first.contains(removed), "unexpected text {removed}");
        }

        // The network page must not leak per-site diagnostics.
        assert!(!first.contains("TLS Error"));
        assert!(!first.contains("Paperclip is offline"));
        assert!(!first.contains("Fails TLS handshake"));
        assert!(!first.contains("2026-"));
    }

    #[test]
    fn network_page_marks_the_current_property_and_site() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "livibe.org");

        assert!(page.contains(
            "<li class=\"property is-active\">\n<h3><a class=\"property-link\" href=\"https://livibe.org/\">Livibe</a></h3>"
        ));
        assert!(page.contains(
            "<a class=\"site is-current\" href=\"https://livibe.org/\" aria-current=\"page\">livibe.org</a>"
        ));
        assert!(page
            .contains("<a class=\"site\" href=\"https://www.livibe.studio/\">livibe.studio</a>"));
        assert_eq!(page.matches("class=\"property is-active\"").count(), 1);
        assert_eq!(page.matches("aria-current=\"page\"").count(), 1);
    }

    #[test]
    fn network_page_includes_one_time_intro_overlay() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "getops.net");

        assert!(page.contains("<div id=\"network-intro\""));
        assert!(page.contains("<h1 id=\"network-intro-title\">SeekDepth Network</h1>"));
        assert!(page.contains("brings together 5 properties"));
        assert!(page.contains("idx-intro-seen-v1"));
        assert!(page.contains("localStorage.getItem(key)"));
        assert!(page.contains("NETWORK.has(referrer)"));
        assert!(page.contains("intro.hidden = false"));
    }

    #[test]
    fn network_page_escapes_the_current_domain() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "bad<&>.net");
        assert!(page.contains("bad&lt;&amp;&gt;.net"));
        assert!(!page.contains("bad<&>.net"));
        assert!(!page.contains("aria-current=\"page\""));
    }
}
