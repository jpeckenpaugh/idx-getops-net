//! Deterministic static HTML and CNAME generation.
//!
//! Output contains no timestamps, random values, or environment-specific data,
//! so repeated builds from the same manifest are byte-for-byte identical.

use alloc::format;
use alloc::string::{String, ToString};
use alloc::vec;
use alloc::vec::Vec;

use crate::landing::{Landing, LandingGroup, LandingLink};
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
    render_network_page_with_landing(manifest, None, current_domain)
}

/// Render the unified SeekDepth Network landing page with an optional curated
/// landing hierarchy. Uncurated properties keep the flat domain list.
pub fn render_network_page_with_landing(
    manifest: &Manifest,
    landing: Option<&Landing>,
    current_domain: &str,
) -> String {
    let network = escape_html(&manifest.network);
    let page_title = escape_html(&format!("{current_domain} — {network} Network"));
    let description = escape_html(&format!(
        "{network} Network — explore {current_domain} and the rest of the network."
    ));

    let mut out = String::new();
    out.push_str("<!doctype html>\n");
    out.push_str("<html lang=\"en\">\n<head>\n");
    out.push_str("<meta charset=\"utf-8\">\n");
    out.push_str("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n");
    out.push_str("<link rel=\"icon\" href=\"favicon.ico\" sizes=\"any\">\n");
    out.push_str("<script src=\"https://idx.getops.net/idx.js?v=54\" defer></script>\n");
    out.push_str(&format!("<title>{page_title}</title>\n"));
    out.push_str(&format!(
        "<meta name=\"description\" content=\"{description}\">\n"
    ));
    out.push_str("<style>\n");
    out.push_str(
        r#":root{color-scheme:light dark;--muted:#6b7280;--line:#d1d5db;--accent:#2563eb;--surface:#fff}*{box-sizing:border-box}body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.6;background:#f9fafb;color:#111827}main{max-width:48rem;margin:0 auto;padding:4rem 1.5rem}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.properties{list-style:none;margin:0;padding:0;display:grid;gap:1rem}.property{background:var(--surface);border:1px solid var(--line);border-radius:.75rem;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease;overflow:hidden}.property:not(.is-active):hover{border-color:#9ca3af;box-shadow:0 3px 12px rgba(15,23,42,.06)}.property.is-active{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.property-details{display:block}.property-summary{display:flex;align-items:center;gap:.8rem;padding:1.05rem 1.25rem;cursor:pointer;list-style:none}.property-summary::-webkit-details-marker{display:none}.property-summary:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}.property-mark{display:inline-grid;place-items:center;width:2rem;height:2rem;flex:0 0 auto;border-radius:.55rem;background:#eef2ff;color:var(--accent);font-size:.7rem;font-weight:700;letter-spacing:.04em}.property-title-wrap{display:flex;flex-direction:column;min-width:0;flex:1}.property-name{font-size:1.15rem;font-weight:650;line-height:1.3}.property.is-active .property-name{color:var(--accent)}.property-meta{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin-top:.18rem;color:var(--muted);font-size:.8rem}.role{display:inline-block;padding:.12rem .5rem;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:.76rem}.property-count{white-space:nowrap;color:var(--muted);font-size:.78rem}.chevron{width:.55rem;height:.55rem;flex:0 0 auto;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s ease;margin-left:.2rem;margin-right:.2rem}.property-details[open] .chevron{transform:rotate(-135deg)}.property-panel{padding:0 1.25rem 1.25rem}.property-note{margin:.1rem 0 .8rem;color:#4b5563;font-size:.92rem}.domain-groups{display:grid;gap:.65rem}.domain-group{border:1px solid #e5e7eb;border-radius:.65rem;padding:.8rem .9rem;background:#fff}.domain-group.is-current{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.domain-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:.45rem}.domain-label{font-weight:650}.domain-host{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:.76rem;color:var(--muted)}.domain-kind,.status{display:inline-block;padding:.08rem .42rem;border-radius:999px;font-size:.68rem;font-weight:600;line-height:1.4}.domain-kind{background:#eef2ff;color:#3730a3}.status-live{background:#dcfce7;color:#166534}.status-coming-soon{background:#fef3c7;color:#92400e}.status-offline,.status-tls-error{background:#fee2e2;color:#991b1b}.status-parked{background:#f3f4f6;color:#4b5563}.domain-note{margin:.35rem 0 0;color:#6b7280;font-size:.86rem;line-height:1.45}.domain-media{margin:.7rem 0 0;max-width:24rem;aspect-ratio:16/9;overflow:hidden;border-radius:.5rem;background:#0f172a}.domain-media video{display:block;width:100%;height:100%;object-fit:cover}.action-links{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.55rem}.action-link{display:inline-block;padding:.25rem .62rem;border:1px solid var(--line);border-radius:999px;color:var(--accent);font-size:.82rem;font-weight:600;text-decoration:none}.action-link:hover,.action-link:focus-visible{border-color:var(--accent);outline:none}.action-link.primary{background:var(--accent);border-color:var(--accent);color:#fff}.domain-children{display:grid;gap:.55rem;margin:.7rem 0 0 .8rem;padding-left:.8rem;border-left:2px solid #e5e7eb}.domain-empty{margin:.3rem 0 0;color:var(--muted);font-size:.86rem}a{color:var(--accent)}"#,
    );
    out.push_str("</style>\n</head>\n<body>\n<main>\n");
    out.push_str(&format!("<h1 class=\"sr-only\">{network} Network</h1>\n"));
    out.push_str("<ul class=\"properties\">\n");

    for property in &manifest.properties {
        out.push_str(&render_property(
            manifest,
            landing,
            property,
            current_domain,
        ));
    }

    out.push_str("</ul>\n</main>\n");
    out.push_str(&render_avatar_placeholder(current_domain));
    out.push_str("<script>\n");
    out.push_str(
        "document.querySelectorAll('details.property-details').forEach(function (item) {\n",
    );
    out.push_str("  item.addEventListener('toggle', function () {\n");
    out.push_str("    if (!item.open) return;\n");
    out.push_str(
        "    document.querySelectorAll('details.property-details').forEach(function (other) {\n",
    );
    out.push_str("      if (other !== item) other.open = false;\n");
    out.push_str("    });\n");
    out.push_str("  });\n");
    out.push_str("});\n");
    out.push_str(
        "document.querySelectorAll('.domain-media video[data-src]').forEach(function (video) {\n",
    );
    out.push_str("  var card = video.closest('.domain-group');\n");
    out.push_str("  function start() {\n");
    out.push_str("    if (!video.getAttribute('src')) video.src = video.dataset.src;\n");
    out.push_str("    var playing = video.play();\n");
    out.push_str("    if (playing && playing.catch) playing.catch(function () {});\n");
    out.push_str("  }\n");
    out.push_str("  function stop() {\n");
    out.push_str("    video.pause();\n");
    out.push_str("    try { video.currentTime = 0; } catch (error) {}\n");
    out.push_str("  }\n");
    out.push_str("  card.addEventListener('pointerover', start);\n");
    out.push_str("  card.addEventListener('pointerout', stop);\n");
    out.push_str("  card.addEventListener('focusin', start);\n");
    out.push_str("  card.addEventListener('focusout', stop);\n");
    out.push_str("});\n");
    out.push_str("</script>\n");
    out.push_str("</body>\n</html>\n");
    out
}

