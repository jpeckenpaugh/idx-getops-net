# idx-getops-net

Domain index and deterministic static-site tooling for the **SeekDepth** network.
The initial manifest tracks the 11 domains from the first-browser index.

## Workspace

| Crate | Purpose |
| --- | --- |
| `idx-core` | `#![no_std]` + `alloc` schema types, deterministic JSON, SHA-256, and HTML/CNAME generation. No external dependencies. |
| `idx-cli` | `std` binary (`idx`) for inspecting, editing, exporting, building, and verifying the manifest. |

`idx-core` models:

- `Property` — a brand that owns one or more sites (e.g. `GetOps`)
- `Site` — one domain belonging to a property
- `TldRole` — `.net` = enterprise, `.org` = education, `.studio` = studio
- `SiteStatus` — `live`, `coming-soon`, `offline`, `tls-error`, or `parked`

The initial manifest lives in [`sites.json`](sites.json) and is organized under
the parent network **SeekDepth** across five properties: `GetOps`, `Livibe`,
`Livive`, `Lodolite`, and `SeekDepth`.

## Usage

```sh
# Show every domain, role, status, and property
cargo run -p idx-cli -- list

# Update a field in the manifest
cargo run -p idx-cli -- set getops.org status live
cargo run -p idx-cli -- set getops.org title "GetOps Education"

# Emit canonical manifest JSON
cargo run -p idx-cli -- export
cargo run -p idx-cli -- export exported.json

# Generate deterministic network pages and CNAME files
cargo run -p idx-cli -- build              # every domain except livive.net -> dist/
cargo run -p idx-cli -- build --out public

# Validate the manifest and print its canonical SHA-256
cargo run -p idx-cli -- verify
cargo run -p idx-cli -- verify --sha256 <64-hex-digest>
```

All commands accept `-f, --manifest <path>` (default: `sites.json`).

`build` writes one directory per site:

```text
dist/<domain>/index.html
dist/<domain>/CNAME
```

Each `index.html` is the unified SeekDepth Network "Coming Soon" page. It names
the current domain, lists all five properties with their roles and links to
every site, and intentionally omits per-site diagnostics. The mature
`livive.net` site is never overwritten by the generator, so `build` produces 10
domains.

Output is byte-for-byte deterministic: no timestamps, randomness, or
environment-specific data are included. The SHA-256 fingerprint is computed
over the compact canonical JSON representation, so formatting changes do not
alter it.

## Tests

```sh
cargo test --workspace
```
