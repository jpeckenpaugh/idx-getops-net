use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use idx_core::{Landing, Manifest, SiteStatus};

const DEFAULT_MANIFEST: &str = "sites.json";

/// The one live property that is already mature and must keep its own site.
const MATURE_DOMAIN: &str = "livive.net";

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("error: {error}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), String> {
    let mut args: Vec<String> = env::args().skip(1).collect();
    if args.is_empty() {
        print_usage();
        return Ok(());
    }

    let command = args.remove(0);
    match command.as_str() {
        "-h" | "--help" | "help" => {
            print_usage();
            Ok(())
        }
        "list" => list(args),
        "set" => set(args),
        "export" => export(args),
        "build" => build(args),
        "verify" => verify(args),
        other => Err(format!(
            "unknown command {other:?}\n\n{}",
            usage_text().trim_end()
        )),
    }
}

fn list(mut args: Vec<String>) -> Result<(), String> {
    let manifest_path = take_manifest(&mut args)?;
    let as_json = take_flag(&mut args, &["--json"]);
    expect_no_arguments(&args)?;

    let manifest = load_manifest(&manifest_path)?;
    if as_json {
        println!("{}", manifest.to_json_pretty());
        return Ok(());
    }

    println!(
        "{:<20} {:<11} {:<12} {:<10} TITLE",
        "DOMAIN", "ROLE", "STATUS", "PROPERTY"
    );
    for site in manifest.sites() {
        println!(
            "{:<20} {:<11} {:<12} {:<10} {}",
            site.domain,
            site.tld_role.as_str(),
            site.status.as_str(),
            site.property,
            site.title
        );
    }
    println!(
        "\n{} properties, {} sites",
        manifest.properties.len(),
        manifest.site_count()
    );
    Ok(())
}

fn set(mut args: Vec<String>) -> Result<(), String> {
    let manifest_path = take_manifest(&mut args)?;
    if args.len() != 3 {
        return Err("usage: idx set <domain> <field> <value>".to_string());
    }

    let domain = args[0].clone();
    let field = args[1].clone();
    let value = args[2].clone();

    let mut manifest = load_manifest(&manifest_path)?;
    apply_set(&mut manifest, &domain, &field, &value)?;
    manifest
        .validate()
        .map_err(|error| format!("manifest invalid after update: {error}"))?;
    save_manifest(&manifest_path, &manifest)?;

    println!(
        "updated {domain} {field}; sha256 {}",
        manifest.fingerprint_hex()
    );
    Ok(())
}

fn export(mut args: Vec<String>) -> Result<(), String> {
    let manifest_path = take_manifest(&mut args)?;
    if args.len() > 1 {
        return Err("usage: idx export [output.json]".to_string());
    }

    let manifest = load_manifest(&manifest_path)?;
    let mut text = manifest.to_json_pretty();
    text.push('\n');

    match args.first() {
        Some(output) if output != "-" => {
            fs::write(output, &text)
                .map_err(|error| format!("failed to write {output}: {error}"))?;
            println!(
                "wrote {output} ({} bytes); sha256 {}",
                text.len(),
                manifest.fingerprint_hex()
            );
        }
        _ => print!("{text}"),
    }
    Ok(())
}

fn build(mut args: Vec<String>) -> Result<(), String> {
    let manifest_path = take_manifest(&mut args)?;
    let output_dir =
        take_option(&mut args, &["--out", "-o"])?.unwrap_or_else(|| "dist".to_string());
    expect_no_arguments(&args)?;

    let manifest = load_manifest(&manifest_path)?;
    let landing = load_landing(&manifest_path, &manifest)?;
    let count = build_into_with_landing(&manifest, landing.as_ref(), Path::new(&output_dir))?;
    println!("built {count} site(s) into {output_dir}");
    Ok(())
}

fn verify(mut args: Vec<String>) -> Result<(), String> {
    let manifest_path = take_manifest(&mut args)?;
    let expected = take_option(&mut args, &["--sha256", "--expect"])?;
    expect_no_arguments(&args)?;

    let text = fs::read_to_string(&manifest_path).map_err(|error| {
        format!(
            "failed to read manifest {}: {error}",
            manifest_path.display()
        )
    })?;
    let manifest = Manifest::from_json(&text)
        .map_err(|error| format!("invalid manifest {}: {error}", manifest_path.display()))?;

    let actual = manifest.fingerprint_hex();
    if let Some(expected) = expected {
        let expected = expected.trim();
        let expected = expected.strip_prefix("sha256:").unwrap_or(expected);
        if idx_core::sha256::parse_hex(expected).is_none() {
            return Err("expected SHA-256 must contain exactly 64 hex characters".to_string());
        }
        if !expected.eq_ignore_ascii_case(&actual) {
            return Err(format!(
                "SHA-256 mismatch: expected {}, calculated {actual}",
                expected.to_ascii_lowercase()
            ));
        }
    }

    println!(
        "ok: {} properties, {} sites, sha256 {actual}",
        manifest.properties.len(),
        manifest.site_count()
    );
    Ok(())
}

