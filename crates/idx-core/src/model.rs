//! Schema types for the SeekDepth domain network.

use alloc::collections::BTreeMap;
use alloc::format;
use alloc::string::{String, ToString};
use alloc::vec::Vec;

use crate::error::{Error, Result};
use crate::json::JsonValue;

/// The meaning of a top-level domain inside the network.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum TldRole {
    /// `.net` — enterprise / business-focused site.
    Enterprise,
    /// `.org` — education / research / learning site.
    Education,
    /// `.studio` — interactive app / creative studio site.
    Studio,
}

impl TldRole {
    pub fn from_domain(domain: &str) -> Option<Self> {
        match domain.rsplit('.').next()? {
            "net" => Some(Self::Enterprise),
            "org" => Some(Self::Education),
            "studio" => Some(Self::Studio),
            _ => None,
        }
    }

    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_ascii_lowercase().as_str() {
            "enterprise" | "net" => Some(Self::Enterprise),
            "education" | "edu" | "org" => Some(Self::Education),
            "studio" => Some(Self::Studio),
            _ => None,
        }
    }

    pub fn tld(self) -> &'static str {
        match self {
            Self::Enterprise => "net",
            Self::Education => "org",
            Self::Studio => "studio",
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Enterprise => "enterprise",
            Self::Education => "education",
            Self::Studio => "studio",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Enterprise => "Enterprise",
            Self::Education => "Education",
            Self::Studio => "Studio",
        }
    }
}

impl core::fmt::Display for TldRole {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str(self.as_str())
    }
}

/// The current observed state of a site.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum SiteStatus {
    /// Serving its intended content.
    Live,
    /// An under-construction placeholder.
    ComingSoon,
    /// Temporarily unreachable / returning an error.
    Offline,
    /// Failing the TLS handshake.
    TlsError,
    /// Explicitly parked without an application.
    Parked,
}

impl SiteStatus {
    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_ascii_lowercase().as_str() {
            "live" | "active" => Some(Self::Live),
            "coming-soon" | "coming_soon" | "coming soon" => Some(Self::ComingSoon),
            "offline" | "down" => Some(Self::Offline),
            "tls-error" | "tls_error" | "tls error" => Some(Self::TlsError),
            "parked" => Some(Self::Parked),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Live => "live",
            Self::ComingSoon => "coming-soon",
            Self::Offline => "offline",
            Self::TlsError => "tls-error",
            Self::Parked => "parked",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Live => "Live",
            Self::ComingSoon => "Coming Soon",
            Self::Offline => "Offline",
            Self::TlsError => "TLS Error",
            Self::Parked => "Parked",
        }
    }

    /// Anything other than a live site is treated as a parked/placeholder site
    /// by the deterministic static generator.
    pub fn is_parked(self) -> bool {
        !matches!(self, Self::Live)
    }
}

impl core::fmt::Display for SiteStatus {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str(self.as_str())
    }
}

/// A single domain in the network.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Site {
    pub domain: String,
    pub property: String,
    pub tld_role: TldRole,
    pub status: SiteStatus,
    pub final_url: String,
    pub title: String,
    pub summary: String,
}

impl Site {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        domain: impl Into<String>,
        property: impl Into<String>,
        status: SiteStatus,
        final_url: impl Into<String>,
        title: impl Into<String>,
        summary: impl Into<String>,
    ) -> Self {
        let domain = domain.into();
        let tld_role = TldRole::from_domain(&domain).unwrap_or(TldRole::Enterprise);
        Self {
            domain,
            property: property.into(),
            tld_role,
            status,
            final_url: final_url.into(),
            title: title.into(),
            summary: summary.into(),
        }
    }

    pub fn validate(&self) -> Result<()> {
        validate_domain(&self.domain)?;

        if self.property.trim().is_empty() {
            return Err(Error::new(format!(
                "site {} has an empty property name",
                self.domain
            )));
        }

        let expected = TldRole::from_domain(&self.domain).ok_or_else(|| {
            Error::new(format!(
                "site {} does not end in a supported TLD (.net, .org, .studio)",
                self.domain
            ))
        })?;
        if self.tld_role != expected {
            return Err(Error::new(format!(
                "site {} has role {} but its TLD implies {}",
                self.domain, self.tld_role, expected
            )));
        }

        if !self.final_url.starts_with("https://") {
            return Err(Error::new(format!(
                "site {} final_url must start with https://",
                self.domain
            )));
        }

        let host_with_path = &self.final_url["https://".len()..];
        let host = host_with_path.split(['/', '?', '#']).next().unwrap_or("");
        let host = host.split(':').next().unwrap_or(host);
        if host != self.domain && host.strip_prefix("www.") != Some(self.domain.as_str()) {
            return Err(Error::new(format!(
                "site {} final_url host {:?} does not match the domain",
                self.domain, host
            )));
        }

        Ok(())
    }

    pub fn to_value(&self) -> JsonValue {
        let mut object = BTreeMap::new();
        object.insert("domain".to_string(), JsonValue::String(self.domain.clone()));
        object.insert(
            "property".to_string(),
            JsonValue::String(self.property.clone()),
        );
        object.insert(
            "tld_role".to_string(),
            JsonValue::String(self.tld_role.as_str().to_string()),
        );
        object.insert(
            "status".to_string(),
            JsonValue::String(self.status.as_str().to_string()),
        );
        object.insert(
            "final_url".to_string(),
            JsonValue::String(self.final_url.clone()),
        );
        object.insert("title".to_string(), JsonValue::String(self.title.clone()));
        object.insert(
            "summary".to_string(),
            JsonValue::String(self.summary.clone()),
        );
        JsonValue::Object(object)
    }
}

