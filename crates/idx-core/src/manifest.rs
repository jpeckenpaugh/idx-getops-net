//! Manifest parsing, validation, deterministic serialization and fingerprinting.

use alloc::collections::{BTreeMap, BTreeSet};
use alloc::format;
use alloc::string::{String, ToString};
use alloc::vec::Vec;

use crate::error::{Error, Result};
use crate::json::JsonValue;
use crate::model::{validate_domain, Property, Site, SiteStatus, TldRole};
use crate::sha256;

/// Current on-disk schema version.
pub const SCHEMA_VERSION: u32 = 2;

/// The network that owns every property in the initial index.
pub const NETWORK_NAME: &str = "SeekDepth";

/// The root document for the domain index.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Manifest {
    pub schema_version: u32,
    pub network: String,
    pub properties: Vec<Property>,
}

impl Manifest {
    pub fn new(network: impl Into<String>, properties: Vec<Property>) -> Self {
        Self {
            schema_version: SCHEMA_VERSION,
            network: network.into(),
            properties,
        }
    }

    pub fn from_json(input: &str) -> Result<Self> {
        let value = JsonValue::parse(input)?;
        let object = value
            .as_object()
            .ok_or_else(|| Error::new("manifest root must be a JSON object"))?;

        let schema_version = required_i64(object, "schema_version")?;
        let schema_version = u32::try_from(schema_version)
            .map_err(|_| Error::new("schema_version must fit in an unsigned 32-bit integer"))?;
        let network = required_string(object, "network")?;

        let property_values = object
            .get("properties")
            .and_then(JsonValue::as_array)
            .ok_or_else(|| Error::new("manifest field \"properties\" must be an array"))?;

        let mut properties = Vec::with_capacity(property_values.len());
        for property_value in property_values {
            let property_object = property_value
                .as_object()
                .ok_or_else(|| Error::new("each property must be a JSON object"))?;
            let name = required_string(property_object, "name")?;
            let mark = required_string(property_object, "mark")?;
            let site_values = property_object
                .get("sites")
                .and_then(JsonValue::as_array)
                .ok_or_else(|| Error::new(format!("property {name:?} must have a sites array")))?;

            let mut sites = Vec::with_capacity(site_values.len());
            for site_value in site_values {
                sites.push(parse_site(site_value)?);
            }
            properties.push(Property { name, mark, sites });
        }

        let manifest = Self {
            schema_version,
            network,
            properties,
        };
        manifest.validate()?;
        Ok(manifest)
    }

    pub fn to_value(&self) -> JsonValue {
        let mut object = BTreeMap::new();
        object.insert(
            "schema_version".to_string(),
            JsonValue::Integer(i64::from(self.schema_version)),
        );
        object.insert(
            "network".to_string(),
            JsonValue::String(self.network.clone()),
        );
        object.insert(
            "properties".to_string(),
            JsonValue::Array(
                self.properties
                    .iter()
                    .map(Property::to_value)
                    .collect::<Vec<_>>(),
            ),
        );
        JsonValue::Object(object)
    }

    /// Compact, deterministic JSON used for hashing.
    pub fn to_json(&self) -> String {
        self.to_value().to_compact()
    }

    /// Two-space indented deterministic JSON used for the on-disk manifest.
    pub fn to_json_pretty(&self) -> String {
        self.to_value().to_pretty()
    }

    /// Canonical SHA-256 fingerprint as lowercase hex.
    pub fn fingerprint_hex(&self) -> String {
        sha256::hex_digest(self.to_json().as_bytes())
    }

    /// Canonical SHA-256 fingerprint bytes.
    pub fn fingerprint(&self) -> [u8; 32] {
        sha256::digest(self.to_json().as_bytes())
    }

    pub fn validate(&self) -> Result<()> {
        if self.schema_version != SCHEMA_VERSION {
            return Err(Error::new(format!(
                "unsupported schema_version {} (expected {})",
                self.schema_version, SCHEMA_VERSION
            )));
        }
        if self.network.trim().is_empty() {
            return Err(Error::new("network must not be empty"));
        }
        if self.properties.is_empty() {
            return Err(Error::new("manifest must contain at least one property"));
        }

        let mut property_names = BTreeSet::new();
        let mut property_marks = BTreeSet::new();
        let mut domains = BTreeSet::new();

        for property in &self.properties {
            if property.name.trim().is_empty() {
                return Err(Error::new("property name must not be empty"));
            }
            if !property_names.insert(property.name.as_str()) {
                return Err(Error::new(format!(
                    "duplicate property name {:?}",
                    property.name
                )));
            }
            if property.mark.len() != 2
                || !property.mark.bytes().all(|byte| byte.is_ascii_uppercase())
            {
                return Err(Error::new(format!(
                    "property {:?} mark {:?} must be exactly two uppercase ASCII letters",
                    property.name, property.mark
                )));
            }
            if !property_marks.insert(property.mark.as_str()) {
                return Err(Error::new(format!(
                    "duplicate property mark {:?}",
                    property.mark
                )));
            }
            if property.sites.is_empty() {
                return Err(Error::new(format!(
                    "property {:?} must contain at least one site",
                    property.name
                )));
            }

            for site in &property.sites {
                site.validate()?;
                if site.property != property.name {
                    return Err(Error::new(format!(
                        "site {} says it belongs to {:?} but is nested under {:?}",
                        site.domain, site.property, property.name
                    )));
                }
                if !domains.insert(site.domain.as_str()) {
                    return Err(Error::new(format!(
                        "duplicate domain {} in manifest",
                        site.domain
                    )));
                }
            }
        }

        Ok(())
    }

