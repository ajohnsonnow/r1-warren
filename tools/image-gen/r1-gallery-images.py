"""
r1-gallery-images.py — HiDream I1 Full image generator for The Warren gallery.

Adapted from E:\VS_Studio\aislop-fables\scripts\generate_images.py.

Generates 512×512 card-thumbnail images for each app in the warren-apps.js registry.
Style: warm "cozy underground rabbit warren" — earthy browns, amber lantern light,
roots and earth walls, illustrated creatures doing app-specific activities.

Requirements (identical to aislop-fables):
  - ComfyUI running at http://127.0.0.1:8188 (or --port override)
  - HiDream I1 Full FP8 + all 4 CLIP encoders + FLUX VAE + RealESRGAN x4

Output: e:\\VS_Studio\\rabbit-r1-skillz\\assets\\images\\{slug}.png

Usage:
  python r1-gallery-images.py                      # generate all missing
  python r1-gallery-images.py --slug snake-r1      # one app
  python r1-gallery-images.py --regen              # force-regenerate all
  python r1-gallery-images.py --dry-run            # print prompts only
  python r1-gallery-images.py --skip-upscale       # 512×512, no 2048×2048
"""

import argparse
import hashlib
import json
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

# ── Paths ─────────────────────────────────────────────────────────────────────
REPO_ROOT    = Path(__file__).resolve().parents[2]
OUTPUT_DIR   = REPO_ROOT / "assets" / "images"
COMFYUI_URL  = "http://127.0.0.1:8188"

# ── Warren aesthetic prompt templates ─────────────────────────────────────────
WARREN_PREFIX = (
    "Digital illustration, cozy underground rabbit warren aesthetic, "
    "warm amber candlelight and lantern glow, earthy brown and sienna tones, "
    "richly detailed roots and packed earth walls, small creature protagonist, "
    "storybook illustration style, soft painterly lighting, "
    "warm and inviting underground den atmosphere, "
)

WARREN_SUFFIX = (
    ", underground burrow setting, twisted roots framing the scene, "
    "warm glowing light source, detailed earthen textures, "
    "cozy fantasy art, children\'s book illustration quality, "
    "rich amber and brown color palette, no text, no watermark"
)

WARREN_NEGATIVE = (
    "photorealistic, harsh cold lighting, outdoor daytime scene, "
    "overexposed, blurry, watermark, text overlay, signature, logo, "
    "modern digital art, neon colors, anime style, cartoon flat art, "
    "ugly, low quality, JPEG artifacts, deformed, extra limbs"
)

