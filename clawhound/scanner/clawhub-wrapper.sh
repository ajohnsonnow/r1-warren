#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# clawhub — ClawHound-wrapped clawhub command
#
# Drop this in ~/bin/clawhub (or /usr/local/bin/clawhub on Mac/Linux) and make
# it executable. It transparently wraps the real clawhub CLI, intercepts all
# install/sync/update commands, and runs ClawHound scan before any skill lands
# on disk.
#
# On Windows (Git Bash / WSL): place in ~/bin/clawhub
# On Mac/Linux: place in /usr/local/bin/clawhub
#
# Install:
#   cp clawhub-wrapper.sh ~/bin/clawhub
#   chmod +x ~/bin/clawhub
#   echo 'export PATH="$HOME/bin:$PATH"' >> ~/.zshrc
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ─── CONFIG ────────────────────────────────────────────────────────────────
CLAWHOUND_SCANNER="${CLAWHOUND_SCANNER:-$HOME/.clawhound/clawhound-scan.js}"
CLAWHOUND_LOG="${CLAWHOUND_LOG:-$HOME/.clawhound/scan.log}"
CLAWHOUND_BLOCK_ON_WARN="${CLAWHOUND_BLOCK_ON_WARN:-0}"
CLAWHOUND_NOTIFY_R1="${CLAWHOUND_NOTIFY_R1:-1}"

RED='\033[0;31m'; YELLOW='\033[0;33m'; GREEN='\033[0;32m'
CYAN='\033[0;36m'; BOLD='\033[1m'; DIM='\033[2m'; RESET='\033[0m'

# ─── FIND REAL CLAWHUB ─────────────────────────────────────────────────────
THIS_SCRIPT="$(readlink -f "${BASH_SOURCE[0]}")"
REAL_CLAWHUB=""
IFS=: read -ra PATH_DIRS <<< "$PATH"
for dir in "${PATH_DIRS[@]}"; do
  candidate="$dir/clawhub"
  if [[ -f "$candidate" && "$candidate" != "$THIS_SCRIPT" ]]; then
    REAL_CLAWHUB="$candidate"; break
  fi
done

if [[ -z "$REAL_CLAWHUB" ]]; then
  REAL_CLAWHUB="$(npm root -g 2>/dev/null)/clawhub/bin/clawhub" || true
  [[ ! -f "$REAL_CLAWHUB" ]] && REAL_CLAWHUB=""
fi

if [[ -z "$REAL_CLAWHUB" ]]; then
  echo -e "${RED}ClawHound: cannot locate the real clawhub binary.${RESET}" >&2
  exit 1
fi

# ─── PASS THROUGH NON-INSTALL COMMANDS ─────────────────────────────────────
SUBCOMMAND="${1:-}"
IS_INSTALL=0
for cmd in install sync update upgrade; do
  [[ "$SUBCOMMAND" == "$cmd" ]] && IS_INSTALL=1 && break
done
[[ "$IS_INSTALL" -eq 0 ]] && exec "$REAL_CLAWHUB" "$@"

# ─── HELPERS ───────────────────────────────────────────────────────────────
timestamp() { date '+%Y-%m-%d %H:%M:%S'; }
log() { echo "[$(timestamp)] $*" >> "$CLAWHOUND_LOG" 2>/dev/null || true; }

notify_r1() {
  local skill="$1" verd="$2" count="$3"
  local status_file="$HOME/.clawhound/r1_status.json"
  node -e "
    const fs=require('fs'),p='$status_file';
    let d={scans:[]};try{d=JSON.parse(fs.readFileSync(p,'utf8'));}catch(_){}
    d.scans.unshift({ts:new Date().toISOString(),skill:'$skill',verdict:'$verd',findings:$count});
    if(d.scans.length>50)d.scans=d.scans.slice(0,50);
    d.lastScan=new Date().toISOString();d.lastVerdict='$verd';
    fs.mkdirSync(require('path').dirname(p),{recursive:true});
    fs.writeFileSync(p,JSON.stringify(d,null,2));
  " 2>/dev/null || true
}

