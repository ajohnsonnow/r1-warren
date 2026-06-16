#!/usr/bin/env python3
"""
image_audit.py — Adversarial two-tier red-team AUDIT of R1 app icons and card art.

A comprehensive visual QA gate for generated R1 app icons and card assets. Two tiers:

  TIER 1 — deterministic gate (free, PIL+numpy, no LLM):
      Runs pixel/geometry checks encoding the house visual standard:
        * icon (128x128 PNG): blocker if blank/near-single-color; major if file > 51200 bytes;
          major if background not dark (corners > ~110 brightness); minor if wrong dims
        * card (240x282 JPEG): blocker if blank/single-color; major if > 51200 bytes;
          minor if wrong dims (no dark-corner check for cards)

  TIER 2 — adversarial art-director critique (opt-in, vision-LLM, costs $):
      Sends each image to Claude or a local OpenAI-compatible VLM under a hostile
      rubric, collecting structured defect findings. Assumes the image is flawed
      and tries to prove it. Gated behind --tier 2 and requires VLM availability.

Usage:
    python image_audit.py --asset both --tier 1
    python image_audit.py --asset icon --tier 2 --provider anthropic
    python image_audit.py --asset card --tier both --provider local --base-url http://127.0.0.1:1234/v1
    python image_audit.py --limit 5 --apps chess-coach,breath-coach
    python image_audit.py --concurrency 2

Requires:
    pip install pillow numpy httpx (always)
    pip install anthropic (only for --provider anthropic)
"""

import argparse
import asyncio
import base64
import io
import json
import os
import re
import sys
from dataclasses import asdict, dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

import numpy as np
from PIL import Image

# Configure UTF-8 for stdout/stderr.
if sys.stdout.encoding != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[union-attr]
if sys.stderr.encoding != "utf-8":
    sys.stderr.reconfigure(encoding="utf-8")  # type: ignore[union-attr]

REPO_ROOT = Path(__file__).resolve().parent
ASSETS_DIR = REPO_ROOT / "assets"
ICONS_DIR = ASSETS_DIR / "icons"
CARDS_DIR = ASSETS_DIR / "cards"

# ─── LOAD CONFIGURATION ───────────────────────────────────────────────────────

def _load_json(path: Path) -> Any:
    return json.loads(path.read_text("utf-8"))

STYLE_PRESETS = _load_json(REPO_ROOT / "style-presets.json")
APPS_DATA = _load_json(REPO_ROOT / "apps.json")

# Build app name -> icon_subject, style_key mapping.
APPS_BY_NAME = {app["name"]: app for app in APPS_DATA}
STYLE_KEYS = STYLE_PRESETS.get("style_keys", {})

# ─── SEVERITY & DATACLASSES ───────────────────────────────────────────────────

SEV_BLOCKER = "blocker"
SEV_MAJOR = "major"
SEV_MINOR = "minor"
_SEV_RANK = {SEV_BLOCKER: 3, SEV_MAJOR: 2, SEV_MINOR: 1}


@dataclass
class Defect:
    severity: str
    description: str
    fix: str


@dataclass
class Tier1Result:
    defects: list[Defect] = field(default_factory=list)

    def verdict(self) -> str:
        if any(d.severity == SEV_BLOCKER for d in self.defects):
            return "reject"
        if any(d.severity == SEV_MAJOR for d in self.defects):
            return "revise"
        return "pass"


@dataclass
class Tier2Result:
    defects: list[Defect] = field(default_factory=list)
    overall: str = "error"  # "pass" | "revise" | "reject" | "error"
    note: str = ""

    def verdict(self) -> str:
        return self.overall


@dataclass
class AuditItem:
    name: str
    asset: str  # "icon" | "card"
    path: str
    tier1_defects: list[Defect] = field(default_factory=list)
    tier2_defects: list[Defect] = field(default_factory=list)
    tier2_overall: str = ""
    tier2_note: str = ""
    verdict: str = "pass"


# ─── TIER 1: DETERMINISTIC GEOMETRY ANALYSIS ──────────────────────────────────