fn apply_set(
    manifest: &mut Manifest,
    domain: &str,
    field: &str,
    value: &str,
) -> Result<(), String> {
    let field = field.trim().to_ascii_lowercase().replace('_', "-");
    let site = manifest
        .site_mut(domain)
        .ok_or_else(|| format!("domain {domain} not found in manifest"))?;

    match field.as_str() {
        "status" => {
            site.status = SiteStatus::parse(value).ok_or_else(|| {
                format!(
                    "unknown status {value:?} (use live, coming-soon, offline, tls-error, or parked)"
                )
            })?;
        }
        "title" => site.title = value.to_string(),
        "summary" => site.summary = value.to_string(),
        "final-url" | "url" => site.final_url = value.to_string(),
        other => {
            return Err(format!(
                "unsupported field {other:?} (use status, title, summary, or final-url)"
            ));
        }
    }

    Ok(())
}

#[cfg(test)]
fn build_into(manifest: &Manifest, output_dir: &Path) -> Result<usize, String> {
    build_into_with_landing(manifest, None, output_dir)
}

fn build_into_with_landing(
    manifest: &Manifest,
    landing: Option<&Landing>,
    output_dir: &Path,
) -> Result<usize, String> {
    let mut sites: Vec<_> = manifest
        .sites()
        .filter(|site| site.domain != MATURE_DOMAIN)
        .collect();
    sites.sort_by(|left, right| left.domain.cmp(&right.domain));

    fs::create_dir_all(output_dir).map_err(|error| {
        format!(
            "failed to create output directory {}: {error}",
            output_dir.display()
        )
    })?;

    for site in &sites {
        let site_dir = output_dir.join(&site.domain);
        fs::create_dir_all(&site_dir).map_err(|error| {
            format!(
                "failed to create site directory {}: {error}",
                site_dir.display()
            )
        })?;
        fs::write(
            site_dir.join("index.html"),
            idx_core::render_network_page_with_landing(manifest, landing, &site.domain),
        )
        .map_err(|error| format!("failed to write {}/index.html: {error}", site_dir.display()))?;
        let mark = manifest
            .property(&site.property)
            .map(|property| property.mark.as_str())
            .ok_or_else(|| {
                format!(
                    "site {} belongs to unknown property {}",
                    site.domain, site.property
                )
            })?;
        let favicon = idx_core::render_favicon(mark)
            .map_err(|error| format!("failed to render favicon for {}: {error}", site.domain))?;
        fs::write(site_dir.join("favicon.ico"), favicon).map_err(|error| {
            format!(
                "failed to write {}/favicon.ico: {error}",
                site_dir.display()
            )
        })?;
        fs::write(
            site_dir.join("CNAME"),
            idx_core::cname_contents(&site.domain),
        )
        .map_err(|error| format!("failed to write {}/CNAME: {error}", site_dir.display()))?;
    }

    Ok(sites.len())
}

fn load_landing(path: &Path, manifest: &Manifest) -> Result<Option<Landing>, String> {
    let landing_path = path.with_file_name("landing.json");
    if !landing_path.exists() {
        return Ok(None);
    }
    let text = fs::read_to_string(&landing_path).map_err(|error| {
        format!(
            "failed to read landing file {}: {error}",
            landing_path.display()
        )
    })?;
    let landing = Landing::from_json(&text)
        .map_err(|error| format!("invalid landing file {}: {error}", landing_path.display()))?;
    for property in landing.properties.keys() {
        if manifest.property(property).is_none() {
            return Err(format!(
                "landing property {property:?} does not exist in {}",
                path.display()
            ));
        }
    }
    Ok(Some(landing))
}

fn load_manifest(path: &Path) -> Result<Manifest, String> {
    let text = fs::read_to_string(path)
        .map_err(|error| format!("failed to read manifest {}: {error}", path.display()))?;
    Manifest::from_json(&text)
        .map_err(|error| format!("invalid manifest {}: {error}", path.display()))
}

fn save_manifest(path: &Path, manifest: &Manifest) -> Result<(), String> {
    let mut text = manifest.to_json_pretty();
    text.push('\n');
    fs::write(path, text)
        .map_err(|error| format!("failed to write manifest {}: {error}", path.display()))
}

fn take_manifest(args: &mut Vec<String>) -> Result<PathBuf, String> {
    Ok(PathBuf::from(
        take_option(args, &["--manifest", "-f"])?.unwrap_or_else(|| DEFAULT_MANIFEST.to_string()),
    ))
}

fn take_option(args: &mut Vec<String>, names: &[&str]) -> Result<Option<String>, String> {
    for name in names {
        if let Some(index) = args.iter().position(|argument| argument == name) {
            if index + 1 >= args.len() {
                return Err(format!("option {name} requires a value"));
            }
            let value = args.remove(index + 1);
            args.remove(index);
            return Ok(Some(value));
        }
    }

    for (index, argument) in args.iter().enumerate() {
        for name in names {
            let prefix = format!("{name}=");
            if let Some(value) = argument.strip_prefix(&prefix) {
                let value = value.to_string();
                args.remove(index);
                return Ok(Some(value));
            }
        }
    }

    Ok(None)
}

