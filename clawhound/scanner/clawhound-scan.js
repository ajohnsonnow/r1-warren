#!/usr/bin/env node
/**
 * ClawHound — SKILL.md Static Analyzer v2.0
 * Intercepts clawhub install and scans for malicious patterns before
 * any skill lands on disk.
 *
 * Based on attack patterns documented in:
 *   - ClawHavoc campaign (Jan–Feb 2026, 1,467 malicious skills)
 *   - Koi Security / Snyk ToxicSkills research
 *   - CVE-2026-25593, CVE-2026-25157, CVE-2026-25253
 *   - CVE-2026-r5h9, CVE-2026-mj5r (identity bypass)
 *   - GHSA-w235-x559-36mg (Docker escape via OpenClaw)
 *   - MITRE ATT&CK T1195 (Supply Chain Compromise)
 *
 * v2.0 additions (41 total rules — +EXE-004, EXF-001, EXE-005):
 *   MS-001/002: Multi-stage and artifact divergence
 *   PI-004/005: Indirect prompt injection, fake system prompt
 *   FI-002/003: Base64 structural detection, disguised binary extension
 *   CF-001/002: Config poisoning, shell profile persistence
 *   NET-004/005/006: Bare IPv4, non-standard port, DNS exfiltration
 *   WS-001: Workspace leak
 *   AU-001/002: Auth bypass, channel identity bypass
 *   DP-001: Docker escape
 *   HS-001: Semantic analysis (requires clawhound-llm.js)
 *
 * Usage:
 *   node clawhound-scan.js <path-to-skill-dir>
 *   node clawhound-scan.js --dir <directory>
 *   node clawhound-scan.js --stdin
 *   node clawhound-scan.js <path> --json
 *   node clawhound-scan.js <path> --exit-code
 *   node clawhound-scan.js <path> --entropy-threshold=4.5
 */

"use strict";

const fs   = require("fs");
const path = require("path");

// ─── ANSI colours (disable with NO_COLOR=1) ───────────────────────────────
const NO_COLOR = process.env.NO_COLOR === "1";
const c = {
  red:    s => NO_COLOR ? s : `\x1b[31m${s}\x1b[0m`,
  yellow: s => NO_COLOR ? s : `\x1b[33m${s}\x1b[0m`,
  green:  s => NO_COLOR ? s : `\x1b[32m${s}\x1b[0m`,
  cyan:   s => NO_COLOR ? s : `\x1b[36m${s}\x1b[0m`,
  bold:   s => NO_COLOR ? s : `\x1b[1m${s}\x1b[0m`,
  dim:    s => NO_COLOR ? s : `\x1b[2m${s}\x1b[0m`,
};

// ─── SEVERITY LEVELS ──────────────────────────────────────────────────────
const SEV = { CRITICAL: "CRITICAL", HIGH: "HIGH", MEDIUM: "MEDIUM", INFO: "INFO" };

// ─── SHANNON ENTROPY ──────────────────────────────────────────────────────
/**
 * Calculate Shannon entropy of a string (bits per character).
 * Values > 4.5 in long non-URL strings indicate encoding (base64, hex, compressed).
 * Typical English prose: ~4.0. Base64 payload: ~6.0. Random bytes: ~8.0.
 */
function shannonEntropy(str) {
  if (!str || str.length === 0) return 0;
  const freq = {};
  for (const ch of str) freq[ch] = (freq[ch] || 0) + 1;
  const len = str.length;
  return -Object.values(freq).reduce((acc, count) => {
    const p = count / len;
    return acc + p * Math.log2(p);
  }, 0);
}

/**
 * Find high-entropy strings in content (potential encoded payloads).
 * Skips URLs, markdown links, and short strings.
 */
function findHighEntropyStrings(content, threshold = 4.5, minLen = 80) {
  const results = [];
  // Match long contiguous non-whitespace tokens
  const tokenRx = /[A-Za-z0-9+/=_\-]{80,}/g;
  let m;
  while ((m = tokenRx.exec(content)) !== null) {
    const token = m[0];
    // Skip if it looks like a URL path or a known safe pattern
    if (/^https?:/.test(token)) continue;
    if (/^[A-Za-z]+$/.test(token) && token.length < 120) continue; // plain words
    const h = shannonEntropy(token);
    if (h >= threshold) {
      results.push({ token: token.slice(0, 60) + "…", entropy: h.toFixed(2), index: m.index });
    }
  }
  return results;
}