# ── Per-app image prompts ─────────────────────────────────────────────────────
# Each value describes what the creature is DOING in the warren.
APP_PROMPTS = {
    "snake-r1":             "a rabbit playing an old glowing crystal ball that shows a snake winding through tunnels, mesmerized glow on its face",
    "tetris-r1":            "a clever rabbit stacking glowing colored stone blocks in a chamber, blocks fitting perfectly together like a puzzle",
    "asteroids-r1":         "a rabbit pilot in a tiny stone ship navigating through a cave of floating boulders, determined expression",
    "2048-r1":              "a rabbit arranging numbered golden tiles on a carved stone tablet, concentrating deeply in lantern light",
    "minesweeper-r1":       "a cautious rabbit using a tiny pickaxe to carefully tap numbered stones in a mine tunnel, bomb symbols visible",
    "minesweep-r1":         "a cautious rabbit using a tiny pickaxe to carefully tap numbered stones in a mine tunnel, bomb symbols visible",
    "flappy-r1":            "a small rabbit with tiny wings flapping between hanging stalactites in a cave tunnel, focused and determined",
    "checkers-r1":          "two rabbits playing checkers on a carved wooden board in a cozy lantern-lit den, strategy in their eyes",
    "battleship-r1":        "a rabbit admiral commanding tiny stone ships on a watery underground lake, tactical map on stone slab",
    "dodger-r1":            "a nimble rabbit sprinting and leaping over falling acorns and pebbles in a narrow tunnel, blur of motion",
    "frogger-r1":           "a little rabbit frog jumping across floating lily pads over an underground stream, mid-leap in amber light",
    "missile-command-r1":   "a rabbit operating a crossbow defense tower watching for incoming glowing projectiles, heroic pose",
    "lunar-lander-r1":      "a rabbit astronaut in a tiny acorn-cap spacecraft descending carefully to a glowing mushroom landing pad underground",
    "infinite-runner-r1":   "a rabbit running at full speed through an endless earthen tunnel, speed lines around it, determined grin",
    "r1-rogue-cards":       "a rabbit wizard examining glowing playing cards by candlelight in a dungeon chamber, magical runes floating",
    "rabbitemon":           "a young rabbit trainer holding a glowing badge watching two small furry creatures face off in an underground arena",
    "burrow-knight":        "a rabbit in tiny armour with a grass-blade sword standing before a dark dungeon doorway, lantern in hand",
    "warren-keep":          "a rabbit architect surveying an elaborate underground fortress with tiny walls, towers, and tunnels on a parchment map",
    "puzzle-block-rotation":"a rabbit rotating glowing geometric blocks on a stone pedestal trying to fit them together perfectly",
    "puzzle-pipe-connect":  "a rabbit plumber connecting clay pipe segments underground following a carved diagram on the earth wall",
    "puzzle-slider-shift":  "a rabbit sliding numbered tile panels on a stone grid board, focused concentration in warm light",
    "memory-match-r1":      "a rabbit flipping over stone tiles with carved symbols trying to find matching pairs in a memory game",
    "emoji-memory-game":    "a rabbit lifting glowing tiles with cheerful little faces carved on them in a warm-lit burrow chamber",
    "tilt-maze":            "a small rabbit watching a marble roll through a carved labyrinth on a tilting wooden board, mouth agape",
    "tilt-dodge":           "a rabbit in a defensive crouch surrounded by a swirl of incoming acorns, reacting with pure instinct",
    "sudoku-daily":         "a rabbit scholar filling in numbers on a parchment grid by candlelight with a quill pen, morning tea beside it",
    "whack-a-mole-r1":      "a rabbit holding a soft mallet poised over a field of holes, a mole peeking up in the background",
    "tower-stacker-r1":     "a rabbit carefully placing a wobbling block on a tall teetering tower, holding its breath",
    "dice-blackjack-duo":   "a rabbit dealer rolling giant dice over a green felt card table in a dimly lit underground casino",
    "balance-beam":         "a rabbit philosopher placing tiny brass weights on a finely balanced wooden scale in a research burrow",
    "dice-tower":           "a rabbit tabletop gamer shaking a tall carved wooden tower, colorful polyhedral dice tumbling out below",
    "pomodoro-r1":          "a rabbit scholar at a carved wooden desk with an hourglass timer, stacks of scrolls, working by warm candlelight",
    "typing-speed-test":    "a rabbit typist at a tiny stone typewriter surrounded by crumpled parchment sheets, racing against a sandglass",
    "life-log":             "a rabbit writing in a small leather journal by candlelight, a quill in hand, thoughtful expression",
    "habit-scientist":      "a rabbit scientist marking checkboxes on a long parchment scroll chart with a pen, streak counter visible",
    "mood-predictor":       "a rabbit therapist with a feeling chart on the earth wall, pointing to different expressions, warm den setting",
    "time-capsule":         "a rabbit sealing a carved wooden box and burying it in the earth floor, stars engraved on the lid",
    "survival-kit":         "a prepared rabbit with a backpack and lantern consulting an emergency checklist posted on the burrow wall",
    "emergency-card":       "a rabbit first responder reading important information from a glowing card, underground clinic setting",
    "motion-painter":       "a rabbit artist with paint-dipped paws dancing freely, colorful swirls radiating from its movements on a canvas",
    "color-quest":          "a rabbit painter mixing pigments at a wooden palette, jars of earthy and jewel-tone colors lined up neatly",
    "ambient-oracle":       "a mystical rabbit elder sitting before swirling luminescent smoke in a cave shrine, ancient wisdom in its eyes",
    "pitch-perfect":        "a rabbit musician singing to a tuning fork, musical notes floating visibly in the warm amber air around it",
    "riddle-master-r1":     "a rabbit scholar with a long beard reading from a book of riddles by torchlight, a thinking expression",
    "game-bridge":          "two rabbits on either side of a glowing bridge made of playing cards, a magical interface between worlds",
    "minesweep-r1":         "a rabbit miner with a headlamp carefully probing a wall covered in numbered stones, flag markers planted nearby",
}

# Directories at repo root that are NOT apps
NON_APP_DIRS = {
    'node_modules', '.git', '.vscode', 'tools', 'backend', 'docs', 'shared',
    'gallery-index', 'admin', 'assets', 'memory', '.github', 'clawhound',
    'r1-launcher', '.claude', 'app-template', 'game-bridge',
}

def discover_apps(repo_root: Path) -> list[str]:
    """Return sorted list of all app slugs (dirs with index.html, not in NON_APP_DIRS)."""
    slugs = []
    for entry in sorted(repo_root.iterdir()):
        if (entry.is_dir()
                and not entry.name.startswith('.')
                and entry.name not in NON_APP_DIRS
                and (entry / 'index.html').exists()):
            slugs.append(entry.name)
    return slugs