fn take_flag(args: &mut Vec<String>, names: &[&str]) -> bool {
    if let Some(index) = args
        .iter()
        .position(|argument| names.contains(&argument.as_str()))
    {
        args.remove(index);
        true
    } else {
        false
    }
}

fn expect_no_arguments(args: &[String]) -> Result<(), String> {
    if args.is_empty() {
        Ok(())
    } else {
        Err(format!("unexpected arguments: {}", args.join(" ")))
    }
}

fn usage_text() -> &'static str {
    "idx — SeekDepth domain index\n\
     \n\
     USAGE:\n\
       idx <command> [options]\n\
     \n\
     COMMANDS:\n\
       list      List properties, domains, roles, and statuses\n\
       set       Update a site field and rewrite the manifest\n\
       export    Emit canonical manifest JSON\n\
       build     Generate deterministic HTML, favicon, and CNAME files\n\
       verify    Validate the manifest and check its SHA-256\n\
     \n\
     OPTIONS:\n\
       -f, --manifest <path>   Manifest path (default: sites.json)\n\
     \n\
     COMMAND OPTIONS:\n\
       list    [--json]\n\
       set     <domain> <field> <value>   (status, title, summary, final-url)\n\
       export  [output.json|-]\n\
       build   [--out <dir>]              (all domains except livive.net)\n\
       verify  [--sha256 <hex>]\n"
}

fn print_usage() {
    print!("{}", usage_text());
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    const SEED: &str = include_str!("../../../sites.json");

    fn temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock before epoch")
            .as_nanos();
        env::temp_dir().join(format!("idx-cli-{label}-{}-{nanos}", std::process::id()))
    }

    #[test]
    fn builds_network_pages_for_all_but_mature_site() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let dir = temp_dir("build");

        let count = build_into(&manifest, &dir).unwrap();
        assert_eq!(count, 10);
        assert!(dir.join("getops.net/index.html").is_file());
        assert!(dir.join("getops.net/favicon.ico").is_file());
        assert_eq!(
            fs::read_to_string(dir.join("getops.net/CNAME")).unwrap(),
            "getops.net\n"
        );

        let favicon = fs::read(dir.join("getops.net/favicon.ico")).unwrap();
        assert_eq!(&favicon[0..4], &[0, 0, 1, 0]);

        for site in manifest.sites().filter(|site| site.domain != MATURE_DOMAIN) {
            assert!(
                dir.join(&site.domain).join("favicon.ico").is_file(),
                "missing favicon for {}",
                site.domain
            );
        }

        // The mature Livive site keeps its own established content.
        assert!(!dir.join("livive.net").exists());
        assert!(dir.join("livive.org/index.html").is_file());
        assert!(dir.join("seekdepth.net/index.html").is_file());
        assert!(dir.join("seekdepth.org/index.html").is_file());

        let first = fs::read_to_string(dir.join("getops.net/index.html")).unwrap();
        assert!(first.contains("SeekDepth Network"));
        assert!(first.contains("getops.net"));
        assert!(first.contains("<link rel=\"icon\" href=\"favicon.ico\" sizes=\"any\">"));
        assert!(first.contains("https://www.livive.net/"));
        assert!(first.contains("https://seekdepth.net/"));
        assert!(first.contains("https://seekdepth.org/"));

        build_into(&manifest, &dir).unwrap();
        let second = fs::read_to_string(dir.join("getops.net/index.html")).unwrap();
        let second_favicon = fs::read(dir.join("getops.net/favicon.ico")).unwrap();
        assert_eq!(first, second);
        assert_eq!(favicon, second_favicon);

        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn set_updates_fields_and_validates() {
        let mut manifest = Manifest::from_json(SEED).unwrap();
        apply_set(&mut manifest, "getops.org", "status", "live").unwrap();
        assert_eq!(
            manifest.site("getops.org").unwrap().status,
            SiteStatus::Live
        );

        apply_set(
            &mut manifest,
            "getops.org",
            "final_url",
            "https://getops.org/",
        )
        .unwrap();
        assert!(manifest.validate().is_ok());

        assert!(apply_set(&mut manifest, "missing.net", "status", "live").is_err());
        assert!(apply_set(&mut manifest, "getops.org", "status", "nonsense").is_err());
    }

    #[test]
    fn option_parser_handles_both_forms() {
        let mut args = vec![
            "--out".to_string(),
            "site".to_string(),
            "--all".to_string(),
            "-f=other.json".to_string(),
        ];
        assert_eq!(
            take_option(&mut args, &["--out"]).unwrap(),
            Some("site".to_string())
        );
        assert!(take_flag(&mut args, &["--all"]));
        assert_eq!(
            take_option(&mut args, &["-f"]).unwrap(),
            Some("other.json".to_string())
        );
        assert!(args.is_empty());
    }
}
