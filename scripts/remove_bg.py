"""Chroma-key the solid purple (#8000FF) background out of generated art.

Usage: python scripts/remove_bg.py
Reads assets-raw/*.png, writes trimmed transparent WebP files to public/img/.
Images whose prompt is not marked "chroma" are only resized and converted.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "prompts" / "image-prompts.json").read_text(encoding="utf-8"))
SPEC = {i["id"]: i for i in CFG["images"] + CFG["afterwards"]}
RAW, OUT = ROOT / "assets-raw", ROOT / "src" / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)


def key_out(img: Image.Image) -> Image.Image:
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    # Sample the real background colour from the four corners (models drift from #8000FF).
    h, w, _ = rgb.shape
    s = max(4, min(h, w) // 40)
    corners = np.concatenate([rgb[:s, :s], rgb[:s, -s:], rgb[-s:, :s], rgb[-s:, -s:]]).reshape(-1, 3)
    key = np.median(corners, axis=0)
    dist = np.sqrt(((rgb - key) ** 2).sum(axis=2))
    # Hue test: purple pixels have blue well above green.
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    purpleness = np.clip((b - g) - np.abs(r - key[0]) * 0.5, 0, 255)
    lo, hi = 70.0, 150.0
    alpha = np.clip((dist - lo) / (hi - lo), 0, 1)
    alpha = np.where((purpleness > 120) & (dist < 120), 0, alpha)
    # Despill: pull the purple cast out of semi-transparent edge pixels.
    spill = np.clip(b - np.maximum(r, g), 0, None) * (1 - alpha)
    b = b - spill
    r = r - np.clip(r - g, 0, None) * (1 - alpha) * 0.35
    out = np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    res = Image.fromarray(out, "RGBA")
    bbox = res.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return res.crop(bbox) if bbox else res


def main():
    for raw in sorted(RAW.glob("*.png")):
        spec = SPEC.get(raw.stem, {})
        img = Image.open(raw)
        if spec.get("chroma"):
            img = key_out(img)
        max_w = 2400 if spec.get("aspect") == "16:9" else (1100 if spec.get("size") == "2K" else 640)
        if img.width > max_w:
            img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
        dest = OUT / f"{raw.stem}.webp"
        img.save(dest, "WEBP", quality=86, method=6)
        print(f"{raw.stem}: {img.size} -> {dest.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
