//! Curated landing-page hierarchy layered over the canonical site manifest.
//!
//! `sites.json` remains the source of truth for domains, statuses, CNAMEs and
//! generated pages. `landing.json` supplies presentation-only groups, app links
//! and empty reserved sections. A missing entry falls back to the flat site list.

use alloc::collections::BTreeMap;
use alloc::format;
use alloc::string::{String, ToString};
use alloc::vec::Vec;

use crate::error::{Error, Result};
use crate::json::JsonValue;

const LANDING_VERSION: u32 = 1;
const MAX_DEPTH: usize = 8;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Landing {
    pub version: u32,
    pub properties: BTreeMap<String, LandingProperty>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LandingProperty {
    pub note: String,
    pub groups: Vec<LandingGroup>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LandingGroup {
    pub domain: String,
    pub label: String,
    pub kind: String,
    pub note: String,
    pub empty: bool,
    pub links: Vec<LandingLink>,
    pub media: Option<LandingMedia>,
    pub children: Vec<LandingGroup>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LandingLink {
    pub label: String,
    pub url: String,
    pub primary: bool,
    pub new_tab: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LandingMedia {
    pub video: String,
    pub poster: String,
}

impl Landing {
    pub fn from_json(input: &str) -> Result<Self> {
        let value = JsonValue::parse(input)?;
        let object = value
            .as_object()
            .ok_or_else(|| Error::new("landing root must be a JSON object"))?;
        let version = object
            .get("version")
            .and_then(JsonValue::as_i64)
            .ok_or_else(|| Error::new("landing version is required"))?;
        let version =
            u32::try_from(version).map_err(|_| Error::new("landing version must fit in u32"))?;
        if version != LANDING_VERSION {
            return Err(Error::new(format!(
                "unsupported landing version {version} (expected {LANDING_VERSION})"
            )));
        }
        let property_values = object
            .get("properties")
            .and_then(JsonValue::as_object)
            .ok_or_else(|| Error::new("landing properties must be an object"))?;
        let mut properties = BTreeMap::new();
        for (name, value) in property_values {
            let property_object = value.as_object().ok_or_else(|| {
                Error::new(format!("landing property {name:?} must be an object"))
            })?;
            let note = optional_string(property_object, "note");
            let group_values = property_object
                .get("groups")
                .and_then(JsonValue::as_array)
                .ok_or_else(|| Error::new(format!("landing property {name:?} must have groups")))?;
            let mut groups = Vec::with_capacity(group_values.len());
            for group in group_values {
                groups.push(parse_group(group, 0)?);
            }
            if groups.is_empty() {
                return Err(Error::new(format!(
                    "landing property {name:?} must contain at least one group"
                )));
            }
            properties.insert(name.clone(), LandingProperty { note, groups });
        }
        Ok(Self {
            version,
            properties,
        })
    }

    pub fn property(&self, name: &str) -> Option<&LandingProperty> {
        self.properties.get(name)
    }
}

fn parse_group(value: &JsonValue, depth: usize) -> Result<LandingGroup> {
    if depth > MAX_DEPTH {
        return Err(Error::new("landing group nesting is too deep"));
    }
    let object = value
        .as_object()
        .ok_or_else(|| Error::new("landing group must be an object"))?;
    let domain = optional_string(object, "domain");
    let label = optional_string(object, "label");
    if domain.is_empty() && label.is_empty() {
        return Err(Error::new("landing group needs a domain or label"));
    }
    let link_values = object
        .get("links")
        .and_then(JsonValue::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);
    let mut links = Vec::with_capacity(link_values.len());
    for link in link_values {
        links.push(parse_link(link)?);
    }
    let media = match object.get("media") {
        Some(value) => Some(parse_media(value)?),
        None => None,
    };
    let child_values = object
        .get("children")
        .and_then(JsonValue::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);
    let mut children = Vec::with_capacity(child_values.len());
    for child in child_values {
        children.push(parse_group(child, depth + 1)?);
    }
    Ok(LandingGroup {
        domain,
        label,
        kind: optional_string(object, "kind"),
        note: optional_string(object, "note"),
        empty: object
            .get("empty")
            .and_then(JsonValue::as_bool)
            .unwrap_or(false),
        links,
        media,
        children,
    })
}

fn parse_media(value: &JsonValue) -> Result<LandingMedia> {
    let object = value
        .as_object()
        .ok_or_else(|| Error::new("landing media must be an object"))?;
    let video = required_string(object, "video")?;
    let poster = optional_string(object, "poster");
    if !(video.starts_with("https://") || video.starts_with('/')) {
        return Err(Error::new(
            "landing media video must use https:// or a site-relative URL",
        ));
    }
    if !poster.is_empty() && !(poster.starts_with("https://") || poster.starts_with('/')) {
        return Err(Error::new(
            "landing media poster must use https:// or a site-relative URL",
        ));
    }
    Ok(LandingMedia { video, poster })
}

fn parse_link(value: &JsonValue) -> Result<LandingLink> {
    let object = value
        .as_object()
        .ok_or_else(|| Error::new("landing link must be an object"))?;
    let label = required_string(object, "label")?;
    let url = required_string(object, "url")?;
    if !(url.starts_with("https://") || url.starts_with('/')) {
        return Err(Error::new(format!(
            "landing link {label:?} must use https:// or a site-relative URL"
        )));
    }
    Ok(LandingLink {
        label,
        url,
        primary: object
            .get("primary")
            .and_then(JsonValue::as_bool)
            .unwrap_or(false),
        new_tab: object
            .get("new_tab")
            .and_then(JsonValue::as_bool)
            .unwrap_or(false),
    })
}

fn required_string(object: &BTreeMap<String, JsonValue>, key: &str) -> Result<String> {
    let value = object
        .get(key)
        .and_then(JsonValue::as_str)
        .ok_or_else(|| Error::new(format!("landing field {key:?} must be a string")))?;
    if value.trim().is_empty() {
        return Err(Error::new(format!(
            "landing field {key:?} must not be empty"
        )));
    }
    Ok(value.to_string())
}

fn optional_string(object: &BTreeMap<String, JsonValue>, key: &str) -> String {
    object
        .get(key)
        .and_then(JsonValue::as_str)
        .unwrap_or("")
        .to_string()
}
