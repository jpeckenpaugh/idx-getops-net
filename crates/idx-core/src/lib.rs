//! Core schema and deterministic helpers for the SeekDepth domain network.
//!
//! This crate is `no_std` (with `alloc`). It contains no I/O: callers provide
//! manifest bytes and receive validated values, deterministic JSON, static HTML,
//! CNAME contents, and SHA-256 fingerprints.

#![no_std]

extern crate alloc;

pub mod error;
pub mod favicon;
pub mod html;
pub mod json;
pub mod landing;
pub mod manifest;
pub mod model;
pub mod sha256;

pub use error::{Error, Result};
pub use favicon::render_favicon;
pub use html::{cname_contents, render_network_page, render_network_page_with_landing};
pub use json::JsonValue;
pub use landing::{Landing, LandingGroup, LandingLink, LandingMedia, LandingProperty};
pub use manifest::{Manifest, SCHEMA_VERSION};
pub use model::{Property, Site, SiteStatus, TldRole};
pub use sha256::{digest as sha256_digest, hex_digest as sha256_hex, to_hex};

/// Render a compact JSON representation of `manifest`.
pub fn canonical_json(manifest: &Manifest) -> alloc::string::String {
    manifest.to_json()
}

/// Compute the canonical SHA-256 fingerprint of a manifest as lowercase hex.
pub fn manifest_fingerprint(manifest: &Manifest) -> alloc::string::String {
    manifest.fingerprint_hex()
}
