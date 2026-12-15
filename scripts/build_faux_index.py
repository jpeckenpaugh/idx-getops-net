#!/usr/bin/env python3
"""Build the GitHub mascot from Studio's 8 x 6 sheet (index-skin.js)."""
import argparse
import base64
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET


def build(sheet):
    # Recompress once to leave room for base64 within the 250 KB budget.
    webp = subprocess.check_output(["cwebp", "-quiet", "-q", "81", str(sheet), "-o", "-"])
    if webp[12:16] != b"VP8X" or webp[24:30] != bytes.fromhex("ff02003f0200"):
        raise ValueError("Expected a transparent 768 x 576 Studio sprite sheet")
    data = base64.b64encode(webp).decode("ascii")
    # Match Studio's eased heading. Move the sheet behind a fixed square viewport.
    poses = []
    for tick in range(48):
        t = tick / 48
        pose = round(48 * t * t * (3 - 2 * t)) % 48
        poses.append(f"{-96 * (pose % 8)} {-96 * (pose // 8)}")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="240" height="120" viewBox="0 0 240 120" role="img" aria-labelledby="title">
  <title id="title">Hi, I'm INDEX! Explore Lodolite Studio.</title>
  <style>
    .still {{ display:none }}
    @media (prefers-reduced-motion: reduce) {{
      .motion {{ display:none }}
      .still {{ display:inline }}
    }}
  </style>
  <defs>
    <image id="sheet" width="768" height="576" xlink:href="data:image/webp;base64,{data}"/>
    <linearGradient id="ink" x2="1" y2="1">
      <stop stop-color="#111827"/><stop offset="1" stop-color="#334155"/>
    </linearGradient>
    <!-- INDEX eyes in the shared 52-unit coordinate system, centered on the origin. -->
    <g id="eyes" fill="url(#ink)" opacity=".9">
      <circle cx="-6" cy="0" r="2.6"/><circle cx="6" cy="0" r="2.6"/>
    </g>
    <g id="hello">
      <path d="M19 14H126Q141 14 141 29V39L154 52L138 49Q134 55 126 55H19Q4 55 4 40V29Q4 14 19 14Z"
            fill="#fff" stroke="#9badc3" stroke-width="1.25"/>
      <text x="72" y="40" text-anchor="middle" font-family="Arial, sans-serif"
            font-size="16" font-weight="bold" fill="#14233c">Hi, I'm INDEX!</text>
    </g>
  </defs>
  <g transform="translate(192 66)">
    <g class="motion">
      <animateTransform attributeName="transform" type="scale" dur=".4s"
        values="0;1.08;.98;1" keyTimes="0;.65;.88;1"/>
      <svg x="-40" y="-40" width="80" height="80" viewBox="0 0 96 96" overflow="hidden">
        <g>
          <animateTransform attributeName="transform" type="translate" begin="3.5s"
            dur=".8s" calcMode="discrete" values="{';'.join(poses)}"/>
          <use xlink:href="#sheet"/>
        </g>
      </svg>
      <g transform="scale(1.53846)">
        <g>
          <animateTransform attributeName="transform" type="scale" begin=".61s" dur=".14s"
            values="1 1;1 .08;1 1"/>
          <animateTransform attributeName="transform" type="scale" begin="4.3s" dur="22s"
            repeatCount="indefinite" keyTimes="0;.233;.236;.239;.538;.541;.544;.738;.741;.744;.994;.997;1"
            values="1 1;1 1;1 .08;1 1;1 1;1 .08;1 1;1 1;1 .08;1 1;1 1;1 .08;1 1"/>
          <use xlink:href="#eyes"/>
        </g>
      </g>
    </g>
    <g class="still">
      <svg x="-40" y="-40" width="80" height="80" viewBox="0 0 96 96" overflow="hidden">
        <use xlink:href="#sheet"/>
      </svg>
      <use xlink:href="#eyes" transform="scale(1.53846)"/>
    </g>
  </g>
  <g class="motion" opacity="0">
    <animate attributeName="opacity" begin="1s" dur="2.5s" values="0;1;1;0" keyTimes="0;.06;.94;1"/>
    <use xlink:href="#hello"/>
  </g>
  <use class="still" xlink:href="#hello"/>
</svg>
"""


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sheet", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    svg = build(args.sheet).encode()
    ET.fromstring(svg)
    if len(svg) >= 250_000:
        raise ValueError("SVG exceeds the profile size budget")
    args.output.write_bytes(svg)