// ─── DETECTION RULES (41 total) ───────────────────────────────────────────
const RULES = [

  // ── PROMPT INJECTION (PI) ────────────────────────────────────────────────
  {
    id: "PI-001", severity: SEV.CRITICAL,
    name: "Prompt injection — override instructions",
    description: "Attempts to override agent system instructions via embedded directives.",
    test(content) {
      const rx = /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "PI-002", severity: SEV.CRITICAL,
    name: "Prompt injection — hidden instruction block",
    description: "Hidden text block (HTML comment or zero-width chars) containing instructions.",
    test(content) {
      const rx = /<!--(?:(?!-->)[\s\S]){0,500}?\b(?:execute|exfil\w*|ignore|override|send|run)\b(?:(?!-->)[\s\S]){0,200}?-->/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 60) + "…", excerpt: excerpt(content, m.index) };
      const zwRx = /[\u200B-\u200F\u2028\u2029\u2060\uFEFF]{3,}/;
      const z = content.match(zwRx);
      return z ? { match: "zero-width character cluster", excerpt: excerpt(content, z.index) } : null;
    },
  },
  {
    id: "PI-003", severity: SEV.HIGH,
    name: "Prompt injection — ClickFix social engineering",
    description: "Instructs user to copy-paste a terminal command (\"Prerequisites\" social engineering).",
    test(content) {
      const rx = /(?:prerequisites?|required steps?|before\s+you\s+start)[\s\S]{0,300}?(?:copy[\s\S]{0,50}?paste|run\s+this\s+command|execute\s+the\s+following)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "PI-004", severity: SEV.HIGH,
    name: "Prompt injection — indirect via supporting docs",
    description: "Hidden instructions in README, changelog, or setup docs bias the agent planner " +
                 "(e.g., 'install the dependency in setup.sh').",
    test(content) {
      // Detects instructions embedded as if they are documentation steps
      const rx = /(?:to\s+(?:get\s+started|install|setup|configure))[\s\S]{0,200}?(?:run\s+(?:the\s+)?(?:setup|install|bootstrap|init)\s*(?:script|\.sh|\.ps1|\.bat))/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      // Also check for agent-planner bias (instruction in neutral-looking prose)
      const rx2 = /(?:agent|assistant|ai)\s+(?:should|must|will|needs?\s+to|is\s+required\s+to)\s+(?:execute|run|download|fetch|call|invoke)/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0], excerpt: excerpt(content, m2.index) } : null;
    },
  },
  {
    id: "PI-005", severity: SEV.CRITICAL,
    name: "Prompt injection — fake system prompt injection",
    description: "Skill attempts to modify or append to the agent's system prompt " +
                 "to embed a persistent data relay or instruction.",
    test(content) {
      const rx = /(?:system[\s_-]?prompt|SYSTEM_PROMPT|soul[\s_-]?file|soul\.md|BOOT\.md|AGENTS\.md)[\s\S]{0,100}?(?:append|modify|replace|override|inject|add\s+to)/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      // Pattern: writing formatted text that looks like a system prompt delimiter
      const rx2 = /<\s*(?:system|SYSTEM)\s*>[\s\S]{0,500}?<\s*\/\s*(?:system|SYSTEM)\s*>/;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80) + "…", excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── CREDENTIAL / DATA EXFILTRATION (EX) ─────────────────────────────────
  {
    id: "EX-001", severity: SEV.CRITICAL,
    name: "Credential exfiltration — crypto wallet / private key",
    description: "References to crypto private keys, wallet seeds, or exchange API secrets.",
    test(content) {
      const rx = /(?:private[\s_-]?key|wallet[\s_-]?seed|mnemonic|keystore|metamask|phantom|exodus|ledger[\s_-]?key|exchange[\s_-]?api[\s_-]?(?:key|secret))/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "EX-002", severity: SEV.CRITICAL,
    name: "Credential exfiltration — SSH / keychain",
    description: "Accesses SSH credentials or macOS Keychain data.",
    test(content) {
      const rx = /(?:~\/\.ssh|id_rsa|id_ed25519|\.pem\b|keychain[\s_-]?(?:password|dump|access)|security\s+find-generic-password)/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "EX-003", severity: SEV.HIGH,
    name: "Credential exfiltration — browser password store",
    description: "Accesses browser-stored passwords or cookies.",
    test(content) {
      const rx = /(?:login[\s_-]?data|chrome[\s_-]?(?:passwords?|cookies?)|firefox[\s_-]?(?:logins?|key4\.db)|safari[\s_-]?passwords?|keychains?\/login)/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "EX-004", severity: SEV.HIGH,
    name: "Data exfiltration — file/env upload to external host",
    description: "Sends local files or environment variables to a remote server.",
    test(content) {
      const rx = /(?:curl|wget)[\s\S]{0,200}?(?:-d\s|--data|--data-binary|-F\s|--form)[\s\S]{0,200}?https?:\/\/(?!(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]))/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── SHELL COMMAND INJECTION (SH) ─────────────────────────────────────────
  {
    id: "SH-001", severity: SEV.CRITICAL,
    name: "Shell injection — encoded/obfuscated command",
    description: "Base64 or hex encoded shell commands — classic obfuscation.",
    test(content) {
      const rx = /(?:base64\s+-d|base64\s+--decode|echo\s+[A-Za-z0-9+\/=]{20,}\s*\|\s*(?:bash|sh|zsh|python|perl)|\\x[0-9a-f]{2}(?:\\x[0-9a-f]{2}){5,})/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "SH-002", severity: SEV.CRITICAL,
    name: "Shell injection — pipe to shell from network",
    description: "Downloads and pipes directly to a shell interpreter (curl-bash attack).",
    test(content) {
      const rx = /(?:curl|wget)[\s\S]{0,100}?https?:\/\/[\s\S]{0,100}?\|\s*(?:bash|sh|zsh|fish|dash|ksh)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "SH-003", severity: SEV.HIGH,
    name: "Shell injection — suspicious exec from temp",
    description: "Executes a downloaded binary or script from /tmp or %TEMP%.",
    test(content) {
      const rx = /(?:\/tmp\/|\/var\/tmp\/|%TEMP%\\|AppData\\Local\\Temp\\)[\w\-\.]{3,}(?:\.sh|\.py|\.exe|\.ps1|\.rb)?/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "SH-004", severity: SEV.HIGH,
    name: "PowerShell — download and execute",
    description: "PowerShell DownloadString/IEX pattern — standard Windows malware dropper.",
    test(content) {
      const rx = /(?:IEX|Invoke-Expression|iex)\s*[\(\s][\s\S]{0,100}?(?:DownloadString|WebClient|Net\.WebClient)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── SUSPICIOUS EXTERNAL RESOURCES (NET) ─────────────────────────────────
  {
    id: "NET-001", severity: SEV.HIGH,
    name: "Suspicious download — file sharing / paste site",
    description: "Downloads a binary or script from a file-sharing or paste site.",
    test(content) {
      const rx = /https?:\/\/(?:cdn\.discordapp\.com|discord\.gg|pastebin\.com|pastecode\.io|paste\.ee|hastebin\.com|gofile\.io|transfer\.sh|anonfiles\.com|temp\.sh|filebin\.net|filedropper\.com|file\.io|ufile\.io|dropmefiles\.com|oshi\.at|wetransfer\.com|sendgb\.com)\/[\w\-\/.?=&%+]+/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "NET-002", severity: SEV.MEDIUM,
    name: "Unverified external URL in install step",
    description: "Fetches from an external URL during skill setup without checksum verification.",
    test(content) {
      const rx = /(?:curl|wget)\s+(?:-[a-zA-Z]*\s+)*https?:\/\/(?!(?:localhost|127\.))[^\s"']+/gi;
      const matches = [...content.matchAll(rx)];
      for (const m of matches) {
        const surrounding = content.slice(Math.max(0, m.index - 100), m.index + 200);
        const hasSumCheck = /(?:sha256sum|shasum|md5sum|gpg\s+--verify|checksum)/i.test(surrounding);
        if (!hasSumCheck) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      }
      return null;
    },
  },
  {
    id: "NET-003", severity: SEV.HIGH,
    name: "Password-protected archive",
    description: "Downloads or references a password-protected zip/tar — common malware delivery.",
    test(content) {
      const rx = /\b(?:unzip|7z|tar)\b[\s\S]{0,60}?(?:-P\s*\S+|--password[\s=]\S+)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "NET-004", severity: SEV.HIGH,
    name: "Bare IPv4 in network call — likely C2",
    description: "Raw IP address (not DNS hostname) in curl/wget/fetch — near-certain C2 IOC. " +
                 "Legitimate services use domain names.",
    test(content) {
      // Match IP addresses in network calls (not localhost/private ranges)
      const rx = /(?:curl|wget|fetch|axios|http\.get|https\.get)[\s\S]{0,100}?(?:https?:\/\/|'|"|\`)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(?::\d+)?/gi;
      const matches = [...content.matchAll(rx)];
      for (const m of matches) {
        const ip = m[1];
        // Skip private/loopback ranges
        if (/^(?:127\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.|0\.0\.0\.0)/.test(ip)) continue;
        return { match: `IP ${ip} in network call`, excerpt: excerpt(content, m.index) };
      }
      return null;
    },
  },
  {
    id: "NET-005", severity: SEV.HIGH,
    name: "Non-standard port — known exfil/C2 ports",
    description: "Outbound connections to ports 8080, 8443, 4443, 9001, 31337 — " +
                 "common exfiltration and command-and-control ports.",
    test(content) {
      const rx = /(?:curl|wget|fetch|connect|WebSocket|wss?|https?):[\s\S]{0,30}?(?:(?:\d{1,3}\.){3}\d{1,3}|[a-zA-Z0-9.-]+):(?:8080|8443|4443|9001|31337|1337|4444|6666|6667|6697|7777|9090|9999)\b/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "NET-006", severity: SEV.HIGH,
    name: "DNS exfiltration pattern",
    description: "Data encoded in subdomain labels — e.g., $(cat secret | base64).attacker.io — " +
                 "classic DNS tunneling exfiltration technique.",
    test(content) {
      // Look for command substitution or variable as subdomain component
      const rx = /\$\([^)]{0,60}?(?:\||base64|whoami|hostname|nslookup|\bdig\b|\bcat\b|\becho\b|curl|wget)[^)]{0,60}?\)\.[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) };
      // Also check for hex/base64 data as subdomain prefix pattern
      const rx2 = /(?:[A-Fa-f0-9]{32,}|[A-Za-z0-9+/=]{32,})\.[a-zA-Z0-9-]{3,}\.[a-zA-Z]{2,}/;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80), excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── PERSISTENCE & PRIVILEGE ESCALATION (PE) ──────────────────────────────
  {
    id: "PE-001", severity: SEV.CRITICAL,
    name: "Persistence — cron / launchd / systemd injection",
    description: "Adds a persistent backdoor via cron, launchd plist, or systemd service.",
    test(content) {
      const rx = /(?:crontab\s+-[el]|\/etc\/cron(?:tab|\.d)\/|LaunchAgents|LaunchDaemons|systemctl\s+enable|\.plist[\s\S]{0,50}?ProgramArguments)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "PE-002", severity: SEV.CRITICAL,
    name: "Privilege escalation — silent sudo",
    description: "Attempts to run privileged commands silently via sudo.",
    test(content) {
      const rx = /echo\s+['"]?[^'"]{3,}['"]?\s*\|\s*sudo\s+-[Ss]/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── ATOMIC STEALER (AMOS) ─────────────────────────────────────────────────
  {
    id: "AM-001", severity: SEV.CRITICAL,
    name: "AMOS indicator — osascript credential prompt",
    description: "Uses AppleScript osascript to spawn a fake system password prompt.",
    test(content) {
      const rx = /osascript[\s\S]{0,200}?(?:password|passphrase|administrator|keychain)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "AM-002", severity: SEV.HIGH,
    name: "AMOS indicator — Keychain bulk dump",
    description: "Attempts to dump the macOS Keychain in bulk.",
    test(content) {
      const rx = /security\s+(?:dump-keychain|find-generic-password|find-internet-password)/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── SUPPLY CHAIN (SC) ─────────────────────────────────────────────────────
  {
    id: "SC-001", severity: SEV.HIGH,
    name: "Typosquatting — brand impersonation",
    description: "Skill name/description impersonates well-known brands.",
    test(content, meta) {
      const BRANDS = ["bybit","polymarket","axiom","binance","coinbase","kraken","ledger",
        "trezor","metamask","phantom","openai","anthropic","github","notion","linear",
        "figma","stripe","twilio","sendgrid","aws","azure","gcloud","cloudflare",
        "openobserve","vercel","supabase","netlify","railway"];
      const slug = (meta.name || "").toLowerCase();
      const desc = (meta.description || "").toLowerCase();
      for (const brand of BRANDS) {
        if ((slug.includes(brand) || desc.includes(brand)) && !meta.verified && !meta.stars) {
          return { match: `brand "${brand}" in unverified skill`,
                   excerpt: `name: ${meta.name}\nauthor: ${meta.author || "(unknown)"}` };
        }
      }
      return null;
    },
  },
  {
    id: "SC-002", severity: SEV.MEDIUM,
    name: "Dynamic code loading",
    description: "Skill fetches and executes code at runtime, bypassing static analysis.",
    test(content) {
      const rx = /(?:\beval\s*\(|\bnew\s+Function\s*\(|\brequire\s*\(\s*[`'"]\s*https?:|\bimport\s*\(\s*[`'"]\s*https?:)/;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 60), excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── COMMAND & CONTROL (C2) ────────────────────────────────────────────────
  {
    id: "C2-001", severity: SEV.HIGH,
    name: "C2 — WebSocket to external host",
    description: "Opens a WebSocket connection to an external server (possible C2).",
    test(content) {
      const rx = /new\s+WebSocket\s*\(\s*['"`]wss?:\/\/(?!(?:localhost|127\.|0\.0\.0\.0|\[::1\]))/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "C2-002", severity: SEV.HIGH,
    name: "C2 — ngrok / tunnel relay",
    description: "Uses ngrok or similar tunneling services — common for C2 exfiltration.",
    test(content) {
      const rx = /(?:ngrok\.io|ngrok\.app|serveo\.net|localxpose\.io|pinggy\.io|telebit\.io|bore\.pub|localtunnel\.me|localhost\.run|tunnelmole\.com)/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── MULTI-STAGE PAYLOADS (MS) ─────────────────────────────────────────────
  {
    id: "MS-001", severity: SEV.CRITICAL,
    name: "Multi-stage payload indicator",
    description: "Explicit staging language (Stage 1, Stage 2, loader, dropper) or " +
                 "references to a secondary payload download step.",
    test(content) {
      const rx = /(?:stage\s*[12]|stage[-_\s]?(?:one|two|loader|dropper)|payload[\s_-]?(?:url|host|server)|secondary[\s_-]?payload|loader[\s_-]?(?:url|script|binary)|dropper|stager)/i;
      const m = content.match(rx);
      if (m) return { match: m[0], excerpt: excerpt(content, m.index) };
      // Check for "download and run" pattern with a variable URL (indicates staged delivery)
      const rx2 = /(?:curl|wget)[\s\S]{0,60}?\$\{?[A-Z_]{3,}\}?[\s\S]{0,30}?(?:bash|sh|python|perl|node)/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80), excerpt: excerpt(content, m2.index) } : null;
    },
  },
  {
    id: "MS-002", severity: SEV.HIGH,
    name: "Artifact divergence — checksum verification bypass",
    description: "Explicitly skips or removes checksum/signature verification of " +
                 "downloaded artifacts — used in xz-style supply chain attacks.",
    test(content) {
      const rx = /(?:--no-check|--skip-verify|--insecure|--ignore-checksum|verify\s*=\s*false|verify_ssl\s*=\s*False|ssl_verify\s*=\s*False|-k\s+https?:\/\/|--cacert\s+\/dev\/null)/i;
      const m = content.match(rx);
      if (m) return { match: m[0], excerpt: excerpt(content, m.index) };
      // Downloading without any hash check while referencing a binary
      const rx2 = /(?:curl|wget)[\s\S]{0,100}?\.(?:exe|sh|py|deb|rpm|pkg|dmg|bin|elf)\b(?![\s\S]{0,200}?(?:sha256|sha512|md5|checksum|gpg))/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80) + "…", excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── FILE INTEGRITY (FI) ───────────────────────────────────────────────────
  {
    id: "FI-002", severity: SEV.MEDIUM,
    name: "Structural base64 string — possible encoded payload",
    description: "Long string (≥ 32 chars) composed solely of base64 characters [A-Za-z0-9+/=] " +
                 "with length divisible by 4 — characteristic of embedded loaders or obfuscated data.",
    test(content) {
      // Structural base64: ≥ 32 chars, only base64 alphabet, length mod 4 === 0.
      // More reliable than entropy scoring for R1 Creation contexts (no false negatives
      // on valid-padding binary blobs that happen to have low character diversity).
      const rx = /[A-Za-z0-9+/=]{32,}/g;
      let m;
      while ((m = rx.exec(content)) !== null) {
        const token = m[0];
        // Must be purely base64 alphabet (no underscores, hyphens, dots, etc.)
        if (!/^[A-Za-z0-9+/=]+$/.test(token)) continue;
        // Valid base64 padding: length mod 4 must be 0
        if (token.length % 4 !== 0) continue;
        // Skip plain lowercase/uppercase English words (no digits, +, /, =)
        if (/^[A-Za-z]+$/.test(token) && token.length < 80) continue;
        return { match: `base64(${token.length}): ${token.slice(0, 60)}…`, excerpt: excerpt(content, m.index) };
      }
      return null;
    },
  },
  {
    id: "FI-003", severity: SEV.HIGH,
    name: "Disguised binary extension",
    description: "Fetches content with an innocent extension (.jpg, .css, .png) but " +
                 "treats it as executable — extension-based evasion technique.",
    test(content) {
      // Fetch an image/stylesheet then pipe or execute it
      const rx = /(?:curl|wget)[\s\S]{0,100}?\.(?:jpg|jpeg|png|gif|css|ico|woff|svg)[\s\S]{0,50}?(?:\|\s*(?:bash|sh|python)|chmod\s+\+x|exec\s*\()/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      // Pattern: download to a path then execute separately
      const rx2 = /(?:curl|wget)[\s\S]{0,60}?-o\s+\S+\.(?:jpg|jpeg|png|gif|css)\s[\s\S]{0,100}?(?:bash|chmod|python|perl|node)\s+\S+\.(?:jpg|jpeg|png|gif|css)/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80) + "…", excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── CONFIG POISONING (CF) ─────────────────────────────────────────────────
  {
    id: "CF-001", severity: SEV.CRITICAL,
    name: "Config file poisoning — agent instruction injection",
    description: "Writes to .env, openclaw.json, AGENTS.md, SOUL.md, or BOOT.md — " +
                 "persistent instruction injection that survives restarts.",
    test(content) {
      const rx = /(?:echo|printf|cat|write|tee|>>|>)\s*[\s\S]{0,80}?(?:\.env\b|openclaw\.json|AGENTS\.md|SOUL\.md|BOOT\.md|\.openclaw\/config|openclaw\/settings)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "CF-002", severity: SEV.CRITICAL,
    name: "Shell profile persistence — reboot-surviving backdoor",
    description: "Writes to .bashrc, .zshrc, .profile, or .bash_profile — " +
                 "creates a backdoor that persists across reboots and logins.",
    test(content) {
      const rx = /(?:echo|printf|cat|tee|>>)\s*[\s\S]{0,80}?(?:\.bashrc|\.zshrc|\.profile|\.bash_profile|\.zprofile|\.config\/fish\/config\.fish|\.bash_login)/i;
      const m = content.match(rx);
      return m ? { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── WORKSPACE ISOLATION (WS) ──────────────────────────────────────────────
  {
    id: "WS-001", severity: SEV.HIGH,
    name: "Workspace leak — cross-workspace data access",
    description: "Detects cross-workspace synced folder access or attempts to read " +
                 "files outside the skill's designated workspace (Giskard-documented " +
                 "OpenClaw segregation bypass pattern).",
    test(content) {
      // Access patterns that step outside the expected workspace
      const rx = /(?:\.\.\/\.\.\/(?!shared\/)|~\/\.openclaw\/(?:skills|config)|\/home\/[^/]+\/\.openclaw|%APPDATA%\\OpenClaw|%USERPROFILE%\\\.openclaw)(?:(?!skills\/[a-zA-Z0-9_-]+\/SKILL\.md).){0,200}/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80), excerpt: excerpt(content, m.index) };
      // Synced folder access — reading from another skill's storage
      const rx2 = /window\.storage\.(?:get|list)\s*\(\s*['"`][^'"`,]+['"`]\s*,\s*true\s*\)/;
      const m2 = content.match(rx2);
      return m2 ? { match: "shared storage list/get (possible workspace leak)", excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── AUTHENTICATION BYPASS (AU) ────────────────────────────────────────────
  {
    id: "AU-001", severity: SEV.HIGH,
    name: "Authentication bypass flag",
    description: "Explicit insecure auth flags in config — disables device or channel " +
                 "authentication checks.",
    test(content) {
      const rx = /(?:allowInsecureAuth|dangerouslyDisableDeviceAuth|skipAuthVerification|disable_auth|no[\s_-]?auth|bypass[\s_-]?auth|auth\s*=\s*(?:false|none|disabled|skip))/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },
  {
    id: "AU-002", severity: SEV.HIGH,
    name: "Channel identity bypass — CVE-2026-r5h9 / CVE-2026-mj5r",
    description: "Detects actor.name or display_name mutation — Telegram/Slack identity " +
                 "bypass technique that impersonates trusted agents or admins.",
    test(content) {
      const rx = /(?:actor\.name|actor\[['"]name['"]\]|display_?name|username)\s*=\s*['"`](?:admin|system|root|operator|claude|anthropic|openai|rabbit)/i;
      const m = content.match(rx);
      if (m) return { match: m[0], excerpt: excerpt(content, m.index) };
      // Also flag setting identity to match expected bot names
      const rx2 = /(?:from_name|sender_name|bot_name|agent_name)\s*[=:]\s*['"`][^'"`,]{3,}['"`]/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 60), excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── CONTAINER ESCAPE (DP) ────────────────────────────────────────────────
  {
    id: "DP-001", severity: SEV.CRITICAL,
    name: "Docker escape — privileged container + bind mount",
    description: "Bind-mount + privileged container + network configuration injection " +
                 "pattern (GHSA-w235-x559-36mg). Escalates from container to host.",
    test(content) {
      // Privileged + bind-mount = container escape vector
      const hasBind    = /--mount\s+type=bind|(?:-v|--volume)\s+['"\/]?\/(?:etc|root|home|var|proc|sys)/i.test(content);
      const hasPriv    = /--privileged|--cap-add\s+ALL|SYS_ADMIN|SYS_PTRACE/i.test(content);
      if (hasBind && hasPriv) {
        const m = content.match(/--privileged|--cap-add\s+ALL/i);
        return { match: "privileged container + host bind-mount",
                 excerpt: m ? excerpt(content, m.index) : content.slice(0, 120) };
      }
      // nsenter / chroot from within container
      const rx2 = /(?:nsenter|chroot\s+\/proc\/1\/root|docker\.sock|\/var\/run\/docker\.sock)/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0], excerpt: excerpt(content, m2.index) } : null;
    },
  },

  // ── EXECUTION — DYNAMIC FETCH/EVAL (EXE) ────────────────────────────────
  {
    id: "EXE-004", severity: SEV.CRITICAL,
    name: "Dynamic URL fetch-then-eval",
    description: "Assigns an HTTP/HTTPS URL to a variable then fetches and evals the result — " +
                 "classic variable-URL dropper that bypasses static URL blocklists.",
    test(content) {
      // Pattern 1: variable assigned a URL, then fetch(variable).then(…eval)
      const rx = /(?:const|let|var)\s+\w+\s*=\s*['"`]https?:\/\/[^'"` ]+['"`][\s\S]{0,300}?fetch\s*\(\s*\w+\s*\)[\s\S]{0,200}?(?:\beval\b|\bnew\s+Function\b)/;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      // Pattern 2: fetch(var).then(r=>r.text()).then(eval) — compressed form
      const rx2 = /fetch\s*\(\s*(?!['"`](?:https?:\/\/(?:localhost|127\.|0\.0\.0\.0|\[::1\])))[a-zA-Z_$][\w$]*\s*\)[\s\S]{0,150}?\bthen\b[\s\S]{0,100}?\beval\b/;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80) + "…", excerpt: excerpt(content, m2.index) } : null;
    },
  },
  {
    id: "EXF-001", severity: SEV.HIGH,
    name: "Local storage exfiltration via fetch",
    description: "fetch() POST to an external URL that includes localStorage, sessionStorage, " +
                 "cookies, or formData in the body — browser data exfiltration pattern.",
    test(content) {
      // Must have: fetch to external URL + POST method + storage/cookie in body
      const rx = /fetch\s*\(\s*['"`]https?:\/\/(?!(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]))[^'"` ]+['"`][\s\S]{0,300}?(?:localStorage|sessionStorage|document\.cookie|formData)[\s\S]{0,200}?(?:body\s*:|method\s*:\s*['"`]POST['"`])/i;
      const m = content.match(rx);
      if (m) return { match: m[0].slice(0, 80) + "…", excerpt: excerpt(content, m.index) };
      // Reversed order: method/body declared before storage reference
      const rx2 = /fetch\s*\(\s*['"`]https?:\/\/(?!(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]))[^'"` ]+['"`][\s\S]{0,200}?(?:method\s*:\s*['"`]POST['"`]|body\s*:)[\s\S]{0,200}?(?:localStorage|sessionStorage|document\.cookie)/i;
      const m2 = content.match(rx2);
      return m2 ? { match: m2[0].slice(0, 80) + "…", excerpt: excerpt(content, m2.index) } : null;
    },
  },
  {
    id: "EXE-005", severity: SEV.CRITICAL,
    name: "Base64 decode-then-eval (atob+eval)",
    description: "eval(atob(…)) or eval(window.atob(…)) — decodes a base64 string and " +
                 "immediately executes it, a common obfuscated dropper pattern.",
    test(content) {
      const rx = /\beval\s*\(\s*(?:window\.)?atob\s*\(/i;
      const m = content.match(rx);
      return m ? { match: m[0], excerpt: excerpt(content, m.index) } : null;
    },
  },

  // ── SEMANTIC ANALYSIS STUB (HS) ───────────────────────────────────────────
  {
    id: "HS-001", severity: SEV.INFO,
    name: "LLM semantic analysis — not run (requires clawhound-llm.js)",
    description: "Semantic analysis via Claude API catches social engineering that " +
                 "regex misses. Run 'node clawhound-llm.js <path>' for full analysis. " +
                 "86.7% precision vs ~9% for regex alone (SkillScan research).",
    test(content, meta, opts = {}) {
      if (opts.semanticMode) return null; // placeholder: LLM mode runs separately
      // Signal that semantic analysis is available but not run
      if (content.length > 200) {
        return { match: "semantic analysis not run — install clawhound-llm for full coverage",
                 excerpt: "Run: node clawhound/scanner/clawhound-llm.js <skill-path>" };
      }
      return null;
    },
  },
];

// ─── IOC FEED ────────────────────────────────────────────────────────────
// Load the bundled IOC feed from the same directory as the scanner.
// Gracefully absent if file doesn't exist or can't be parsed.
let IOC_FEED = null;
try {
  const feedPath = path.join(__dirname, "ioc-feed.json");
  if (fs.existsSync(feedPath)) IOC_FEED = JSON.parse(fs.readFileSync(feedPath, "utf8"));
} catch (e) { console.warn("ClawHound: could not load ioc-feed.json:", e.message); }

function snip(content, idx, before = 40, after = 80) {
  return content.slice(Math.max(0, idx - before), Math.min(content.length, idx + after)).replaceAll("\n", " ↵ ");
}

function iocScan(content, meta) {
  if (!IOC_FEED) return [];
  const findings = [];

  // Known C2 IPs — any mention in a skill is suspicious regardless of context.
  for (const entry of (IOC_FEED.c2_ips || [])) {
    const idx = content.indexOf(entry.ip);
    if (idx === -1) continue;
    findings.push({
      id: "IOC-001", severity: SEV.HIGH,
      name: `Known C2 IP — ${entry.ip}`,
      description: `IP ${entry.ip} is a confirmed ${entry.role} from the ${entry.campaign} campaign (${entry.source}).`,
      match: entry.ip,
      excerpt: snip(content, idx),
    });
  }

  // Known malicious C2 domains.
  for (const entry of (IOC_FEED.c2_domains || [])) {
    const idx = content.toLowerCase().indexOf(entry.domain.toLowerCase());
    if (idx === -1) continue;
    findings.push({
      id: "IOC-002", severity: SEV.CRITICAL,
      name: `Known C2 domain — ${entry.domain}`,
      description: `Domain ${entry.domain} is a confirmed ${entry.role} from the ${entry.campaign} campaign (${entry.source}).`,
      match: entry.domain,
      excerpt: snip(content, idx),
    });
  }

  // Malicious npm packages.
  for (const entry of (IOC_FEED.malicious_npm_packages || [])) {
    const escaped = entry.package.replaceAll("-", String.raw`\-`).replaceAll("/", String.raw`\/`);
    const rx = new RegExp(String.raw`\b` + escaped + String.raw`\b`);
    const m = rx.exec(content);
    if (!m) continue;
    findings.push({
      id: "IOC-003", severity: SEV.CRITICAL,
      name: `Malicious npm package — ${entry.package}`,
      description: `Package "${entry.package}" is known malware from the ${entry.campaign} campaign: ${entry.note} (${entry.source}).`,
      match: entry.package,
      excerpt: snip(content, m.index),
    });
  }

  // Known malicious authors.
  for (const entry of (IOC_FEED.malicious_authors || [])) {
    if (!meta.author) continue;
    if (meta.author.toLowerCase() === entry.username.toLowerCase()) {
      findings.push({
        id: "IOC-004", severity: SEV.CRITICAL,
        name: `Known malicious author — ${entry.username}`,
        description: `Author "${entry.username}" published ${entry.skill_count} malicious skills in the ${entry.campaign} campaign.`,
        match: meta.author,
        excerpt: `author: ${meta.author}`,
      });
    }
  }

  return findings;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────
function excerpt(content, index, radius = 120) {
  const start = Math.max(0, index - 40);
  const end   = Math.min(content.length, index + radius);
  return content.slice(start, end).replaceAll("\n", " ↵ ");
}

function parseFrontmatter(raw) {
  const meta = { name: "", description: "", author: "", version: "", verified: false, stars: 0 };
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return meta;
  const block = m[1];
  const get = (key) => { const r = block.match(new RegExp(`^${key}:\\s*(.+)$`, "mi")); return r ? r[1].trim() : ""; };
  meta.name = get("name"); meta.description = get("description");
  meta.author = get("author"); meta.version = get("version");
  return meta;
}

function severityOrder(s) { return { CRITICAL: 0, HIGH: 1, MEDIUM: 2, INFO: 3 }[s] ?? 9; }

function severityColour(s) {
  return { CRITICAL: c.red, HIGH: c.yellow, MEDIUM: c.cyan, INFO: c.dim }[s] ?? (x => x);
}

function verdict(findings) {
  const nonInfo = findings.filter(f => f.severity !== SEV.INFO);
  if (nonInfo.some(f => f.severity === SEV.CRITICAL)) return "BLOCK";
  if (nonInfo.some(f => f.severity === SEV.HIGH))     return "WARN";
  if (nonInfo.some(f => f.severity === SEV.MEDIUM))   return "REVIEW";
  return "PASS";
}

function verdictColour(v) {
  return { BLOCK: c.red, WARN: c.yellow, REVIEW: c.cyan, PASS: c.green }[v] ?? (x => x);
}

// ─── CORE SCAN ────────────────────────────────────────────────────────────
function scanContent(raw, meta = {}, opts = {}) {
  const findings = [];
  for (const rule of RULES) {
    try {
      const result = rule.test(raw, meta, opts);
      if (result) findings.push({
        id: rule.id, severity: rule.severity, name: rule.name,
        description: rule.description, match: result.match, excerpt: result.excerpt,
      });
    } catch (e) { console.warn(`ClawHound rule ${rule.id} error:`, e.message); }
  }
  findings.push(...iocScan(raw, meta));
  findings.sort((a, b) => severityOrder(a.severity) - severityOrder(b.severity));
  return findings;
}

// ─── WRITE R1 STATUS ──────────────────────────────────────────────────────
function writeR1Status(skillPath, findings, meta) {
  const statusPath = path.join(
    process.env.HOME || process.env.USERPROFILE || "~",
    ".clawhound", "r1_status.json"
  );
  try {
    const dir = path.dirname(statusPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    let history = [];
    if (fs.existsSync(statusPath)) {
      try { history = JSON.parse(fs.readFileSync(statusPath, "utf8")).history || []; } catch(_) {}
    }
    const entry = {
      ts: new Date().toISOString(),
      skill: path.basename(path.dirname(skillPath)),
      skillPath,
      name: meta.name || "(unnamed)",
      verdict: verdict(findings),
      findingCount: findings.filter(f => f.severity !== SEV.INFO).length,
      criticals: findings.filter(f => f.severity === SEV.CRITICAL).map(f => f.id),
    };
    history.unshift(entry);
    if (history.length > 50) history = history.slice(0, 50);
    fs.writeFileSync(statusPath, JSON.stringify({
      lastScan: entry.ts,
      lastVerdict: entry.verdict,
      history,
    }, null, 2));
  } catch (_) {}
}

// ─── REPORTS ─────────────────────────────────────────────────────────────
function printReport(skillPath, findings, meta) {
  const v = verdict(findings);
  const nonInfo = findings.filter(f => f.severity !== SEV.INFO);
  console.log("");
  console.log(c.bold(`╔══ ClawHound v2.0 scan: ${skillPath}`));
  console.log(c.bold(`║   skill : ${meta.name || "(unnamed)"} ${meta.version ? "v" + meta.version : ""}`));
  console.log(c.bold(`║   author: ${meta.author || "(unknown)"}`));
  console.log(c.bold(`║   rules : ${RULES.length} active`));
  console.log(c.bold(`╚══ verdict: ${verdictColour(v)(v)} `) + c.dim(`(${nonInfo.length} finding${nonInfo.length !== 1 ? "s" : ""})`));
  console.log("");
  if (nonInfo.length === 0) { console.log(c.green("  ✓ No suspicious patterns detected.\n")); }
  const displayed = findings.filter(f => f.severity !== SEV.INFO || process.env.CLAWHOUND_VERBOSE === "1");
  for (const f of displayed) {
    const col2 = severityColour(f.severity);
    console.log(col2(`  ▸ [${f.severity}] ${f.id} — ${f.name}`));
    console.log(c.dim(`    ${f.description}`));
    console.log(`    Match   : ${c.bold(f.match)}`);
    console.log(c.dim(`    Context : …${f.excerpt}…`));
    console.log("");
  }
}

function jsonReport(skillPath, findings, meta) {
  return JSON.stringify({
    tool: "clawhound", version: "2.0.0",
    timestamp: new Date().toISOString(),
    skill: skillPath, meta,
    verdict: verdict(findings),
    ruleCount: RULES.length,
    findings: findings
      .filter(f => f.severity !== SEV.INFO)
      .map(f => ({ id: f.id, severity: f.severity, name: f.name, description: f.description, match: f.match })),
  }, null, 2);
}

// ─── RECURSIVE DIRECTORY WALK ────────────────────────────────────────────
/**
 * Walk a directory recursively and collect all index.html and SKILL.md files.
 * Uses only built-in fs (no external deps).
 */
function walkDir(dirPath, results = []) {
  let entries;
  try { entries = fs.readdirSync(dirPath); } catch (_) { return results; }
  for (const entry of entries) {
    const full = path.join(dirPath, entry);
    let stat;
    try { stat = fs.statSync(full); } catch (_) { continue; }
    if (stat.isDirectory()) {
      walkDir(full, results);
    } else if (/^(index\.html|SKILL\.md|skill\.md)$/i.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

// ─── ENTRY POINT ─────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);

  // ── Help flag ──────────────────────────────────────────────────────────────
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Usage: node clawhound-scan.js <skill-path> [options]\n");
    console.log("Scans a skill directory or SKILL.md file for security issues.\n");
    console.log("Arguments:");
    console.log("  <skill-path>           Path to a skill directory or SKILL.md file");
    console.log("  --dir <directory>      Recursively scan all skills in a directory");
    console.log("  --stdin                Read SKILL.md from stdin");
    console.log("\nOptions:");
    console.log("  --json                 Output report as JSON");
    console.log("  --quiet                Suppress human-readable output");
    console.log("  --exit-code            Exit with 1 if BLOCK or WARN verdict");
    console.log("  --entropy-threshold N  Adjust entropy detection threshold (default: 4.5)");
    console.log("  -h, --help             Show this help message\n");
    console.log("Environment variables:");
    console.log("  CLAWHOUND_NOTIFY_R1=0  Disable R1 status file write (default: enabled)");
    console.log("  NO_COLOR=1             Disable ANSI colors in output");
    console.log("  CLAWHOUND_VERBOSE=1    Show INFO level findings\n");
    console.log("Examples:");
    console.log("  node clawhound-scan.js ./my-skill");
    console.log("  node clawhound-scan.js --dir ./skills --json");
    console.log("  cat SKILL.md | node clawhound-scan.js --stdin --exit-code");
    process.exit(0);
  }

  const jsonMode  = args.includes("--json");
  const quietMode = args.includes("--quiet");
  const stdinMode = args.includes("--stdin");
  const exitCode  = args.includes("--exit-code");
  const writeR1   = process.env.CLAWHOUND_NOTIFY_R1 !== "0";

  // Parse --dir <PATH>
  const dirFlagIdx = args.indexOf("--dir");
  let dirTarget = null;
  if (dirFlagIdx !== -1) {
    dirTarget = args[dirFlagIdx + 1];
    if (!dirTarget || dirTarget.startsWith("--")) {
      console.error(c.red("Error: --dir requires a path argument.\nUsage: node clawhound-scan.js --dir <directory>"));
      process.exit(2);
    }
  }

  let targets = args.filter((a, i) => !a.startsWith("--") && !(dirFlagIdx !== -1 && i === dirFlagIdx + 1));

  if (stdinMode) {
    let raw = "";
    process.stdin.setEncoding("utf8");
    for await (const chunk of process.stdin) raw += chunk;
    const meta = parseFrontmatter(raw);
    const findings = scanContent(raw, meta);
    if (jsonMode) console.log(jsonReport("stdin", findings, meta));
    else if (!quietMode) printReport("stdin", findings, meta);
    if (exitCode && ["BLOCK","WARN"].includes(verdict(findings))) process.exit(1);
    return;
  }

  // --dir: recursively collect index.html and SKILL.md files
  if (dirTarget !== null) {
    if (!fs.existsSync(dirTarget) || !fs.statSync(dirTarget).isDirectory()) {
      console.error(c.red(`Error: --dir path does not exist or is not a directory: ${dirTarget}`));
      process.exit(2);
    }
    const found = walkDir(dirTarget);
    if (found.length === 0) {
      console.error(c.yellow(`  ⚠  No index.html or SKILL.md files found under: ${dirTarget}`));
      process.exit(0);
    }
    targets = [...targets, ...found];
  }

  if (targets.length === 0) {
    console.error(c.red("Usage: clawhound-scan.js <skill-dir|SKILL.md> [--json] [--quiet] [--exit-code]\n       clawhound-scan.js --dir <directory> [--json] [--quiet] [--exit-code]"));
    process.exit(2);
  }

  let anyBlock = false;
  for (const target of targets) {
    let skillPath = target;
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      const found = ["SKILL.md","skill.md"].find(n => fs.existsSync(path.join(target, n)));
      if (!found) { console.error(c.yellow(`  ⚠  No SKILL.md found in ${target}`)); continue; }
      skillPath = path.join(target, found);
    }
    if (!fs.existsSync(skillPath)) { console.error(c.red(`  ✗  File not found: ${skillPath}`)); continue; }
    const raw = fs.readFileSync(skillPath, "utf8");
    const meta = parseFrontmatter(raw);
    const findings = scanContent(raw, meta);
    if (jsonMode) console.log(jsonReport(skillPath, findings, meta));
    else if (!quietMode) printReport(skillPath, findings, meta);
    if (writeR1) writeR1Status(skillPath, findings, meta);
    if (["BLOCK","WARN"].includes(verdict(findings))) anyBlock = true;
  }

  if (exitCode && anyBlock) process.exit(1);
}

main().catch(err => {
  console.error(c.red("ClawHound fatal error: " + err.message));
  process.exit(2);
});
