//! Deterministic static HTML and CNAME generation.
//!
//! Output contains no timestamps, random values, or environment-specific data,
//! so repeated builds from the same manifest are byte-for-byte identical.

use alloc::format;
use alloc::string::String;

use crate::model::Site;

/// Contents of a GitHub Pages style `CNAME` file.
pub fn cname_contents(domain: &str) -> String {
    let mut out = String::with_capacity(domain.len() + 1);
    out.push_str(domain);
    out.push('\n');
    out
}

/// Render the deterministic placeholder/landing page for a site.
pub fn render_site_page(site: &Site, network: &str) -> String {
    let page_title = escape_html(&format!(
        "{} — {} | {}",
        site.domain, site.property, network
    ));
    let description = escape_html(&site.summary);
    let property = escape_html(&site.property);
    let domain = escape_html(&site.domain);
    let network = escape_html(network);
    let status_label = escape_html(site.status.label());
    let status_class = site.status.as_str();
    let final_url = escape_html(&site.final_url);
    let title = escape_html(&site.title);
    let summary = escape_html(&site.summary);
    let role = escape_html(site.tld_role.label());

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
        ":root{color-scheme:light dark;--muted:#6b7280;--line:#d1d5db;--accent:#2563eb}\n",
    );
    out.push_str("*{box-sizing:border-box}body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;line-height:1.6;background:#f9fafb;color:#111827}main{max-width:42rem;margin:0 auto;padding:4rem 1.5rem}footer{margin-top:3rem;padding-top:1rem;border-top:1px solid var(--line);color:var(--muted);font-size:.875rem}.network{color:var(--muted);font-size:.875rem;letter-spacing:.08em;text-transform:uppercase}h1{margin:.25rem 0;font-size:2rem}.domain{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--accent)}.role,.status{display:inline-block;margin:.25rem .5rem .25rem 0;padding:.15rem .55rem;border:1px solid var(--line);border-radius:999px;font-size:.8rem}.status-live{color:#047857;border-color:#6ee7b7}.status-coming-soon{color:#92400e;border-color:#fcd34d}.status-offline,.status-tls-error{color:#b91c1c;border-color:#fca5a5}.summary{font-size:1.05rem}.title{color:var(--muted)}a{color:var(--accent)}\n");
    out.push_str("</style>\n</head>\n<body>\n<main>\n");
    out.push_str(&format!("<p class=\"network\">{network} network</p>\n"));
    out.push_str(&format!("<h1>{property}</h1>\n"));
    out.push_str(&format!("<p class=\"domain\">{domain}</p>\n"));
    out.push_str(&format!("<p><span class=\"role\">{role}</span><span class=\"status status-{status_class}\">{status_label}</span></p>\n"));
    out.push_str(&format!("<p class=\"title\">{title}</p>\n"));
    out.push_str(&format!("<p class=\"summary\">{summary}</p>\n"));
    out.push_str(&format!("<p><a href=\"{final_url}\">{final_url}</a></p>\n"));
    out.push_str("<footer>\n");
    out.push_str(&format!(
        "<p>Managed by the {network} domain index. This page is intentionally deterministic and contains no tracking.</p>\n"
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
    use crate::model::{SiteStatus, TldRole};

    fn site() -> Site {
        Site {
            domain: "getops.net".into(),
            property: "GetOps".into(),
            tld_role: TldRole::Enterprise,
            status: SiteStatus::TlsError,
            final_url: "https://getops.net/".into(),
            title: "TLS Error <test>".into(),
            summary: "Fails & stays offline.".into(),
        }
    }

    #[test]
    fn cname_is_exact() {
        assert_eq!(cname_contents("seekdepth.net"), "seekdepth.net\n");
    }

    #[test]
    fn page_is_deterministic_and_escaped() {
        let first = render_site_page(&site(), "SeekDepth");
        let second = render_site_page(&site(), "SeekDepth");
        assert_eq!(first, second);
        assert!(first.starts_with("<!doctype html>"));
        assert!(first.contains("getops.net"));
        assert!(first.contains("GetOps"));
        assert!(first.contains("TLS Error &lt;test&gt;"));
        assert!(first.contains("Fails &amp; stays offline."));
        assert!(first.contains("status-tls-error"));
        assert!(!first.contains("2026-"));
    }
}
