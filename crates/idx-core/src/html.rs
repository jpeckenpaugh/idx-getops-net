//! Deterministic static HTML and CNAME generation.
//!
//! Output contains no timestamps, random values, or environment-specific data,
//! so repeated builds from the same manifest are byte-for-byte identical.

use alloc::format;
use alloc::string::String;
use alloc::vec::Vec;

use crate::manifest::Manifest;
use crate::model::{Site, SiteStatus};

/// Contents of a GitHub Pages style `CNAME` file.
pub fn cname_contents(domain: &str) -> String {
    let mut out = String::with_capacity(domain.len() + 1);
    out.push_str(domain);
    out.push('\n');
    out
}

/// Render the unified SeekDepth Network "Coming Soon" landing page.
///
/// Every generated site receives the same network overview: the current domain
/// is announced as coming soon, all properties and their roles are listed, and
/// each property links to its live sites.
pub fn render_network_page(manifest: &Manifest, current_domain: &str) -> String {
    let network = escape_html(&manifest.network);
    let domain = escape_html(current_domain);
    let page_title = escape_html(&format!(
        "{current_domain} — Coming Soon | {network} Network"
    ));
    let description = escape_html(&format!(
        "{network} Network — {current_domain} is coming soon. Explore the network and its live sites."
    ));

    let mut out = String::new();
    out.push_str("<!doctype html>\n");
    out.push_str("<html lang=\"en\">\n<head>\n");
    out.push_str("<meta charset=\"utf-8\">\n");
    out.push_str("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n");
    out.push_str(&format!("<title>{page_title}</title>\n"));
    out.push_str(&format!(
        "<meta name=\"description\" content=\"{description}\">\n"
    ));
    out.push_str("<style>\n");
    out.push_str(
        ":root{color-scheme:light dark;--muted:#6b7280;--line:#d1d5db;--accent:#2563eb;--surface:#fff}*{box-sizing:border-box}body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;line-height:1.6;background:#f9fafb;color:#111827}main{max-width:48rem;margin:0 auto;padding:4rem 1.5rem}footer{margin-top:3rem;padding-top:1rem;border-top:1px solid var(--line);color:var(--muted);font-size:.875rem}.network{color:var(--muted);font-size:.875rem;letter-spacing:.08em;text-transform:uppercase;margin:0}h1{margin:.25rem 0;font-size:2.25rem}.domain{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--accent)}.lead{font-size:1.15rem}.properties{list-style:none;margin:2rem 0 0;padding:0;display:grid;gap:1rem}.property{background:var(--surface);border:1px solid var(--line);border-radius:.75rem;padding:1.25rem 1.5rem}.property h3{margin:0;font-size:1.15rem}.role{display:inline-block;margin:.35rem 0;padding:.15rem .55rem;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:.8rem}.links{margin:.35rem 0 0}.coming-soon{margin:.35rem 0 0;color:var(--muted);font-size:.95rem}a{color:var(--accent)}\n",
    );
    out.push_str("</style>\n</head>\n<body>\n<main>\n");
    out.push_str(&format!("<p class=\"network\">{network} Network</p>\n"));
    out.push_str("<h1>Coming Soon</h1>\n");
    out.push_str(&format!(
        "<p class=\"lead\"><span class=\"domain\">{domain}</span> is coming soon.</p>\n"
    ));
    out.push_str(&format!(
        "<p>The {network} network brings together {count} properties across enterprise, education, and studio domains. While this site is being prepared, explore the network and its live sites below.</p>\n",
        count = manifest.properties.len()
    ));
    out.push_str("<h2>Network properties</h2>\n");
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

        out.push_str("<li class=\"property\">\n");
        out.push_str(&format!("<h3>{name}</h3>\n"));
        out.push_str(&format!(
            "<p class=\"role\">{}</p>\n",
            escape_html(&roles.join(" · "))
        ));

        let live_sites: Vec<&Site> = property
            .sites
            .iter()
            .filter(|site| site.status == SiteStatus::Live)
            .collect();
        if live_sites.is_empty() {
            out.push_str("<p class=\"coming-soon\">Coming soon</p>\n");
        } else {
            out.push_str("<p class=\"links\">");
            for (index, site) in live_sites.iter().enumerate() {
                if index > 0 {
                    out.push_str(" · ");
                }
                let url = escape_html(&site.final_url);
                let label = escape_html(&site.domain);
                out.push_str(&format!("<a href=\"{url}\">{label}</a>"));
            }
            out.push_str("</p>\n");
        }
        out.push_str("</li>\n");
    }

    out.push_str("</ul>\n<footer>\n");
    out.push_str(&format!(
        "<p>Managed by the {network} network domain index. This page is intentionally deterministic and contains no tracking.</p>\n"
    ));
    out.push_str("</footer>\n</main>\n</body>\n</html>\n");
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
        assert!(first.contains("is coming soon"));
        assert!(first.contains("Coming Soon"));

        for property in ["SeekDepth", "Livive", "Lodolite", "Livibe", "GetOps"] {
            assert!(first.contains(property), "missing property {property}");
        }
        for role in ["Enterprise", "Education", "Studio"] {
            assert!(first.contains(role), "missing role {role}");
        }
        for url in [
            "https://www.livive.net/",
            "https://seekdepth.net/",
            "https://seekdepth.org/",
        ] {
            assert!(first.contains(url), "missing live link {url}");
        }

        // The network page must not leak per-site diagnostics.
        assert!(!first.contains("TLS Error"));
        assert!(!first.contains("Paperclip is offline"));
        assert!(!first.contains("Fails TLS handshake"));
        assert!(!first.contains("2026-"));
    }

    #[test]
    fn network_page_escapes_the_current_domain() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "bad<&>.net");
        assert!(page.contains("bad&lt;&amp;&gt;.net"));
        assert!(!page.contains("bad<&>.net"));
    }
}