fn render_property(
    manifest: &Manifest,
    landing: Option<&Landing>,
    property: &crate::model::Property,
    current_domain: &str,
) -> String {
    let name = escape_html(&property.name);
    let mark = escape_html(&property.mark);
    let mut roles: Vec<&str> = Vec::new();
    for site in &property.sites {
        let role = site.tld_role.label();
        if !roles.contains(&role) {
            roles.push(role);
        }
    }
    let is_active = property
        .sites
        .iter()
        .any(|site| site.domain == current_domain);
    let property_class = if is_active {
        "property is-active"
    } else {
        "property"
    };
    let avatar_shape = avatar_shape_for_property(&property.name);
    let curated = landing.and_then(|value| value.property(&property.name));

    let mut out = String::new();
    out.push_str(&format!(
        "<li class=\"{property_class}\" data-avatar-shape=\"{avatar_shape}\">\n"
    ));
    out.push_str("<details class=\"property-details\"");
    if is_active {
        out.push_str(" open");
    }
    out.push_str(">\n");
    out.push_str("<summary class=\"property-summary\">\n");
    out.push_str(&format!("<span class=\"property-mark\">{mark}</span>\n"));
    out.push_str("<span class=\"property-title-wrap\">\n");
    out.push_str(&format!("<span class=\"property-name\">{name}</span>\n"));
    out.push_str("<span class=\"property-meta\">\n");
    out.push_str(&format!(
        "<span class=\"role\">{}</span>\n",
        escape_html(&roles.join(" · "))
    ));
    out.push_str(&format!(
        "<span class=\"property-count\">{} domain{}</span>\n",
        property.sites.len(),
        if property.sites.len() == 1 { "" } else { "s" }
    ));
    out.push_str("</span>\n</span>\n");
    out.push_str("<span class=\"chevron\" aria-hidden=\"true\"></span>\n");
    out.push_str("</summary>\n");
    out.push_str("<div class=\"property-panel\">\n");

    if let Some(curated) = curated {
        if !curated.note.is_empty() {
            out.push_str(&format!(
                "<p class=\"property-note\">{}</p>\n",
                escape_html(&curated.note)
            ));
        }
        out.push_str("<div class=\"domain-groups\">\n");
        for group in &curated.groups {
            out.push_str(&render_group(manifest, group, current_domain));
        }
        out.push_str("</div>\n");
    } else {
        out.push_str("<div class=\"domain-groups\">\n");
        for site in &property.sites {
            out.push_str(&render_flat_site(manifest, site, current_domain));
        }
        out.push_str("</div>\n");
    }

    out.push_str("</div>\n</details>\n</li>\n");
    out
}