def _get_background_color(arr: np.ndarray) -> np.ndarray:
    """Estimate background as per-channel median (text/art is sparse)."""
    return np.median(arr.reshape(-1, 3), axis=0)


def _is_blank(arr: np.ndarray, bg: np.ndarray, ink_threshold: float = 45.0) -> bool:
    """Image is blank if std dev near-zero (single-color) or very low ink fraction."""
    if arr.size == 0:
        return True
    # Single-color check: all pixels within ~15 levels of median across all channels.
    std_per_channel = np.std(arr, axis=(0, 1))
    if np.max(std_per_channel) < 15:
        return True
    # Low-ink check: < 0.4% pixels differ substantially from background.
    dist = np.linalg.norm(arr.astype(np.float32) - bg, axis=2)
    ink_frac = float((dist > ink_threshold).mean())
    return ink_frac < 0.004


def _has_dark_bg(arr: np.ndarray) -> bool:
    """Check if 4 corner patches (~8px) are all dark (< ~110 brightness)."""
    h, w = arr.shape[:2]
    patch_size = 8
    corners = [
        arr[:patch_size, :patch_size],  # top-left
        arr[:patch_size, -patch_size:],  # top-right
        arr[-patch_size:, :patch_size],  # bottom-left
        arr[-patch_size:, -patch_size:],  # bottom-right
    ]
    brightness_threshold = 110
    for corner in corners:
        if corner.size == 0:
            continue
        brightness = np.mean(corner)
        if brightness > brightness_threshold:
            return False
    return True


def analyze_icon(png_path: Path) -> Tier1Result:
    """Tier 1 analysis for icon (128x128 PNG)."""
    result = Tier1Result()
    try:
        img = Image.open(png_path)
        img_rgb = img.convert("RGB")
        arr = np.asarray(img_rgb, dtype=np.uint8)
    except Exception as e:
        result.defects.append(Defect(
            SEV_BLOCKER, f"failed to open image: {e}", "regenerate asset"))
        return result

    w, h = img_rgb.size
    if w != 128 or h != 128:
        result.defects.append(Defect(
            SEV_MINOR, f"wrong dimensions: {w}x{h}, expected 128x128",
            "regenerate or resize to exactly 128x128"))

    # Check if blank/near-single-color.
    bg = _get_background_color(arr)
    if _is_blank(arr, bg):
        result.defects.append(Defect(
            SEV_BLOCKER, "image is blank or near-single-color",
            "regenerate with visible subject matter"))

    # Check file size.
    file_bytes = png_path.stat().st_size
    if file_bytes > 51200:
        result.defects.append(Defect(
            SEV_MAJOR, f"file size {file_bytes} bytes exceeds 51200 bytes limit",
            "reprocess with lower color palette or higher compression"))

    # Check background darkness (corners).
    if not _is_blank(arr, bg) and not _has_dark_bg(arr):
        result.defects.append(Defect(
            SEV_MAJOR, "background is not dark (brightness > 110 in corners)",
            "regenerate with a dark near-black background"))

    return result


def analyze_card(jpg_path: Path) -> Tier1Result:
    """Tier 1 analysis for card (240x282 JPEG)."""
    result = Tier1Result()
    try:
        img = Image.open(jpg_path)
        img_rgb = img.convert("RGB")
        arr = np.asarray(img_rgb, dtype=np.uint8)
    except Exception as e:
        result.defects.append(Defect(
            SEV_BLOCKER, f"failed to open image: {e}", "regenerate asset"))
        return result

    w, h = img_rgb.size
    if w != 240 or h != 282:
        result.defects.append(Defect(
            SEV_MINOR, f"wrong dimensions: {w}x{h}, expected 240x282",
            "regenerate or resize to exactly 240x282"))

    # Check if blank/near-single-color.
    bg = _get_background_color(arr)
    if _is_blank(arr, bg):
        result.defects.append(Defect(
            SEV_BLOCKER, "image is blank or near-single-color",
            "regenerate with visible subject matter"))

    # Check file size.
    file_bytes = jpg_path.stat().st_size
    if file_bytes > 51200:
        result.defects.append(Defect(
            SEV_MAJOR, f"file size {file_bytes} bytes exceeds 51200 bytes limit",
            "reprocess with lower quality or different compression"))

    # NOTE: No dark-corner check for cards per requirements.

    return result


