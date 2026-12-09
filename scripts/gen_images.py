"""Generate the site artwork from prompts/image-prompts.json with the Gemini image API.

Usage:  GEMINI_API_KEY=... python scripts/gen_images.py [id ...]
Raw images land in assets-raw/<id>.png; run scripts/remove_bg.py afterwards.
"""
import base64
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "prompts" / "image-prompts.json").read_text(encoding="utf-8"))
OUT = ROOT / "assets-raw"
OUT.mkdir(exist_ok=True)
KEY = os.environ["GEMINI_API_KEY"]


def build_prompt(img):
    parts = [img["prompt"], CFG["style"]]
    if img.get("chroma"):
        parts.append(CFG["chroma"])
    return " ".join(parts)


def generate(img):
    parts = []
    for ref in img.get("references", []):
        data = (OUT / f"{ref}.png").read_bytes()
        parts.append({"inlineData": {"mimeType": "image/png", "data": base64.b64encode(data).decode()}})
    parts.append({"text": build_prompt(img)})
    body = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": img["aspect"], "imageSize": img.get("size", "1K")},
        },
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{img['model']}:generateContent"
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": KEY},
    )
    try:
        with urllib.request.urlopen(req, timeout=240) as r:
            res = json.load(r)
    except urllib.error.HTTPError as e:
        return f"{img['id']}: HTTP {e.code} {e.read()[:300]!r}"
    for cand in res.get("candidates", []):
        for p in cand.get("content", {}).get("parts", []):
            if "inlineData" in p:
                (OUT / f"{img['id']}.png").write_bytes(base64.b64decode(p["inlineData"]["data"]))
                return f"{img['id']}: ok"
    return f"{img['id']}: no image in response {json.dumps(res)[:300]}"


if __name__ == "__main__":
    wanted = set(sys.argv[1:])
    pool = CFG["images"] + CFG["afterwards"]
    todo = [i for i in pool if (i["id"] in wanted)] if wanted else CFG["images"]
    with ThreadPoolExecutor(max_workers=6) as ex:
        for line in ex.map(generate, todo):
            print(line, flush=True)
