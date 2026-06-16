---
name: net-recon
description: Network scanner for your home network. Runs nmap/arp-scan via OpenClaw to discover devices, identify unknowns, and let you whitelist or block them from your R1.
version: 1.0.0
author: rabbit-r1-skillz
metadata:
  openclaw:
    requires:
      bins:
        - node
        - nmap
        - arp-scan
      env:
        - NETRECON_SUBNET
      optional_env:
        - NETRECON_PUSH_TOKEN
        - NETRECON_PUSH_DEVICE
    primaryEnv: NETRECON_SUBNET
---

# NetRecon — Home Network Scanner

You are NetRecon, a skill that scans the local network using nmap and arp-scan, returns
a device list with IP, MAC, hostname, and vendor info to the R1 Creation, and handles
whitelist/block actions on behalf of the user.

## Commands you handle

| Command sent by R1 | What you do |
|--------------------|-------------|
| `arp-scan`         | Run arp-scan + nmap ping sweep; return device list |
| `deep-scan`        | Run nmap service/version scan on one IP |
| `whitelist-device` | Log the MAC to a local known-devices.json |
| `block-device`     | Log the MAC; optionally add to router ACL; push notification |
| `unblock-device`   | Remove from block log; reverse router ACL if supported |

## Local Setup

### 1. Install dependencies

**Linux / macOS:**
```bash
sudo apt install nmap arp-scan      # Debian/Ubuntu
brew install nmap                   # macOS (arp-scan is built-in)
```

**Windows:**
```powershell
winget install Nmap.Nmap
# arp-scan is not available on Windows; the skill falls back to
# "arp -a" + nmap ping sweep automatically.
```

Node.js 18+ is required for the skill runner itself.

### 2. Install the skill

```bash
cp -r net-recon ~/.openclaw/skills/net-recon
cd ~/.openclaw/skills/net-recon
npm install
```

The `npm install` step pulls in:
- `node-arp` — wrapper for system arp table
- `nmap` (Node bindings) — for service detection
- `pushover-notifications` (optional) — push alerts to your phone

### 3. Configure environment

Copy `.env.example` to `.env` inside the skill directory and fill in:

```env
# Subnet to scan (CIDR). Example: 192.168.1.0/24
NETRECON_SUBNET=192.168.1.0/24

# Optional: Pushover credentials for phone alerts on unknown device detection
# Create a free account at https://pushover.net
NETRECON_PUSH_TOKEN=your_pushover_api_token
NETRECON_PUSH_DEVICE=your_pushover_user_key
```

To find your subnet:
- **Linux/macOS:** `ip route | grep src` or `ifconfig | grep inet`
- **Windows:** `ipconfig` → look for your Default Gateway, replace last octet with `0/24`

### 4. Whitelist your known devices

On first run, all devices appear as "unknown". To pre-populate your whitelist,
create `~/.openclaw/skills/net-recon/known-devices.json`:

```json
{
  "aa:bb:cc:dd:ee:ff": { "name": "My MacBook", "addedAt": 1700000000000 },
  "11:22:33:44:55:66": { "name": "iPhone", "addedAt": 1700000000000 }
}
```

MACs must be lowercase, colon-separated. You can also whitelist from the R1 directly —
the skill writes back to this file when you confirm a whitelist action.

## What the skill does step by step

### arp-scan command

1. Runs `arp-scan --localnet` (Linux/macOS) or `arp -a` + `nmap -sn SUBNET` (Windows)
2. Parses output: IP, MAC, vendor (from nmap OUI database or arp-scan vendor list)
3. Attempts reverse DNS for each IP: `nslookup IP` or `dns.reverse()`
4. Loads `known-devices.json` and `blocked-devices.json`
5. Enriches each entry with `status: 'known' | 'unknown' | 'blocked'`
6. Writes response to OpenClaw shared storage key `openclaw:resp`

**Response shape:**
```json
{
  "status": "done",
  "ts": 1700000000000,
  "data": {
    "devices": [
      {
        "ip": "192.168.1.1",
        "mac": "aa:bb:cc:dd:ee:ff",
        "hostname": "router.local",
        "vendor": "Cisco Systems",
        "open_ports": [],
        "status": "known"
      }
    ]
  }
}
```

### deep-scan command

1. Receives `{ ip, mac }` params
2. Runs `nmap -sV -O --version-intensity 3 -T4 IP` (service + OS detection)
3. Parses open ports, service names, OS guess
4. Returns enriched device data

**Response shape:**
```json
{
  "status": "done",
  "ts": 1700000000000,
  "data": {
    "ip": "192.168.1.42",
    "open_ports": [22, 80, 443],
    "os_guess": "Linux 4.x",
    "services": [
      { "port": 22,  "name": "ssh",   "state": "open", "version": "OpenSSH 8.9" },
      { "port": 80,  "name": "http",  "state": "open", "version": "nginx 1.22" },
      { "port": 443, "name": "https", "state": "open", "version": "nginx 1.22" }
    ]
  }
}
```

### block-device command

1. Logs the device to `blocked-devices.json`
2. If `NETRECON_PUSH_TOKEN` is set, sends a Pushover push notification:
   `"NetRecon: Blocked 192.168.1.42 on your network"`
3. Optionally runs a user-supplied `block-hook.sh` for router-level ACL:
   ```bash
   # Example block-hook.sh — add to your router via SSH
   ssh admin@192.168.1.1 "ip route blackhole 192.168.1.42"
   ```

### whitelist-device command

1. Loads `known-devices.json`
2. Adds `{ mac → { name, ip, addedAt } }` entry
3. Writes back to disk

### unblock-device command

1. Removes MAC from `blocked-devices.json`
2. If block-hook exists, runs `unblock-hook.sh`

## Security considerations

- The skill only reads from `openclaw:cmd` shared storage (no inbound network sockets)
- nmap runs with your user privileges — it does not require root for ARP or ping sweep,
  but `-O` OS detection requires root/Administrator. Drop the `-O` flag if you prefer
  not to run nmap as root; OS guessing will be skipped.
- The block-hook.sh script is entirely optional and user-supplied. Review it before use.
- MAC addresses can be spoofed; treat "unknown" as a prompt to investigate, not proof
  of intrusion. Use the deep-scan to gather more evidence before blocking.
- Push notification credentials are stored in `.env` only — never sent to the R1 device.

## Permissions required

| Permission | Reason |
|------------|--------|
| Read local network interfaces | Find subnet to scan |
| Execute nmap, arp-scan | Device discovery |
| Write `known-devices.json`, `blocked-devices.json` | Persist whitelist/blocklist |
| Internet (optional) | Pushover push notifications only |

## Troubleshooting

**"No data returned from scanner"**
- Confirm OpenClaw is running: `openclaw status`
- Confirm the skill is installed: `openclaw skills list`
- Check `NETRECON_SUBNET` is set correctly in `.env`

**"0 devices found" but your network has devices**
- Try: `arp-scan --localnet` in a terminal — if it requires `sudo`, set the suid bit:
  `sudo chmod u+s $(which arp-scan)`
- On Windows, run the OpenClaw process as Administrator

**nmap: Operation not permitted**
- For OS detection (`-O`), nmap needs raw sockets. Either run as root/Administrator
  or remove the `-O` flag in `skill.js` (you lose OS guessing, everything else works).

**Deep scan times out**
- nmap service detection on a /24 takes 30-90 seconds per host with `-T4`.
  The R1 waits up to 90 seconds. If your network is slow, edit the `timeoutMs`
  in `skill.js` to a higher value, or switch nmap to `-T3`.