# ─── TIER 2: VISION-LLM ADVERSARIAL EDITOR ────────────────────────────────────

ICON_SYSTEM = """\
You are a hostile, exacting art director auditing app icons for the tiny Rabbit R1 screen.

STANDARD: ONE clear flat-vector symbol, bold thick shapes, high contrast, SOLID DARK \
near-black background, minimal, crisp silhouette, readable at 48px, NO text/letters/words.

For the provided icon:
- Must depict the subject specified.
- Accent color and style must match the house brand.
- Inspect for defects:
  * not-dark background
  * multiple or cluttered objects
  * detail too fine for 48px scale
  * ANY text, letters, watermark, or signature
  * photorealism or 3D rendering
  * wrong or unrecognizable subject
  * low contrast or ambiguous silhouette
  * off-brand color/style

Return STRICT JSON ONLY, no prose:
{"defects":[{"severity":"blocker|major|minor","description":"<what is wrong>","fix":"<concrete fix>"}],\
"overall":"pass|revise|reject","note":"<one-line verdict>"}
If the icon is clean, return an empty defects array and overall "pass"."""

CARD_SYSTEM = """\
You are a hostile, exacting art director auditing dramatic vertical poster card art (240x282px).

STANDARD: Bold graphic illustration, dramatic dark background, strong central silhouette/subject, \
cinematic lighting, high contrast, vertical poster composition, NO text/letters/words.

For the provided card:
- Must depict the subject and create dramatic mood.
- Inspect for defects:
  * ANY text, letters, watermark, or signature
  * weak, washed-out, or low-contrast imagery
  * cluttered composition or no clear focal subject
  * wrong or unrecognizable subject
  * light or washed-out background
  * off-brand aesthetic

Return STRICT JSON ONLY, no prose:
{"defects":[{"severity":"blocker|major|minor","description":"<what is wrong>","fix":"<concrete fix>"}],\
"overall":"pass|revise|reject","note":"<one-line verdict>"}
If the card is clean, return an empty defects array and overall "pass"."""