fn avatar_shape_for_property(name: &str) -> &'static str {
    match name {
        "GetOps" => "triangle",
        "Livibe" | "Livive" => "diamond",
        "Lodolite" => "polygon12",
        "SeekDepth" => "circle",
        _ => "diamond",
    }
}

fn render_flat_site(
    manifest: &Manifest,
    site: &crate::model::Site,
    current_domain: &str,
) -> String {
    let group = LandingGroup {
        domain: site.domain.clone(),
        label: String::new(),
        kind: String::new(),
        note: String::new(),
        empty: false,
        links: Vec::new(),
        media: None,
        children: Vec::new(),
    };
    render_group(manifest, &group, current_domain)
}

fn render_group(manifest: &Manifest, group: &LandingGroup, current_domain: &str) -> String {
    let site = if group.domain.is_empty() {
        None
    } else {
        manifest.site(&group.domain)
    };
    let label = if !group.label.is_empty() {
        group.label.as_str()
    } else if let Some(site) = site {
        if site.domain.is_empty() {
            "Domain"
        } else {
            site.domain.as_str()
        }
    } else if !group.domain.is_empty() {
        group.domain.as_str()
    } else {
        "Group"
    };
    let note = group.note.as_str();
    let is_current = !group.domain.is_empty() && group.domain == current_domain;
    let mut out = String::new();
    out.push_str("<div class=\"domain-group");
    if is_current {
        out.push_str(" is-current");
    }
    out.push_str("\">\n");
    out.push_str("<div class=\"domain-head\">\n");
    out.push_str(&format!(
        "<span class=\"domain-label\">{}</span>\n",
        escape_html(label)
    ));
    if !group.domain.is_empty() {
        out.push_str(&format!(
            "<span class=\"domain-host\">{}</span>\n",
            escape_html(&group.domain)
        ));
    }
    if !group.empty && !group.kind.is_empty() {
        out.push_str(&format!(
            "<span class=\"domain-kind\">{}</span>\n",
            escape_html(&group.kind)
        ));
    }
    out.push_str("</div>\n");
    if group.empty {
        let empty_note = if note.is_empty() {
            "No public app yet."
        } else {
            note
        };
        out.push_str(&format!(
            "<p class=\"domain-empty\">{}</p>\n",
            escape_html(empty_note)
        ));
    } else {
        if !note.is_empty() {
            out.push_str(&format!(
                "<p class=\"domain-note\">{}</p>\n",
                escape_html(note)
            ));
        }
        if let Some(media) = &group.media {
            out.push_str("<div class=\"domain-media\">\n");
            out.push_str(&format!(
                "<video muted loop playsinline preload=\"none\" poster=\"{}\" data-src=\"{}\" aria-hidden=\"true\"></video>\n",
                escape_html(&media.poster),
                escape_html(&media.video)
            ));
            out.push_str("</div>\n");
        }
        let links = if !group.links.is_empty() {
            group.links.clone()
        } else if group.children.is_empty() {
            if let Some(site) = site {
                vec![LandingLink {
                    label: "Open".to_string(),
                    url: site.final_url.clone(),
                    primary: true,
                    new_tab: false,
                }]
            } else {
                Vec::new()
            }
        } else {
            Vec::new()
        };
        if !links.is_empty() {
            out.push_str("<div class=\"action-links\">\n");
            for link in &links {
                let link_current = is_current
                    && !group.domain.is_empty()
                    && link.url.starts_with(&format!("https://{}/", group.domain));
                out.push_str(&format!(
                    "<a class=\"action-link{}\" href=\"{}\"{}{}>{}</a>\n",
                    if link.primary { " primary" } else { "" },
                    escape_html(&link.url),
                    if link_current {
                        " aria-current=\"page\""
                    } else {
                        ""
                    },
                    if link.new_tab {
                        " target=\"_blank\" rel=\"noopener noreferrer\""
                    } else {
                        ""
                    },
                    escape_html(&link.label)
                ));
            }
            out.push_str("</div>\n");
        }
    }
    if !group.children.is_empty() {
        out.push_str("<div class=\"domain-children\">\n");
        for child in &group.children {
            out.push_str(&render_group(manifest, child, current_domain));
        }
        out.push_str("</div>\n");
    }
    out.push_str("</div>\n");
    out
}

