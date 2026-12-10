#!/usr/bin/env python3
"""Build the static INDEX assistant catalog from GRAIL and Livive exports.

Usage:
  python3 scripts/build_assistant_catalog.py

Defaults assume the sibling checkouts:
  ../grail-livive-net/web/data/search.json
  ../grail-livive-net/web/data/manifest.json
  ../www-livive-net/projects.json

Output: idx-assistant.json at the repository root.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

LIVIVE_TO_GRAIL = {
    "Games": "games",
    "AI/ML Experiments": "ai-ml",
    "Computer Vision": "vision-kinematics",
    "Language Tools": "language-learning",
    "Dev Tools": "dev-tools",
    "Education & Teaching": "education",
    "Web Apps & Prototypes": "web-apps",
}

TAG_ALIASES = {
    "reinforcement-learning": "rl",
    "no-std": "no_std",
    "text-to-speech": "tts",
    "speech-synthesis": "tts",
    "sign-language": "asl",
    "webassembly": "wasm",
    "web-game": "browser-game",
}

TOPICS = [
    {
        "id": "games",
        "label": "Games",
        "description": "Playable games, puzzles, game engines, and game-design sandboxes.",
        "subtopics": [
            ("rl", "Reinforcement Learning"),
            ("puzzle", "Puzzles"),
            ("maze", "Mazes"),
            ("3d", "3D"),
            ("browser-game", "Browser Games"),
            ("godot", "Godot"),
            ("chess", "Chess"),
            ("retro", "Retro"),
        ],
    },
    {
        "id": "ai-ml",
        "label": "AI & ML",
        "description": "Models, training and inference pipelines, RAG, agents, RL, and MLOps.",
        "subtopics": [
            ("rl", "Reinforcement Learning"),
            ("rag", "RAG"),
            ("tts", "Text-to-Speech"),
            ("model", "Models"),
            ("onnx", "ONNX"),
            ("llm", "LLMs"),
            ("webllm", "WebLLM"),
            ("multi-agent", "Multi-Agent"),
        ],
    },
    {
        "id": "vision-kinematics",
        "label": "Computer Vision",
        "description": "Computer vision, OCR, sign language, pose, rigs, and robotics.",
        "subtopics": [
            ("computer-vision", "Computer Vision"),
            ("ocr", "OCR"),
            ("pose-estimation", "Pose Estimation"),
            ("asl", "ASL / Sign Language"),
            ("kinematics", "Kinematics"),
            ("image-classification", "Image Classification"),
            ("mnist", "MNIST"),
            ("cnn", "CNNs"),
        ],
    },
    {
        "id": "language-learning",
        "label": "Language Tools",
        "description": "Language tutors, conversation readers, translation, and vocabulary.",
        "subtopics": [
            ("korean", "Korean"),
            ("hindi", "Hindi"),
            ("hebrew", "Hebrew"),
            ("spanish", "Spanish"),
            ("kannada", "Kannada"),
            ("vocabulary", "Vocabulary"),
            ("tts", "Text-to-Speech"),
            ("translation", "Translation"),
            ("conversation", "Conversation"),
        ],
    },
    {
        "id": "dev-tools",
        "label": "Dev Tools",
        "description": "Developer utilities, parsers, data tooling, registries, and crawlers.",
        "subtopics": [
            ("cli", "CLI"),
            ("sqlite", "SQLite"),
            ("nlp", "NLP"),
            ("dataset", "Datasets"),
            ("indexing", "Indexing"),
            ("provenance", "Provenance"),
            ("visualization", "Visualization"),
            ("wasm", "WebAssembly"),
        ],
    },
    {
        "id": "education",
        "label": "Education",
        "description": "Lessons, interactive teaching labs, and technical explainers.",
        "subtopics": [
            ("interactive", "Interactive"),
            ("tutorial", "Tutorials"),
            ("article", "Articles"),
            ("model", "Models"),
            ("neural-networks", "Neural Networks"),
            ("webgpu", "WebGPU"),
            ("docker", "Docker"),
            ("benchmarks", "Benchmarks"),
        ],
    },
    {
        "id": "web-apps",
        "label": "Web Apps",
        "description": "Focused business, productivity, and prototype web applications.",
        "subtopics": [
            ("sqlite", "SQLite"),
            ("fastapi", "FastAPI"),
            ("server", "Server"),
            ("data-governance", "Data Governance"),
            ("legal-tech", "Legal Tech"),
            ("react", "React"),
            ("spa", "Single-Page Apps"),
            ("prototype", "Prototypes"),
        ],
    },
    {
        "id": "infrastructure",
        "label": "Systems",
        "description": "Low-level runtimes, deterministic state machines, WASM, emulators, and hardware simulations.",
        "subtopics": [
            ("no_std", "no_std"),
            ("wasm", "WebAssembly"),
            ("deterministic", "Deterministic"),
            ("state-machine", "State Machines"),
            ("hypervisor", "Hypervisors"),
            ("emulator", "Emulators"),
            ("simulation", "Simulation"),
            ("npu", "NPU"),
            ("framebuffer", "Framebuffers"),
        ],
    },
]


def load_json(path: Path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def normalize_tag(tag: str) -> str:
    tag = tag.strip().lower().replace(" ", "-")
    tag = re.sub(r"[^a-z0-9_+-]", "", tag)
    return TAG_ALIASES.get(tag, tag)


def normalize_glossary_key(text: str) -> str:
    text = " ".join(str(text).strip().lower().split())
    return text.replace("_", "-")


def build_glossary_index(glossary):
    terms = glossary.get("terms") or {}
    alias_index = {}
    for term_id, term in terms.items():
        alias_index[normalize_glossary_key(term_id)] = term_id
        if term.get("label"):
            alias_index[normalize_glossary_key(term["label"])] = term_id
    for alias, term_id in (glossary.get("aliases") or {}).items():
        if term_id in terms:
            alias_index[normalize_glossary_key(alias)] = term_id
    return terms, alias_index


def resolve_tech(raw, terms, alias_index):
    label = str(raw)
    term_id = alias_index.get(normalize_glossary_key(raw))
    if term_id:
        label = terms[term_id].get("label") or label
    return {"label": label, "term": term_id}


def short(text: str, limit: int = 180) -> str:
    text = " ".join((text or "").split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def project_sort_key(project):
    return (
        0 if project.get("featured") else 1,
        0 if project.get("live") else 1,
        project.get("title", "").lower(),
    )


def build_project(livive, grail_by_slug, livive_root, terms, alias_index):
    key = livive.get("key")
    grail = grail_by_slug.get(key, {})
    fallback_category = LIVIVE_TO_GRAIL.get(livive.get("category"), "uncategorized")
    grail_category = grail.get("primary_category")
    category = (
        grail_category
        if grail_category and grail_category != "uncategorized"
        else fallback_category
    )

    tags = set()
    for tag in livive.get("tags") or []:
        tags.add(normalize_tag(str(tag)))
    for tag in grail.get("tags") or []:
        tags.add(normalize_tag(str(tag)))
    tags.discard("")

    live = bool(
        livive.get("has_live_demo")
        and livive.get("live_url")
        and livive.get("live_ok") is not False
    )

    def livive_url(relative):
        return "https://www.livive.net/" + str(relative).lstrip("/")

    thumb = livive.get("thumb")
    if thumb and not thumb.startswith("http"):
        thumb = livive_url(thumb)

    poster_file = livive_root / "previews" / ("%s.webp" % key)
    video_file = livive_root / "previews" / ("%s.webm" % key)
    preview_dir = livive_root / "previews" / key
    previews = []
    if preview_dir.is_dir():
        previews = [
            livive_url("previews/%s/%s" % (key, path.name))
            for path in sorted(preview_dir.glob("*.png"))[:5]
        ]

    poster = (
        livive_url("previews/%s.webp" % key)
        if poster_file.is_file()
        else thumb
    )
    video = livive_url("previews/%s.webm" % key) if video_file.is_file() else None

    links = {
        "livive": "https://www.livive.net/p/%s/" % key,
        "github": livive.get("repo_url") or grail.get("url"),
    }
    if live and livive.get("live_url"):
        links["live"] = livive.get("live_url")
    if key in grail_by_slug:
        links["grail"] = (
            "https://grail.livive.net/?view=timeline&repo=%s" % key
        )

    return {
        "id": key,
        "title": livive.get("display_title") or key,
        "tagline": short(livive.get("tagline") or livive.get("short_description") or ""),
        "tldr": short(
            livive.get("short_description") or livive.get("tagline") or "",
            260,
        ),
        "about": short(livive.get("long_description") or "", 560),
        "url": "https://www.livive.net/p/%s/" % key,
        "repo": livive.get("repo_url") or grail.get("url"),
        "demo": livive.get("live_url") if live else None,
        "thumb": thumb or None,
        "media": {
            "thumb": thumb or None,
            "poster": poster or None,
            "video": video,
            "previews": previews,
        },
        "live": live,
        "featured": bool(livive.get("featured")),
        "category": category,
        "categories": sorted(set((grail.get("categories") or []) + [category])),
        "tags": sorted(tags),
        "tech": [
            resolve_tech(raw, terms, alias_index)
            for raw in (livive.get("tech") or [])
        ],
        "links": links,
    }


def build_topics(projects):
    by_category = {}
    for project in projects.values():
        by_category.setdefault(project["category"], []).append(project)

    topics = []
    for definition in TOPICS:
        category_projects = sorted(
            by_category.get(definition["id"], []), key=project_sort_key
        )
        if not category_projects:
            continue

        subtopics = []
        for tag, label in definition["subtopics"]:
            matches = [
                project for project in category_projects if tag in project["tags"]
            ]
            if not matches:
                continue
            subtopics.append(
                {
                    "id": tag,
                    "label": label,
                    "projects": [project["id"] for project in matches[:5]],
                }
            )

        topics.append(
            {
                "id": definition["id"],
                "label": definition["label"],
                "description": definition["description"],
                "count": len(category_projects),
                "projects": [project["id"] for project in category_projects[:3]],
                "subtopics": subtopics,
            }
        )
    return topics


def build_term_index(projects, terms, alias_index):
    matched_terms = {term_id: set() for term_id in terms}
    for project in projects.values():
        project_terms = set()
        for tech in project.get("tech") or []:
            if tech.get("term"):
                project_terms.add(tech["term"])
        for tag in project.get("tags") or []:
            term_id = alias_index.get(normalize_glossary_key(tag))
            if term_id:
                project_terms.add(term_id)
        for term_id in project_terms:
            if term_id in matched_terms:
                matched_terms[term_id].add(project["id"])

    term_index = {}
    term_counts = {}
    for term_id in terms:
        ids = sorted(
            matched_terms[term_id],
            key=lambda project_id: (
                projects[project_id]["title"].lower(),
                project_id,
            ),
        )
        term_index[term_id] = ids
        term_counts[term_id] = len(ids)
    return term_index, term_counts


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--grail-search",
        type=Path,
        default=ROOT.parent / "grail-livive-net/web/data/search.json",
    )
    parser.add_argument(
        "--grail-manifest",
        type=Path,
        default=ROOT.parent / "grail-livive-net/web/data/manifest.json",
    )
    parser.add_argument(
        "--livive-projects",
        type=Path,
        default=ROOT.parent / "www-livive-net/projects.json",
    )
    parser.add_argument(
        "--livive-root",
        type=Path,
        default=ROOT.parent / "www-livive-net",
    )
    parser.add_argument(
        "--glossary",
        type=Path,
        default=ROOT / "idx-glossary.json",
    )
    parser.add_argument("--out", type=Path, default=ROOT / "idx-assistant.json")
    args = parser.parse_args()

    search = load_json(args.grail_search)
    manifest = load_json(args.grail_manifest)
    livive = load_json(args.livive_projects)
    glossary = load_json(args.glossary)
    terms, alias_index = build_glossary_index(glossary)

    grail_entries = search["entries"] if isinstance(search, dict) else search
    grail_by_slug = {entry["slug"]: entry for entry in grail_entries}

    projects = {}
    for livive_project in livive.get("projects", []):
        project = build_project(
            livive_project, grail_by_slug, args.livive_root, terms, alias_index
        )
        if project["id"]:
            projects[project["id"]] = project

    catalog = {
        "version": 1,
        "source": {
            "grailHorizon": manifest.get("horizon"),
            "grailExportSchema": manifest.get("export_schema"),
            "grailRepoCount": len(manifest.get("repos", [])),
            "liviveCheckedAt": (livive.get("health") or {}).get("checked_at"),
            "liviveCount": livive.get("count"),
            "liviveFeaturedCount": livive.get("featured_count"),
            "liviveLiveCount": livive.get("live_count"),
        },
        "topics": build_topics(projects),
        "projects": projects,
    }
    term_index, term_counts = build_term_index(projects, terms, alias_index)
    catalog["termIndex"] = term_index
    catalog["termCounts"] = term_counts

    args.out.write_text(
        json.dumps(catalog, indent=2, ensure_ascii=False, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    print(
        "wrote %s (%d topics, %d projects, %d bytes)"
        % (
            args.out,
            len(catalog["topics"]),
            len(catalog["projects"]),
            args.out.stat().st_size,
        )
    )


if __name__ == "__main__":
    main()