def auto_prompt(slug: str) -> str:
    """Generate a warren-style prompt from a slug for apps without a hand-crafted entry."""
    name = re.sub(r'-r1$', '', slug)   # strip -r1 suffix
    name = name.replace('-', ' ').strip()
    return (
        f"a skilled rabbit enthusiast enjoying {name} activities "
        f"in a cozy underground burrow, warm amber candlelight glow"
    )

# ── Deterministic seed ────────────────────────────────────────────────────────
def deterministic_seed(slug: str) -> int:
    return int(hashlib.sha256(slug.encode()).hexdigest()[:8], 16) % (2 ** 31)

# ── Prompt builders ───────────────────────────────────────────────────────────
def build_prompt(slug: str) -> str:
    subject = APP_PROMPTS.get(slug) or auto_prompt(slug)
    return WARREN_PREFIX + subject + WARREN_SUFFIX

# ── ComfyUI helpers ───────────────────────────────────────────────────────────
def comfyui_is_running(base_url: str) -> bool:
    try:
        urllib.request.urlopen(f"{base_url}/system_stats", timeout=3)
        return True
    except Exception:
        return False

def launch_comfyui_if_needed(base_url: str) -> None:
    if comfyui_is_running(base_url):
        print("[ComfyUI] Already running.")
        return
    print("[ComfyUI] Not detected — attempting to launch...")
    comfy_path = Path(r"E:\AI\ComfyUI\run_nvidia_gpu.bat")
    if comfy_path.exists():
        subprocess.Popen(str(comfy_path), shell=True)
    else:
        print(f"[ComfyUI] Could not find launcher at {comfy_path}")
        print("[ComfyUI] Please start ComfyUI manually, then rerun this script.")
        sys.exit(1)
    print("[ComfyUI] Waiting for startup (up to 5 minutes for HiDream to load)...")
    for _ in range(60):
        time.sleep(5)
        if comfyui_is_running(base_url):
            print("[ComfyUI] Ready.")
            return
    print("[ComfyUI] Timed out waiting for ComfyUI. Exiting.")
    sys.exit(1)

def build_workflow(prompt: str, negative: str, seed: int, width: int, height: int, upscale: bool) -> dict:
    """Build the ComfyUI workflow JSON for HiDream I1 Full generation."""
    workflow = {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {"unet_name": "hidream_i1_full_fp8.safetensors", "weight_dtype": "fp8_e4m3fn"},
        },
        "2": {
            "class_type": "QuadrupleCLIPLoader",
            "inputs": {
                "clip_name1": "clip_l_hidream.safetensors",
                "clip_name2": "clip_g_hidream.safetensors",
                "clip_name3": "t5xxl_fp8_e4m3fn_scaled.safetensors",
                "clip_name4": "llama_3.1_8b_instruct_fp8_scaled.safetensors",
            },
        },
        "3": {
            "class_type": "VAELoader",
            "inputs": {"vae_name": "ae.safetensors"},
        },
        "4": {
            "class_type": "EmptySD3LatentImage",
            "inputs": {"width": width, "height": height, "batch_size": 1},
        },
        "5": {
            "class_type": "ModelSamplingSD3",
            "inputs": {"model": ["1", 0], "shift": 3.0},
        },
        "6": {
            "class_type": "CLIPTextEncode",
            "inputs": {"clip": ["2", 0], "text": prompt},
        },
        "7": {
            "class_type": "CLIPTextEncode",
            "inputs": {"clip": ["2", 0], "text": negative},
        },
        "8": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["5", 0],
                "positive": ["6", 0],
                "negative": ["7", 0],
                "latent_image": ["4", 0],
                "seed": seed,
                "steps": 50,
                "cfg": 5.0,
                "sampler_name": "uni_pc",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "9": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["8", 0], "vae": ["3", 0]},
        },
    }
    if upscale:
        workflow["10"] = {
            "class_type": "UpscaleModelLoader",
            "inputs": {"model_name": "RealESRGAN_x4.pth"},
        }
        workflow["11"] = {
            "class_type": "ImageUpscaleWithModel",
            "inputs": {"upscale_model": ["10", 0], "image": ["9", 0]},
        }
        workflow["12"] = {
            "class_type": "SaveImage",
            "inputs": {"images": ["11", 0], "filename_prefix": "warren_gallery"},
        }
    else:
        workflow["10"] = {
            "class_type": "SaveImage",
            "inputs": {"images": ["9", 0], "filename_prefix": "warren_gallery"},
        }
    return workflow