/// A brand/property that owns one or more sites.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Property {
    pub name: String,
    pub mark: String,
    pub sites: Vec<Site>,
}

impl Property {
    pub fn new(name: impl Into<String>, mark: impl Into<String>, sites: Vec<Site>) -> Self {
        Self {
            name: name.into(),
            mark: mark.into(),
            sites,
        }
    }

    pub fn to_value(&self) -> JsonValue {
        let mut object = BTreeMap::new();
        object.insert("mark".to_string(), JsonValue::String(self.mark.clone()));
        object.insert("name".to_string(), JsonValue::String(self.name.clone()));
        object.insert(
            "sites".to_string(),
            JsonValue::Array(self.sites.iter().map(Site::to_value).collect()),
        );
        JsonValue::Object(object)
    }
}

/// Validate a lowercase DNS name using only the TLDs the network supports.
pub fn validate_domain(domain: &str) -> Result<()> {
    if domain.is_empty() {
        return Err(Error::new("domain must not be empty"));
    }
    if domain.len() > 253 {
        return Err(Error::new(format!("domain {domain} exceeds 253 bytes")));
    }

    let mut label_count = 0usize;
    for label in domain.split('.') {
        label_count += 1;
        if label.is_empty() {
            return Err(Error::new(format!(
                "domain {domain} contains an empty label"
            )));
        }
        if label.len() > 63 {
            return Err(Error::new(format!(
                "domain {domain} contains a label longer than 63 bytes"
            )));
        }
        if label.starts_with('-') || label.ends_with('-') {
            return Err(Error::new(format!(
                "domain {domain} contains a label that starts or ends with '-'"
            )));
        }
        if !label
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
        {
            return Err(Error::new(format!(
                "domain {domain} must contain only lowercase ASCII letters, digits, '-' and '.'"
            )));
        }
    }

    if label_count < 2 {
        return Err(Error::new(format!(
            "domain {domain} must contain at least two labels"
        )));
    }

    if TldRole::from_domain(domain).is_none() {
        return Err(Error::new(format!(
            "domain {domain} must end in .net, .org, or .studio"
        )));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tld_roles_follow_suffixes() {
        assert_eq!(
            TldRole::from_domain("getops.net"),
            Some(TldRole::Enterprise)
        );
        assert_eq!(TldRole::from_domain("getops.org"), Some(TldRole::Education));
        assert_eq!(TldRole::from_domain("livibe.studio"), Some(TldRole::Studio));
        assert_eq!(TldRole::from_domain("example.com"), None);
    }

    #[test]
    fn statuses_parse_and_classify() {
        assert_eq!(
            SiteStatus::parse("Coming Soon"),
            Some(SiteStatus::ComingSoon)
        );
        assert_eq!(SiteStatus::parse("tls_error"), Some(SiteStatus::TlsError));
        assert!(SiteStatus::ComingSoon.is_parked());
        assert!(!SiteStatus::Live.is_parked());
    }

    #[test]
    fn domain_validation_is_strict() {
        assert!(validate_domain("seek-depth.net").is_ok());
        assert!(validate_domain("seekdepth.net.").is_err());
        assert!(validate_domain("UPPER.net").is_err());
        assert!(validate_domain("-bad.net").is_err());
        assert!(validate_domain("example.com").is_err());
        assert!(validate_domain("localhost").is_err());
    }

    #[test]
    fn site_validation_checks_role_and_url() {
        let site = Site::new(
            "getops.net",
            "GetOps",
            SiteStatus::TlsError,
            "https://getops.net/",
            "TLS Error",
            "Fails TLS handshake.",
        );
        assert!(site.validate().is_ok());

        let mut wrong_role = site.clone();
        wrong_role.tld_role = TldRole::Education;
        assert!(wrong_role.validate().is_err());

        let mut wrong_url = site;
        wrong_url.final_url = "https://example.net/".to_string();
        assert!(wrong_url.validate().is_err());
    }
}
