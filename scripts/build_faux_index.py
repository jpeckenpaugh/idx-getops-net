#!/usr/bin/env python3
"""Build the GitHub mascot from Studio's 8 x 6 sheet (index-skin.js)."""
import argparse
import base64
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape


# Seconds on screen and intentional line breaks for the 240 px profile image.
DIALOGUE = [
    (2.4, ["Hi, I'm INDEX!"]),
    (4, ["I'm a little", "interactive agent", "that lives in", "your browser."]),
    (3.6, ["Jarad built me to", "keep track of", "his projects."]),
    (6, ["Well, that and", "show guests", "around, play a", "game or two,", "collect a little", "feedback…"]),
    (3.2, ["You know,", "important agent", "stuff."]),
    (3.6, ["Want to have", "a look around?"]),
]


def bubble(lines, bold):
    height = 16 * len(lines) + 18
    top = 60 - height // 2
    style = 'font-size="16" font-weight="bold"' if bold else 'font-size="14"'
    text = "".join(f'<text x="73" y="{top + 22 + 16 * i}">{escape(line)}</text>'
                   for i, line in enumerate(lines))
    return (f'<g {style}><rect x="2" y="{top}" width="142" height="{height}" rx="13" '
            'fill="white" stroke="#9badc3" stroke-width="1.25"/>'
            '<path d="M143 54L154 64L143 66" fill="white" stroke="#9badc3" stroke-width="1.25"/>'
            + text + '</g>')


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
    entrance_duration = 1.2
    clock = entrance_duration + .2
    blink_times = []
    beats = []
    for i, (duration, lines) in enumerate(DIALOGUE):
        if i == len(DIALOGUE) - 1:
            blink_times.extend([clock + .1, clock + .46])
            clock += .9
        elif i in (2, 4):
            # Center a single blink on the transition between bubbles.
            blink_times.append(clock - .09)
        beats.append(
            f'<g opacity="0"><animate attributeName="opacity" begin="{clock:g}s" '
            f'dur="{duration:g}s" values="0;1;1;0" keyTimes="0;.04;.96;1"/>'
            + bubble(lines, i in (0, len(DIALOGUE) - 1)) + '</g>'
        )
        clock += duration
    blinks = ";".join(f"{t:g}s" for t in blink_times)
    spin_duration = .8
    return f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="240" height="120" viewBox="0 0 240 120" role="img" aria-labelledby="title">
  <title id="title">Hi, I'm INDEX! Want to have a look around?</title>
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
  </defs>
  <g transform="translate(192 66)">
    <g class="motion">
      <!-- Smooth closed drift; roll and depth run on separate clocks. -->
      <animateMotion dur="18.7s" repeatCount="indefinite" rotate="0"
        path="M0 0 C2 -3.2 4.2 -7 5.4 -4.6
              C6.6 -2.2 2.8 5.8 0.2 6
              C-2.4 6.2 -5.6 -1.4 -4.2 -4
              C-2.8 -6.6 1.8 -3.8 1 -1
              C0.2 1.8 -3.8 6.8 -4.2 5.4
              C-4.6 4 -2 3.2 0 0"/>
      <animateTransform attributeName="transform" type="rotate" dur="13.1s"
        values="-2.8;3.2;-2.8" keyTimes="0;.54;1" calcMode="spline"
        keySplines=".42 0 .58 1;.42 0 .58 1" repeatCount="indefinite"/>
      <g>
        <animateTransform attributeName="transform" type="scale" dur="11.3s"
          values="1.024;.976;1.024" keyTimes="0;.46;1" calcMode="spline"
          keySplines=".42 0 .58 1;.42 0 .58 1" repeatCount="indefinite"/>
        <g>
          <animateTransform attributeName="transform" type="scale" dur="{entrance_duration:g}s"
            values="0;1.08;.98;1" keyTimes="0;.65;.88;1"/>
          <svg x="-40" y="-40" width="80" height="80" viewBox="0 0 96 96" overflow="hidden">
            <g>
              <animateTransform attributeName="transform" type="translate" begin="0s"
                dur="{entrance_duration:g}s" calcMode="discrete" values="{';'.join(poses)}"/>
              <animateTransform attributeName="transform" type="translate" begin="{clock:g}s"
                dur="{spin_duration:g}s" calcMode="discrete" values="{';'.join(poses)}"/>
              <use xlink:href="#sheet"/>
            </g>
          </svg>
          <g transform="scale(1.53846)">
            <g>
              <animateTransform attributeName="transform" type="scale" begin="{blinks}" dur=".18s"
                values="1 1;1 .08;1 1"/>
              <animateTransform attributeName="transform" type="scale" begin="{clock + spin_duration:g}s" dur="22s"
                repeatCount="indefinite" keyTimes="0;.233;.236;.239;.538;.541;.544;.738;.741;.744;.994;.997;1"
                values="1 1;1 1;1 .08;1 1;1 1;1 .08;1 1;1 1;1 .08;1 1;1 1;1 .08;1 1"/>
              <use xlink:href="#eyes"/>
            </g>
          </g>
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
  <g text-anchor="middle" font-family="Arial, sans-serif" fill="#14233c">
    <g class="motion">{''.join(beats)}</g>
    <g class="still">{bubble(DIALOGUE[0][1], True)}</g>
  </g>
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
