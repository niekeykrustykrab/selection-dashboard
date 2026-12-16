#!/usr/bin/env python3
"""Turn a grok/canvas dashboard module into public/data.json.

The canvas file keeps every dataset as a top-level `const NAME = ...` (types
allowed). This script reads those constants, in source order, and writes one
JSON object whose keys are exactly those names. `MANUAL.forEach(...)` is
applied the same way the page does, so `MANMAP` is filled from `MANUAL`.

Usage:
  python3 scripts/canvas_to_data.py path/to/canvas.tsx public/data.json
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

KEYS = [
    "MS",
    "LC",
    "L1",
    "CT",
    "ED",
    "CC",
    "MON",
    "STAT",
    "NVIDS",
    "EDS",
    "EDM",
    "NFS",
    "CATS",
    "CCATS",
    "PCATS",
    "DOCK",
    "COV",
    "P",
    "V",
    "S",
    "C",
    "CMS",
    "CRN",
    "PMT",
    "VD",
    "ZS",
    "CMT",
    "CRS",
    "RT",
    "OPSX",
    "FULL",
    "RATECOV",
    "BDS",
    "BDR",
    "BDCOV",
    "MANUAL",
    "MANMAP",
]


def skip_ws(text: str, i: int) -> int:
    while i < len(text) and text[i] in " \t\r\n":
        i += 1
    return i


def find_assign(text: str, name: str, start: int) -> int:
    needle = "const " + name
    i = text.find(needle, start)
    if i < 0:
        raise SystemExit(f"missing const {name}")
    i += len(needle)
    i = skip_ws(text, i)
    depth = 0
    quote = ""
    while i < len(text):
        c = text[i]
        if quote:
            if c == "\\":
                i += 2
                continue
            if c == quote:
                quote = ""
            i += 1
            continue
        if c in "\"'":
            quote = c
            i += 1
            continue
        if c in "{[(<":
            depth += 1
        elif c in "}])>":
            depth -= 1
        elif c == "=" and depth == 0 and text[i : i + 2] != "=>":
            return i + 1
        i += 1
    raise SystemExit(f"no assignment for {name}")


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: canvas_to_data.py CANVAS.tsx OUT.json")
    text = Path(sys.argv[1]).read_text(encoding="utf-8")
    decoder = json.JSONDecoder()
    out: dict = {}
    cursor = 0
    for name in KEYS:
        eq = find_assign(text, name, cursor)
        value, end = decoder.raw_decode(text, skip_ws(text, eq))
        out[name] = value
        cursor = end
    manmap = dict(out["MANMAP"])
    products = out["P"]
    for row in out["MANUAL"]:
        manmap[products[row[0]][0]] = [row[1], row[2], row[3]]
    out["MANMAP"] = manmap
    Path(sys.argv[2]).write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {sys.argv[2]} ({Path(sys.argv[2]).stat().st_size} bytes, {len(out['P'])} products)")


if __name__ == "__main__":
    main()