    pub fn sites(&self) -> impl Iterator<Item = &Site> {
        self.properties
            .iter()
            .flat_map(|property| property.sites.iter())
    }

    pub fn site_count(&self) -> usize {
        self.sites().count()
    }

    pub fn site(&self, domain: &str) -> Option<&Site> {
        self.sites().find(|site| site.domain == domain)
    }

    pub fn property(&self, name: &str) -> Option<&Property> {
        self.properties
            .iter()
            .find(|property| property.name == name)
    }

    pub fn site_mut(&mut self, domain: &str) -> Option<&mut Site> {
        self.properties
            .iter_mut()
            .flat_map(|property| property.sites.iter_mut())
            .find(|site| site.domain == domain)
    }
}

fn parse_site(value: &JsonValue) -> Result<Site> {
    let object = value
        .as_object()
        .ok_or_else(|| Error::new("each site must be a JSON object"))?;

    let domain = required_string(object, "domain")?;
    validate_domain(&domain)?;
    let property = required_string(object, "property")?;

    let role_text = required_string(object, "tld_role")?;
    let tld_role = TldRole::parse(&role_text)
        .ok_or_else(|| Error::new(format!("site {domain} has unknown tld_role {role_text:?}")))?;

    let status_text = required_string(object, "status")?;
    let status = SiteStatus::parse(&status_text)
        .ok_or_else(|| Error::new(format!("site {domain} has unknown status {status_text:?}")))?;

    Ok(Site {
        domain,
        property,
        tld_role,
        status,
        final_url: required_string(object, "final_url")?,
        title: required_string(object, "title")?,
        summary: required_string(object, "summary")?,
    })
}

fn required_string(object: &BTreeMap<String, JsonValue>, key: &str) -> Result<String> {
    object
        .get(key)
        .and_then(JsonValue::as_str)
        .map(ToString::to_string)
        .ok_or_else(|| Error::new(format!("missing or non-string field {key:?}")))
}

fn required_i64(object: &BTreeMap<String, JsonValue>, key: &str) -> Result<i64> {
    object
        .get(key)
        .and_then(JsonValue::as_i64)
        .ok_or_else(|| Error::new(format!("missing or non-integer field {key:?}")))
}

#[cfg(test)]
mod tests {
    use super::*;
    use alloc::vec;

    const SEED: &str = include_str!("../../../sites.json");

    #[test]
    fn seed_manifest_has_all_eleven_domains() {
        let manifest = Manifest::from_json(SEED).unwrap();
        assert_eq!(manifest.schema_version, SCHEMA_VERSION);
        assert_eq!(manifest.network, NETWORK_NAME);
        assert_eq!(manifest.properties.len(), 5);
        assert_eq!(manifest.site_count(), 11);

        let mut domains: Vec<_> = manifest.sites().map(|site| site.domain.as_str()).collect();
        domains.sort_unstable();
        assert_eq!(
            domains,
            vec![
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
            ]
        );

        let marks: Vec<_> = manifest
            .properties
            .iter()
            .map(|property| property.mark.as_str())
            .collect();
        assert_eq!(marks, vec!["GO", "LB", "LV", "LL", "SD"]);

        assert_eq!(
            manifest.site("getops.net").unwrap().tld_role,
            TldRole::Enterprise
        );
        assert_eq!(
            manifest.site("getops.org").unwrap().tld_role,
            TldRole::Education
        );
        assert_eq!(
            manifest.site("livibe.studio").unwrap().tld_role,
            TldRole::Studio
        );
    }

    #[test]
    fn serialization_round_trips_and_is_deterministic() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let compact = manifest.to_json();
        let reparsed = Manifest::from_json(&compact).unwrap();
        assert_eq!(reparsed, manifest);
        assert_eq!(reparsed.to_json(), compact);
        assert_eq!(manifest.to_json_pretty(), reparsed.to_json_pretty());
        assert_eq!(manifest.fingerprint_hex().len(), 64);
    }

    #[test]
    fn seed_file_is_canonical() {
        let manifest = Manifest::from_json(SEED).unwrap();
        let mut canonical = manifest.to_json_pretty();
        canonical.push('\n');
        assert_eq!(canonical, SEED);
    }

    #[test]
    fn rejects_duplicates_and_bad_roles() {
        let mut duplicate = Manifest::from_json(SEED).unwrap();
        let repeated = duplicate.properties[0].sites[0].clone();
        duplicate.properties[0].sites.push(repeated);
        assert!(duplicate.validate().is_err());

        let mut wrong_role = Manifest::from_json(SEED).unwrap();
        wrong_role.properties[0].sites[0].tld_role = TldRole::Studio;
        assert!(wrong_role.validate().is_err());

        let mut bad_mark = Manifest::from_json(SEED).unwrap();
        bad_mark.properties[0].mark = "G".to_string();
        assert!(bad_mark.validate().is_err());

        let mut duplicate_mark = Manifest::from_json(SEED).unwrap();
        duplicate_mark.properties[1].mark = "GO".to_string();
        assert!(duplicate_mark.validate().is_err());
    }
}