/// Plain, non-interactive avatar silhouette rendered before JavaScript runs.
///
/// `idx.js` removes this staged element after it mounts the interactive avatar.
fn render_avatar_placeholder(current_domain: &str) -> String {
    let domain = current_domain.to_ascii_lowercase();
    let shape = if domain.contains("lodolite") {
        "<polygon points=\"32.08,3.30 42.62,9.38 48.70,19.92 48.70,32.08 42.62,42.62 32.08,48.70 19.92,48.70 9.38,42.62 3.30,32.08 3.30,19.92 9.38,9.38 19.92,3.30\" fill=\"#c6cfdb\" stroke=\"#a4b1c3\" stroke-width=\"2\" stroke-linejoin=\"round\"></polygon>"
    } else if domain.contains("seekdepth") || domain.contains("seek-depth") {
        "<circle cx=\"26\" cy=\"26\" r=\"23.5\" fill=\"#c6cfdb\" stroke=\"#a4b1c3\" stroke-width=\"2\"></circle>"
    } else if domain.contains("livive") || domain.contains("livibe") {
        "<polygon points=\"26,2.5 49.5,26 26,49.5 2.5,26\" fill=\"#c6cfdb\" stroke=\"#a4b1c3\" stroke-width=\"2\" stroke-linejoin=\"round\"></polygon>"
    } else if domain.contains("getops") {
        "<polygon points=\"26,3 48.5,45.5 3.5,45.5\" fill=\"#c6cfdb\" stroke=\"#a4b1c3\" stroke-width=\"2\" stroke-linejoin=\"round\"></polygon>"
    } else {
        "<polygon points=\"26,2.5 49.5,26 26,49.5 2.5,26\" fill=\"#c6cfdb\" stroke=\"#a4b1c3\" stroke-width=\"2\" stroke-linejoin=\"round\"></polygon>"
    };
    format!(
        "<div id=\"idx-avatar-stage\" aria-hidden=\"true\" style=\"position:fixed;right:max(1rem,env(safe-area-inset-right));bottom:max(1rem,env(safe-area-inset-bottom));z-index:999998;width:104px;height:104px;line-height:0;pointer-events:none\"><svg viewBox=\"0 0 52 52\" aria-hidden=\"true\" focusable=\"false\" style=\"display:block;width:100%;height:100%;filter:drop-shadow(0 6px 10px rgba(15,23,42,.2))\">{shape}</svg></div>\n"
    )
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
    const LANDING: &str = include_str!("../../../landing.json");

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
        assert!(
            first.contains("<script src=\"https://idx.getops.net/idx.js?v=54\" defer></script>")
        );
        assert!(first.contains("<title>getops.net — SeekDepth Network</title>"));
        assert!(!first.contains("Coming Soon"));
        assert!(!first.contains("is coming soon"));

        assert_eq!(first.matches("class=\"property is-active\"").count(), 1);
        assert_eq!(first.matches("aria-current=\"page\"").count(), 1);
        assert!(first.contains(
            "<li class=\"property is-active\" data-avatar-shape=\"triangle\">\n<details class=\"property-details\" open>"
        ));
        assert!(first.contains("<span class=\"property-name\">GetOps</span>"));
        assert!(first.contains(
            "<a class=\"action-link primary\" href=\"https://getops.net/\" aria-current=\"page\">Open</a>"
        ));

        for property in ["GetOps", "Livibe", "Livive", "Lodolite", "SeekDepth"] {
            let label = format!("<span class=\"property-name\">{property}</span>");
            assert!(first.contains(&label), "missing property {label}");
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
            "seekdepth.net",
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
            "<li class=\"property is-active\" data-avatar-shape=\"diamond\">\n<details class=\"property-details\" open>"
        ));
        assert!(page.contains("<span class=\"property-name\">Livibe</span>"));
        assert!(page.contains(
            "<a class=\"action-link primary\" href=\"https://livibe.org/\" aria-current=\"page\">Open</a>"
        ));
        assert!(page.contains("href=\"https://www.livibe.studio/\""));
        assert!(page.contains("<span class=\"domain-host\">livibe.studio</span>"));
        assert_eq!(page.matches("class=\"property is-active\"").count(), 1);
        assert_eq!(page.matches("aria-current=\"page\"").count(), 1);
    }

    #[test]
    fn network_page_has_accessible_heading_without_overlay() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "getops.net");

        assert!(page.contains("<h1 class=\"sr-only\">SeekDepth Network</h1>"));
        assert!(!page.contains("network-intro"));
        assert!(!page.contains("idx-intro-seen-v1"));
        assert!(!page.contains("intro-open"));
    }

    #[test]
    fn network_page_stages_the_property_avatar_shape() {
        let manifest = Manifest::from_json(SEED).unwrap();

        let triangle = render_network_page(&manifest, "getops.net");
        assert!(triangle.contains("id=\"idx-avatar-stage\""));
        assert!(triangle.contains("points=\"26,3 48.5,45.5 3.5,45.5\""));

        let diamond = render_network_page(&manifest, "livive.org");
        assert!(diamond.contains("points=\"26,2.5 49.5,26 26,49.5 2.5,26\""));

        let dodecagon = render_network_page(&manifest, "lodolite.net");
        assert!(dodecagon.contains("32.08,3.30 42.62,9.38"));

        let circle = render_network_page(&manifest, "seekdepth.net");
        assert!(circle.contains("<circle cx=\"26\" cy=\"26\" r=\"23.5\""));
    }

    #[test]
    fn network_page_escapes_the_current_domain() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let page = render_network_page(&manifest, "bad<&>.net");
        assert!(page.contains("bad&lt;&amp;&gt;.net"));
        assert!(!page.contains("bad<&>.net"));
        assert!(!page.contains("aria-current=\"page\""));
    }
    #[test]
    fn network_page_uses_curated_landing_groups() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let landing = Landing::from_json(LANDING).unwrap();
        let page = render_network_page_with_landing(&manifest, Some(&landing), "seek-depth.net");

        assert!(page.contains("<span class=\"property-name\">SeekDepth</span>"));
        assert!(page.contains("SeekDepth — the game"));
        assert!(page.contains("sm3 — State Machine 3"));
        assert!(page.contains("sm3.seekdepth.net"));
        assert!(page.contains("cde.seekdepth.org"));
        assert!(page.contains("Compiled Domain Expertise"));
        assert!(page.contains("href=\"https://github.com/jpeckenpaugh/seekdepth-game\""));
        assert!(page.contains("https://www.livive.net/previews/seekdepth-game.webm"));
        assert!(page.contains("target=\"_blank\" rel=\"noopener noreferrer\">Play</a>"));
        assert!(page.contains("aria-current=\"page\""));

        let flat = render_network_page_with_landing(&manifest, Some(&landing), "getops.net");
        assert!(flat.contains("<span class=\"property-name\">GetOps</span>"));
        assert!(!flat.contains("Fails TLS handshake"));
        assert!(!flat.contains("Squarespace under-construction"));
    }
}