def _image_to_base64(img_path: Path, max_size: int = 1100) -> str:
    """Convert image to base64, downscaling if needed to keep tokens sane."""
    with Image.open(img_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.thumbnail((max_size, max_size), Image.LANCZOS)
        buf = io.BytesIO()
        img_rgb.save(buf, format="JPEG", quality=80)
    return base64.standard_b64encode(buf.getvalue()).decode()


def _parse_json_response(text: str) -> dict:
    """Leniently parse LLM JSON response; tolerate code fences."""
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```", 2)[1]
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
    # Try to extract {...} using regex in case there's trailing prose.
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        text = match.group(0)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"defects": [], "overall": "error", "note": text[:200]}


async def _call_anthropic(
    b64: str, prompt: str, model: str, icon_subject: str, accent: str, asset_type: str
) -> Optional[dict]:
    """Call Anthropic API via httpx (no anthropic SDK import needed for basic calls)."""
    try:
        import httpx
    except ImportError:
        print("  WARN: httpx not installed — skipping vision pass (pip install httpx)")
        return None

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        print("  WARN: ANTHROPIC_API_KEY not set — skipping vision pass")
        return None

    # Interpolate system prompt with subject/accent.
    system = (ICON_SYSTEM if asset_type == "icon" else CARD_SYSTEM).replace(
        "{icon_subject}", icon_subject).replace("{accent}", accent)

    payload = {
        "model": model,
        "max_tokens": 1200,
        "system": system,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "image", "source": {
                        "type": "base64",
                        "media_type": "image/jpeg",
                        "data": b64
                    }},
                    {"type": "text", "text": prompt}
                ]
            }
        ]
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                json=payload,
                headers={"x-api-key": api_key}
            )
            resp.raise_for_status()
            data = resp.json()
            text = "".join(
                b["text"] for b in data.get("content", []) if b.get("type") == "text"
            )
            return _parse_json_response(text)
        except Exception as e:
            print(f"  WARN: Anthropic API failed ({e}) — skipping")
            return None


async def _call_local_vlm(
    b64: str, prompt: str, model: str, base_url: str, icon_subject: str, accent: str, asset_type: str
) -> Optional[dict]:
    """Call OpenAI-compatible /chat/completions endpoint (e.g. LM Studio, vLLM)."""
    try:
        import httpx
    except ImportError:
        print("  WARN: httpx not installed — skipping vision pass (pip install httpx)")
        return None

    system = (ICON_SYSTEM if asset_type == "icon" else CARD_SYSTEM).replace(
        "{icon_subject}", icon_subject).replace("{accent}", accent)

    payload = {
        "model": model,
        "max_tokens": 1200,
        "temperature": 0,
        "messages": [
            {"role": "system", "content": system},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {
                        "url": f"data:image/jpeg;base64,{b64}"
                    }}
                ]
            }
        ]
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            resp = await client.post(
                base_url.rstrip("/") + "/chat/completions",
                json=payload,
                headers={"Authorization": f"Bearer {os.environ.get('OPENAI_API_KEY', 'local')}"}
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            return _parse_json_response(text)
        except Exception as e:
            print(f"  WARN: local VLM failed ({e}) — skipping")
            return None


async def vision_review(
    img_path: Path,
    name: str,
    asset_type: str,
    model: str,
    provider: str = "anthropic",
    base_url: str = ""
) -> Optional[Tier2Result]:
    """Run Tier 2 vision-LLM adversarial review."""
    app = APPS_BY_NAME.get(name, {})
    icon_subject = app.get("icon_subject", "unknown")
    style_key = app.get("style_key", "Utility")
    accent = STYLE_KEYS.get(style_key, "default style")

    b64 = _image_to_base64(img_path)
    prompt = f"Review this {asset_type}."

    if provider == "local":
        data = await _call_local_vlm(b64, prompt, model, base_url, icon_subject, accent, asset_type)
    else:
        data = await _call_anthropic(b64, prompt, model, icon_subject, accent, asset_type)

    if data is None:
        return Tier2Result(overall="error", note="vision endpoint unavailable")

    result = Tier2Result()
    result.overall = data.get("overall", "error")
    result.note = data.get("note", "")
    for d in data.get("defects", []):
        result.defects.append(Defect(
            d.get("severity", SEV_MAJOR),
            d.get("description", ""),
            d.get("fix", "")
        ))
    return result


# ─── MAIN AUDIT PIPELINE ──────────────────────────────────────────────────────

def enumerate_assets(asset: str, apps_filter: Optional[list[str]] = None) -> dict[str, Path]:
    """Enumerate icon/card files matching app names."""
    out = {}
    if asset in ("icon", "both"):
        for icon_path in sorted(ICONS_DIR.glob("*.png")):
            name = icon_path.stem
            if apps_filter and name not in apps_filter:
                continue
            if name in APPS_BY_NAME:
                out[f"{name}:icon"] = icon_path
    if asset in ("card", "both"):
        for card_path in sorted(CARDS_DIR.glob("*.jpg")):
            name = card_path.stem
            if apps_filter and name not in apps_filter:
                continue
            if name in APPS_BY_NAME:
                out[f"{name}:card"] = card_path
    return out


async def audit_one_image(
    name: str,
    asset_type: str,
    path: Path,
    tiers: str,
    vlm_args: dict,
    semaphore: asyncio.Semaphore
) -> AuditItem:
    """Audit a single image through Tier 1 and optionally Tier 2."""
    item = AuditItem(name=name, asset=asset_type, path=str(path))

    # Tier 1.
    if asset_type == "icon":
        tier1 = analyze_icon(path)
    else:
        tier1 = analyze_card(path)
    item.tier1_defects = tier1.defects
    item.verdict = tier1.verdict()

    # Tier 2 (only if no Tier 1 blocker and Tier 2 requested).
    if tiers in ("2", "both") and tier1.verdict() != "reject":
        async with semaphore:
            result = await vision_review(path, name, asset_type, **vlm_args)
            if result:
                item.tier2_defects = result.defects
                item.tier2_overall = result.overall
                item.tier2_note = result.note
                # Tier 2 verdict overrides Tier 1 if it's worse.
                tier2_sev = result.overall
                if tier2_sev == "reject":
                    item.verdict = "reject"
                elif tier2_sev == "revise" and item.verdict != "reject":
                    item.verdict = "revise"

    return item


async def audit_all(
    assets: dict[str, Path],
    tiers: str,
    vlm_args: dict,
    concurrency: int,
    limit: Optional[int] = None
) -> list[AuditItem]:
    """Run Tier 1 + Tier 2 on all assets (concurrent)."""
    semaphore = asyncio.Semaphore(concurrency)
    items = list(assets.items())
    if limit:
        items = items[:limit]

    tasks = []
    for key, path in items:
        name, asset_type = key.split(":")
        tasks.append(audit_one_image(name, asset_type, path, tiers, vlm_args, semaphore))

    return await asyncio.gather(*tasks)


# ─── REPORTING ────────────────────────────────────────────────────────────────

def write_reports(items: list[AuditItem], out_dir: Path) -> None:
    """Write report.json, report.md, and regen.json."""
    out_dir.mkdir(parents=True, exist_ok=True)

    # Count verdicts.
    counts = {"pass": 0, "revise": 0, "reject": 0, "error": 0}
    for item in items:
        counts[item.verdict] = counts.get(item.verdict, 0) + 1

    # Identify images needing regeneration.
    regen_icons = [item.name for item in items if item.asset == "icon" and item.verdict in ("revise", "reject")]
    regen_cards = [item.name for item in items if item.asset == "card" and item.verdict in ("revise", "reject")]

    # Write report.json.
    report_json = {
        "timestamp": datetime.now().isoformat(),
        "counts": counts,
        "by_asset": {
            "icon": sum(1 for i in items if i.asset == "icon"),
            "card": sum(1 for i in items if i.asset == "card"),
        },
        "items": [
            {
                "name": item.name,
                "asset": item.asset,
                "path": item.path,
                "tier1_defects": [asdict(d) for d in item.tier1_defects],
                "tier2_defects": [asdict(d) for d in item.tier2_defects],
                "tier2_overall": item.tier2_overall,
                "tier2_note": item.tier2_note,
                "verdict": item.verdict,
            }
            for item in items
        ]
    }
    (out_dir / "report.json").write_text(json.dumps(report_json, indent=2), encoding="utf-8")

    # Write regen.json.
    regen_json = {"icon": regen_icons, "card": regen_cards}
    (out_dir / "regen.json").write_text(json.dumps(regen_json, indent=2), encoding="utf-8")

    # Write report.md.
    lines = [
        "# Image Audit Report",
        "",
        f"**Timestamp:** {datetime.now().isoformat()}",
        "",
        "## Summary",
        "",
        f"- **Pass:** {counts['pass']}"
        f"- **Revise:** {counts['revise']}"
        f"- **Reject:** {counts['reject']}"
        f"- **Error:** {counts['error']}"
        "",
    ]

    if counts["revise"] + counts["reject"] > 0:
        lines.extend(["## Non-Passing Items", "", "| Name | Asset | Verdict | Defects |", "|---|---|---|---|"])
        for item in sorted(items, key=lambda x: (-_SEV_RANK.get(_highest_severity(x), 0), x.name)):
            if item.verdict != "pass":
                tier1_desc = "; ".join(d.description for d in item.tier1_defects) if item.tier1_defects else "–"
                defects = tier1_desc
                if item.tier2_defects:
                    tier2_desc = "; ".join(d.description for d in item.tier2_defects)
                    defects = f"{tier1_desc} | {tier2_desc}" if tier1_desc != "–" else tier2_desc
                lines.append(f"| {item.name} | {item.asset} | {item.verdict} | {defects} |")
    else:
        lines.append("No issues found. ✅")

    lines.extend(["", "## Regeneration List", ""])
    if regen_icons or regen_cards:
        if regen_icons:
            lines.append(f"**Icons to regenerate:** {', '.join(regen_icons)}")
        if regen_cards:
            lines.append(f"**Cards to regenerate:** {', '.join(regen_cards)}")
    else:
        lines.append("No regeneration needed.")

    (out_dir / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def _highest_severity(item: AuditItem) -> str:
    """Return highest severity from Tier 1 + Tier 2 defects."""
    all_defects = item.tier1_defects + item.tier2_defects
    if not all_defects:
        return "pass"
    return max(all_defects, key=lambda d: _SEV_RANK.get(d.severity, 0)).severity


def main() -> None:
    ap = argparse.ArgumentParser(
        description="Adversarial two-tier audit of R1 app icons and card art.",
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--asset", choices=["icon", "card", "both"], default="both",
                    help="Asset type(s) to audit")
    ap.add_argument("--tier", choices=["1", "2", "both"], default="both",
                    help="Audit tier(s)")
    ap.add_argument("--limit", type=int, default=None,
                    help="Limit to first N assets")
    ap.add_argument("--apps", type=str, default="",
                    help="Comma-separated app names to audit (default: all)")
    ap.add_argument("--provider", choices=["local", "anthropic"], default="local",
                    help="Vision provider for Tier 2")
    ap.add_argument("--base-url", default="http://127.0.0.1:1234/v1",
                    help="OpenAI-compatible base URL for --provider local")
    ap.add_argument("--model", default=None,
                    help="Model ID (defaults: claude-opus-4-8 for anthropic, qwen-vl for local)")
    ap.add_argument("--concurrency", type=int, default=4,
                    help="Concurrent Tier 2 requests")
    ap.add_argument("--timeout", type=int, default=120,
                    help="Vision request timeout (seconds)")
    ap.add_argument("--out", default=str(REPO_ROOT / "audit"),
                    help="Output directory for reports")

    args = ap.parse_args()

    # Set default model based on provider.
    model = args.model
    if model is None:
        model = "claude-opus-4-8" if args.provider == "anthropic" else "Qwen2.5-VL-72B-Instruct"

    # Parse app filter.
    apps_filter = None
    if args.apps:
        apps_filter = [a.strip() for a in args.apps.split(",")]

    # Enumerate assets.
    assets = enumerate_assets(args.asset, apps_filter)
    if not assets:
        print("ERROR: No matching assets found.")
        sys.exit(1)

    print("=" * 70)
    print("  R1 App Icons & Card Art — Adversarial Two-Tier Audit")
    print("=" * 70)
    print(f"Scanning: {args.asset} | {len(assets)} asset(s)")
    print(f"Tier(s): {args.tier} | Provider: {args.provider} | Model: {model}")
    if args.limit:
        print(f"Limit: {args.limit}")
    print()

    # Prepare VLM args for Tier 2.
    vlm_args = {
        "model": model,
        "provider": args.provider,
        "base_url": args.base_url,
    }

    # Run async audit loop.
    items = asyncio.run(audit_all(assets, args.tier, vlm_args, args.concurrency, args.limit))

    # Write reports.
    write_reports(items, Path(args.out))

    # Print summary.
    print("=" * 70)
    pass_count = sum(1 for i in items if i.verdict == "pass")
    revise_count = sum(1 for i in items if i.verdict == "revise")
    reject_count = sum(1 for i in items if i.verdict == "reject")
    error_count = sum(1 for i in items if i.verdict == "error")

    print(f"RESULTS: {pass_count} pass | {revise_count} revise | {reject_count} reject | {error_count} error")

    regen_icons = [i.name for i in items if i.asset == "icon" and i.verdict in ("revise", "reject")]
    regen_cards = [i.name for i in items if i.asset == "card" and i.verdict in ("revise", "reject")]
    regen_total = len(regen_icons) + len(regen_cards)

    if regen_total > 0:
        print(f"TO REGENERATE: {regen_total} asset(s)")
        if regen_icons:
            print(f"  Icons: {', '.join(regen_icons)}")
        if regen_cards:
            print(f"  Cards: {', '.join(regen_cards)}")
    else:
        print("All assets pass QA ✅")

    print(f"Reports: {Path(args.out).resolve()}")
    print("=" * 70)

    # Exit code: non-zero if any rejects.
    sys.exit(1 if reject_count > 0 else 0)


if __name__ == "__main__":
    main()