def queue_prompt(workflow: dict, base_url: str) -> str:
    payload = json.dumps({"prompt": workflow}).encode()
    req = urllib.request.Request(
        f"{base_url}/prompt",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        result = json.loads(resp.read())
    return result["prompt_id"]

def wait_for_completion(prompt_id: str, base_url: str, timeout_s: int = 600) -> list[str]:
    """Poll /history until the prompt completes; return list of output image filenames."""
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        time.sleep(5)
        try:
            with urllib.request.urlopen(f"{base_url}/history/{prompt_id}", timeout=10) as resp:
                history = json.loads(resp.read())
        except Exception:
            continue
        if prompt_id not in history:
            continue
        entry = history[prompt_id]
        if "outputs" not in entry:
            continue
        filenames = []
        for node_output in entry["outputs"].values():
            for img in node_output.get("images", []):
                filenames.append(img["filename"])
        if filenames:
            return filenames
    raise TimeoutError(f"Prompt {prompt_id} did not complete within {timeout_s}s")

def fetch_image(filename: str, base_url: str) -> bytes:
    url = f"{base_url}/view?filename={filename}&type=output"
    with urllib.request.urlopen(url, timeout=30) as resp:
        return resp.read()

def qa_image(data: bytes, slug: str, min_dim: int = 400) -> bool:
    """Basic quality gate: size, PNG signature, dimensions."""
    if len(data) < 2000:
        print(f"  [QA FAIL] {slug}: file too small ({len(data)} bytes)")
        return False
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        print(f"  [QA FAIL] {slug}: not a valid PNG")
        return False
    try:
        from PIL import Image
        import io
        img = Image.open(io.BytesIO(data))
        img.load()
        if img.width < min_dim or img.height < min_dim:
            print(f"  [QA FAIL] {slug}: dimensions {img.width}×{img.height} < {min_dim}")
            return False
        # Luma range check: catch blank/uniform images
        gray = img.convert("L")
        px = list(gray.getdata())
        if max(px) - min(px) < 24:
            print(f"  [QA FAIL] {slug}: luma range too narrow (likely blank)")
            return False
    except ImportError:
        pass  # Pillow not installed — skip pixel-level checks
    return True

# ── Main ──────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Generate warren gallery app images via HiDream I1 Full")
    parser.add_argument("--slug",         help="Comma-separated app slug(s) to generate")
    parser.add_argument("--regen",        action="store_true", help="Regenerate even if image exists")
    parser.add_argument("--dry-run",      action="store_true", help="Print prompts without generating")
    parser.add_argument("--skip-upscale", action="store_true", help="Skip RealESRGAN upscale (512×512 output)")
    parser.add_argument("--port",         type=int, default=8188, help="ComfyUI port (default: 8188)")
    args = parser.parse_args()

    base_url = f"http://127.0.0.1:{args.port}"
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Build slug list
    if args.slug:
        slugs = [s.strip() for s in args.slug.split(",") if s.strip()]
    else:
        slugs = discover_apps(REPO_ROOT)

    print(f"[Warren] Target: {len(slugs)} app image(s) → {OUTPUT_DIR}")

    if args.dry_run:
        for slug in slugs:
            prompt = build_prompt(slug)
            seed = deterministic_seed(slug)
            print(f"\n{'─'*60}")
            print(f"Slug:   {slug}")
            print(f"Seed:   {seed}")
            print(f"Prompt: {prompt}")
        return

    launch_comfyui_if_needed(base_url)

    generated = skipped = failed = 0
    for i, slug in enumerate(slugs, 1):
        out_path = OUTPUT_DIR / f"{slug}.png"
        if out_path.exists() and not args.regen:
            print(f"[{i}/{len(slugs)}] {slug}: exists, skipping")
            skipped += 1
            continue

        prompt   = build_prompt(slug)
        seed     = deterministic_seed(slug)
        width    = height = 512
        upscale  = not args.skip_upscale

        print(f"[{i}/{len(slugs)}] {slug}: queuing (seed={seed}) ...")

        try:
            workflow  = build_workflow(prompt, WARREN_NEGATIVE, seed, width, height, upscale)
            pid       = queue_prompt(workflow, base_url)
            filenames = wait_for_completion(pid, base_url)
            img_data  = fetch_image(filenames[0], base_url)
        except Exception as exc:
            print(f"  [ERROR] {slug}: {exc}")
            failed += 1
            continue

        if not qa_image(img_data, slug):
            failed += 1
            continue

        out_path.write_bytes(img_data)
        size_kb = len(img_data) // 1024
        print(f"  ✓ saved {out_path.name} ({size_kb} KB)")
        generated += 1

    print(f"\n[Warren] Done — generated: {generated}, skipped: {skipped}, failed: {failed}")

if __name__ == "__main__":
    main()