scan_skill_dir() {
  local skill_dir="$1"
  local slug; slug="$(basename "$skill_dir")"

  if [[ ! -f "$CLAWHOUND_SCANNER" ]]; then
    echo -e "${YELLOW}⚠  ClawHound scanner not found at $CLAWHOUND_SCANNER — skipping${RESET}" >&2
    return 0
  fi

  echo -e "\n${BOLD}🐾 ClawHound pre-install scan: ${CYAN}${slug}${RESET}"

  local json_out
  json_out=$(node "$CLAWHOUND_SCANNER" "$skill_dir" --json 2>&1) || true

  local scan_verdict
  scan_verdict=$(echo "$json_out" | node -e "
    let d='';process.stdin.on('data',c=>d+=c);
    process.stdin.on('end',()=>{try{console.log(JSON.parse(d).verdict||'ERROR');}catch(e){console.log('ERROR');}});
  " 2>/dev/null || echo "ERROR")

  local finding_count
  finding_count=$(echo "$json_out" | node -e "
    let d='';process.stdin.on('data',c=>d+=c);
    process.stdin.on('end',()=>{try{console.log((JSON.parse(d).findings||[]).length);}catch(e){console.log(0);}});
  " 2>/dev/null || echo "0")

  log "scan skill=$slug verdict=$scan_verdict findings=$finding_count"
  node "$CLAWHOUND_SCANNER" "$skill_dir" 2>/dev/null || true

  [[ "$CLAWHOUND_NOTIFY_R1" == "1" ]] && notify_r1 "$slug" "$scan_verdict" "$finding_count" || true

  case "$scan_verdict" in
    PASS)
      echo -e "${GREEN}  ✓ ClawHound: PASS — proceeding.${RESET}\n"; return 0 ;;
    REVIEW)
      echo -e "${CYAN}  ℹ  ClawHound: REVIEW — $finding_count medium finding(s). Proceeding.${RESET}\n"; return 0 ;;
    WARN)
      echo -e "\n${YELLOW}${BOLD}  ⚠  ClawHound: WARN — HIGH severity findings.${RESET}"
      if [[ "$CLAWHOUND_BLOCK_ON_WARN" == "1" ]]; then
        echo -e "${YELLOW}  Install BLOCKED (CLAWHOUND_BLOCK_ON_WARN=1).${RESET}\n"; return 1
      fi
      echo -ne "${YELLOW}  Continue anyway? [y/N] ${RESET}"
      read -r confirm; [[ "$confirm" =~ ^[Yy]$ ]] || return 1; return 0 ;;
    BLOCK)
      echo -e "\n${RED}${BOLD}  ✗  ClawHound: BLOCK — CRITICAL malicious patterns detected.${RESET}"
      echo -e "${RED}  This skill has NOT been installed.${RESET}\n"
      log "BLOCKED install of $slug"; return 1 ;;
    *)
      echo -e "${YELLOW}  ⚠  ClawHound scan error — proceeding.${RESET}\n"; return 0 ;;
  esac
}

# ─── MAIN INSTALL FLOW ─────────────────────────────────────────────────────
SKILL_SLUGS=()
for arg in "${@:2}"; do [[ "$arg" != --* ]] && SKILL_SLUGS+=("$arg"); done

BLOCKED=()

if [[ "${#SKILL_SLUGS[@]}" -gt 0 && "$SUBCOMMAND" == "install" ]]; then
  for slug in "${SKILL_SLUGS[@]}"; do
    TMPDIR_SKILL="$(mktemp -d)"
    trap "rm -rf '$TMPDIR_SKILL'" EXIT

    # Try to pre-download for scanning, fall back to scan-after-install
    if "$REAL_CLAWHUB" install "$slug" --dir "$TMPDIR_SKILL" --no-activate 2>/dev/null || \
       "$REAL_CLAWHUB" install "$slug" --dest "$TMPDIR_SKILL" 2>/dev/null; then
      if scan_skill_dir "$TMPDIR_SKILL"; then
        echo -e "${DIM}  Installing ${slug}…${RESET}"
        "$REAL_CLAWHUB" install "$slug" "${@:2}"
      else
        BLOCKED+=("$slug")
      fi
    else
      # Fallback: install then scan, uninstall if blocked
      "$REAL_CLAWHUB" install "$slug" "${@:2}"
      INSTALLED_DIR="$HOME/.openclaw/skills/$slug"
      if ! scan_skill_dir "$INSTALLED_DIR"; then
        echo -e "${RED}  Removing ${slug} due to ClawHound block.${RESET}"
        "$REAL_CLAWHUB" uninstall "$slug" 2>/dev/null || rm -rf "$INSTALLED_DIR"
        BLOCKED+=("$slug")
      fi
    fi

    rm -rf "$TMPDIR_SKILL"; trap - EXIT
  done

elif [[ "$SUBCOMMAND" == "sync" || "$SUBCOMMAND" == "update" || "$SUBCOMMAND" == "upgrade" ]]; then
  "$REAL_CLAWHUB" "$@"
  echo -e "\n${BOLD}🐾 ClawHound: scanning updated skills…${RESET}"
  SKILLS_DIR="$HOME/.openclaw/skills"
  [[ -d "$SKILLS_DIR" ]] && for d in "$SKILLS_DIR"/*/; do
    scan_skill_dir "$d" || BLOCKED+=("$(basename "$d")")
  done
else
  exec "$REAL_CLAWHUB" "$@"
fi

if [[ "${#BLOCKED[@]}" -gt 0 ]]; then
  echo -e "\n${RED}${BOLD}ClawHound blocked ${#BLOCKED[@]} skill(s):${RESET}"
  for s in "${BLOCKED[@]}"; do echo -e "  ${RED}✗ $s${RESET}"; done
  echo ""; exit 1
fi

exit 0
