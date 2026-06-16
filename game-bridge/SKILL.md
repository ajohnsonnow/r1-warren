---
name: game-bridge
description: Physical R1 game companion — routes in-character voice commands to games via RCON or MCP bridge, pushes game events back to the R1 LED and TTS, and identifies items/creatures via camera + LLM lore generation
version: 1.0.0
author: rabbit-r1-skillz
---

# GameBridge — OpenClaw Skill

GameBridge turns your R1 into an in-world artifact: a communicator, scanner, or quest device that talks directly to your game. Voice commands spoken on the R1 route through OpenClaw to the game, and the game pushes state updates back (quests, health, threat alerts) to the R1's LED and TTS in real time.

## How it works

1. R1 displays the active game profile with current quest, health/resources, and level
2. Press PTT → speak a command → OpenClaw routes it to the game via RCON (Minecraft) or an MCP bridge (any game)
3. The game responds with text; R1 reads it aloud and updates the display
4. Game events pushed via OpenClaw (danger, quest completion, special events) trigger LED patterns and spoken announcements
5. Long-press PTT on home → R1 AI generates an in-character dramatic narration of the current moment
6. Long-press PTT on the scan screen → camera captures on-screen item/creature; LLM identifies it with in-world lore saved to the encyclopedia
7. Scroll on home cycles between game profiles without going through a menu

## Supported game modes

| Profile | Bridge | Notes |
|---|---|---|
| Minecraft | RCON | Requires a Minecraft server with RCON enabled |
| Generic MCP | MCP | Any game with an MCP-compatible tool server |
| Dungeon Crawler | MCP | Optimized command vocabulary for dungeon games |
| Space Sim | MCP | Navigation, shields, cargo, mission vocabulary |

Custom profiles can be added by editing `GAME_PROFILES` in `index.html`.

## Prerequisites

### Required

- **Node.js 20+** on your local machine
- **OpenClaw CLI** installed and running (`openclaw serve`)
- An **Anthropic API key** for camera identification

### Game-specific requirements

**Minecraft (RCON):**
- Minecraft Java Edition server (local or remote) with RCON enabled
- In `server.properties`: `enable-rcon=true`, `rcon.port=25575`, `rcon.password=yourpassword`
- The server may be single-player with LAN opened, or a full dedicated server

**Generic MCP / other games:**
- A game with an MCP tool server or REST API running locally
- The bridge skill forwards commands to `http://localhost:{MCP_PORT}` by default

## Local setup

### 1. Install dependencies

```bash
cd ~/.openclaw/skills/game-bridge
npm install @anthropic-ai/sdk rcon-client axios dotenv
```

### 2. Configure environment

Create `~/.openclaw/skills/game-bridge/.env`:

```env
# Required
ANTHROPIC_API_KEY=sk-ant-...

# Minecraft RCON (if using Minecraft profile)
RCON_HOST=localhost
RCON_PORT=25575
RCON_PASSWORD=yourpassword

# Generic MCP bridge (if using Generic/Dungeon/Space profiles)
MCP_HOST=localhost
MCP_PORT=8765

# Optional — AI companion and camera identification models
AI_MODEL=claude-sonnet-4-6
VISION_MODEL=claude-sonnet-4-6
```

### 3. Register the skill

Add to `~/.openclaw/openclaw.config.json`:

```json
{
  "skills": [
    {
      "name": "game-bridge",
      "path": "~/.openclaw/skills/game-bridge/skill.js",
      "description": "Game companion — RCON/MCP bridge, event push, camera ID, AI narration"
    }
  ]
}
```

### 4. Create the skill file

Create `~/.openclaw/skills/game-bridge/skill.js`:

```javascript
"use strict";
require("dotenv").config({ path: __dirname + "/.env" });

const Anthropic = require("@anthropic-ai/sdk");
const { Rcon }  = require("rcon-client");
const axios     = require("axios");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Command handlers by game / bridge type ────────────────────────────────
module.exports = async function gameBridge(command, params, storage) {
  switch (command) {
    case "ping":
      return handlePing(params);
    case "command":
      return handleCommand(params);
    case "camera_scan":
      return handleCameraScan(params, storage);
    default:
      return { error: `Unknown command: ${command}` };
  }
};

// ── Ping: test connection to game ──────────────────────────────────────────
async function handlePing(params) {
  const { gameId, bridge } = params;
  try {
    if (bridge === "rcon") {
      const rcon = await connectRcon();
      const out  = await rcon.send("/time query daytime");
      await rcon.end();
      return { connected: true, message: `Minecraft online. ${out}` };
    }
    const resp = await axios.get(`http://${process.env.MCP_HOST}:${process.env.MCP_PORT}/ping`, { timeout: 3000 });
    return { connected: resp.status === 200, message: "MCP bridge online." };
  } catch (_) {
    return { connected: false, message: "Game not reachable." };
  }
}

// ── Route command to game ──────────────────────────────────────────────────
async function handleCommand(params) {
  const { gameId, bridge, command, text, gameState } = params;

  try {
    if (bridge === "rcon") {
      return await routeMinecraftCommand(command, text, gameState);
    }
    return await routeMcpCommand(gameId, command, text, gameState);
  } catch (err) {
    return { response: `Command failed: ${err.message}`, error: err.message };
  }
}

// ── Minecraft RCON command routing ─────────────────────────────────────────
async function routeMinecraftCommand(command, text, gameState) {
  const rcon = await connectRcon();
  let response = "";
  let updates  = {};

  try {
    switch (command) {
      case "scan_area": {
        const entities = await rcon.send("/list");
        const time     = await rcon.send("/time query daytime");
        const weather  = await rcon.send("/weather query");
        response = `${entities}. ${timeLabel(time)}. Weather: ${weather}.`;
        break;
      }
      case "inventory": {
        // Minecraft doesn't expose full inventory via RCON — describe what we know
        response = "Inventory check sent. Open your inventory (E) to see items.";
        break;
      }
      case "quest_active": {
        response = gameState?.quest && gameState.quest !== "No quest active"
          ? `Current goal: ${gameState.quest}`
          : "No active advancement tracked. Check your advancement log (L).";
        break;
      }
      case "coords": {
        const pos = await rcon.send("/data get entity @p Pos");
        updates.lvl = parseCoords(pos);
        response    = `Position: ${updates.lvl || "unknown"}.`;
        break;
      }
      case "health": {
        const hp   = await rcon.send("/data get entity @p Health");
        const food = await rcon.send("/data get entity @p FoodLevel");
        const hpVal   = parseFloat(hp?.match(/[\d.]+/)?.[0] ?? "0");
        const foodVal = parseFloat(food?.match(/[\d.]+/)?.[0] ?? "0");
        updates.hp  = Math.round((hpVal / 20) * 100);
        updates.res = Math.round((foodVal / 20) * 100);
        response    = `Health: ${updates.hp}%. Food: ${updates.res}%.`;
        break;
      }
      case "spawn_info": {
        const biome = await rcon.send("/locate biome minecraft:plains");
        const time2 = await rcon.send("/time query daytime");
        response = `${timeLabel(time2)}. ${biome || "Biome data unavailable."}.`;
        break;
      }
      case "nearby_players": {
        const list = await rcon.send("/list");
        response = list || "No player list available.";
        break;
      }
      case "weather": {
        const w = await rcon.send("/weather query");
        response = `Weather: ${w || "unknown"}.`;
        break;
      }
      case "time": {
        const t = await rcon.send("/time query daytime");
        response = timeLabel(t);
        break;
      }
      case "equip_shield": {
        response = "Equip your shield from the hotbar. Shields block in the offhand slot.";
        break;
      }
      case "home_tp": {
        await rcon.send("/tp @p 0 64 0");
        response = "Teleporting to world origin. Set your home with /sethome in a plugin.";
        break;
      }
      default: {
        response = await freeTextMinecraft(text, rcon);
      }
    }
  } finally {
    await rcon.end().catch(() => {});
  }

  return { response, ...updates };
}

// ── MCP bridge command routing ─────────────────────────────────────────────
async function routeMcpCommand(gameId, command, text, gameState) {
  const base = `http://${process.env.MCP_HOST}:${process.env.MCP_PORT}`;
  try {
    const resp = await axios.post(`${base}/command`, {
      gameId, command, text, gameState,
    }, { timeout: 15000 });
    return resp.data;
  } catch (_) {
    // MCP bridge not available — use LLM to generate in-character response
    return await llmFallbackResponse(command, text, gameId, gameState);
  }
}

// ── LLM fallback (no MCP bridge) ──────────────────────────────────────────
async function llmFallbackResponse(command, text, gameId, gameState) {
  const gameNames = {
    generic:   "a generic adventure game",
    dungeons:  "a dungeon crawler",
    space:     "a space simulator",
  };
  const gameName = gameNames[gameId] || gameId;

  const prompt = `You are an in-game AI assistant for ${gameName}.
The player said: "${text}"
Current game state: Quest="${gameState?.quest || "none"}", HP=${gameState?.hp || "unknown"}%

Respond in 1-2 sentences, in-character as if you are the game's HUD or companion AI.
Be specific and useful. Do not break immersion.`;

  try {
    const msg = await anthropic.messages.create({
      model:      process.env.AI_MODEL || "claude-sonnet-4-6",
      max_tokens: 150,
      messages:   [{ role: "user", content: prompt }],
    });
    const response = msg.content[0]?.text?.trim() || "Command acknowledged.";
    return { response, source: "ai-companion" };
  } catch (_) {
    return { response: `Acknowledged: ${text}`, source: "fallback" };
  }
}

// ── Camera scan / LLM item identification ─────────────────────────────────
async function handleCameraScan(params, storage) {
  const { gameId, gameState } = params;

  // In production, the R1 camera capture arrives as a base64 image in params.image
  // For now, use the game context to generate lore via LLM
  const imageData = params.image || null;

  const gameNames = {
    minecraft: "Minecraft",
    generic:   "an adventure game",
    dungeons:  "a dungeon crawler",
    space:     "a space simulator",
  };
  const gameName = gameNames[gameId] || gameId;

  let subject = params.subject || null;
  let loreText = "";

  try {
    if (imageData) {
      // Vision-capable model for actual screenshot
      const msg = await anthropic.messages.create({
        model:      process.env.VISION_MODEL || "claude-sonnet-4-6",
        max_tokens: 300,
        messages: [{
          role:    "user",
          content: [
            {
              type:   "image",
              source: { type: "base64", media_type: "image/jpeg", data: imageData },
            },
            {
              type: "text",
              text: `This is a screenshot from ${gameName}. Identify the item, creature, or object in focus.
Return JSON: {"subject":"<name>","tag":"<category>","lore":"<2-3 sentence in-world description>"}.
Respond only with valid JSON.`,
            },
          ],
        }],
      });
      const raw = msg.content[0]?.text?.trim() || "{}";
      const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] || "{}");
      subject  = parsed.subject || "Unknown item";
      loreText = parsed.lore    || "A mysterious artifact.";
      return { subject, tag: parsed.tag || gameName, lore: loreText };
    }

    // No image — generate lore from game context using current quest/state
    const prompt = `You are a lore generator for ${gameName}.
Current context: Quest="${gameState?.quest || "none"}", Area context from player scanning.
Generate lore for an interesting item or creature the player might encounter right now.
Return JSON: {"subject":"<name>","tag":"<category>","lore":"<2-3 sentence in-world description>"}.
Respond only with valid JSON.`;

    const msg = await anthropic.messages.create({
      model:      process.env.AI_MODEL || "claude-sonnet-4-6",
      max_tokens: 200,
      messages:   [{ role: "user", content: prompt }],
    });
    const raw    = msg.content[0]?.text?.trim() || "{}";
    const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] || "{}");
    subject  = parsed.subject || "Scanned Item";
    loreText = parsed.lore    || "An item of unknown origin.";
    return { subject, tag: parsed.tag || gameName, lore: loreText };
  } catch (err) {
    return {
      subject: subject || "Unknown",
      tag:     gameName,
      lore:    `A ${gameName} artifact. Details unavailable: ${err.message}`,
    };
  }
}

// ── RCON helpers ───────────────────────────────────────────────────────────
async function connectRcon() {
  const rcon = new Rcon({
    host:     process.env.RCON_HOST     || "localhost",
    port:     parseInt(process.env.RCON_PORT || "25575", 10),
    password: process.env.RCON_PASSWORD || "",
    timeout:  5000,
  });
  await rcon.connect();
  return rcon;
}

function timeLabel(timeStr) {
  const ticks = parseInt(timeStr?.match(/\d+/)?.[0] ?? "6000", 10);
  if (ticks < 1000)  return "Dawn is breaking.";
  if (ticks < 6000)  return "Morning. Mobs are clearing.";
  if (ticks < 12000) return "Midday. Safe to travel.";
  if (ticks < 13000) return "Dusk approaching. Find shelter soon.";
  if (ticks < 18000) return "Night. Mobs are spawning.";
  return "Deep night. Stay alert.";
}

function parseCoords(posStr) {
  const nums = posStr?.match(/-?[\d.]+/g);
  if (!nums || nums.length < 3) return null;
  const x = Math.round(parseFloat(nums[0]));
  const y = Math.round(parseFloat(nums[1]));
  const z = Math.round(parseFloat(nums[2]));
  return `${x}, ${y}, ${z}`;
}

async function freeTextMinecraft(text, rcon) {
  // Try to interpret free-text as a slash command
  const lower = text.toLowerCase();
  if (lower.includes("give") || lower.includes("spawn")) {
    return "Cheat commands are disabled. Use the game console for admin commands.";
  }
  try {
    const result = await rcon.send(`/say ${text.slice(0, 100)}`);
    return result || "Command sent to chat.";
  } catch (_) {
    return "Command not recognized. Try: scan, inventory, health, or coords.";
  }
}
```

### 5. Push game events to R1

To push events from your game to the R1 device, write to the `gb:events` key in OpenClaw shared storage. The R1 polls this every 15 seconds.

Event format:
```javascript
await storage.set("gb:events", JSON.stringify({
  list: [
    {
      ts:   Date.now(),
      data: {
        event:   "danger",            // "danger" | "quest" | "special"
        message: "Creeper nearby!",
        hp:      75,
        res:     60,
        quest:   "Find diamonds",
        connected: true,
      }
    }
  ]
}));
```

For real-time pushes, use the OpenClaw plugin message API:
```javascript
await openclaw.pushToDevice({
  type:    "gb-event",
  payload: {
    event:   "quest",
    message: "Quest complete: Find the lost village",
    quest:   "Explore the ruins",
  }
});
```

### 6. Start OpenClaw

```bash
openclaw serve
```

You should see `game-bridge` listed in the registered skills output. Open your game, then press PTT on the R1 and speak a command.

## Command reference

### `ping`

Tests connectivity to the game. Sent automatically on R1 boot.

| Field | Type | Description |
|---|---|---|
| `gameId` | string | Profile ID (`minecraft`, `generic`, `dungeons`, `space`) |
| `bridge` | string | `rcon` or `mcp` |

**Response:** `{ connected: boolean, message: string }`

### `command`

Routes a voice command to the game.

| Field | Type | Description |
|---|---|---|
| `gameId` | string | Active game profile ID |
| `bridge` | string | Bridge type |
| `command` | string | Canonical command ID (e.g. `scan_area`, `inventory`) |
| `text` | string | Original spoken text |
| `gameState` | object | Current R1-side game state (quest, hp, res, lvl) |

**Response:**

| Field | Type | Description |
|---|---|---|
| `response` | string | Text to display and speak on R1 |
| `hp` | number | Updated health percentage (0–100), optional |
| `res` | number | Updated resource percentage (0–100), optional |
| `lvl` | string | Updated level/position string, optional |
| `quest` | string | Updated active quest text, optional |
| `inventory` | array | Item list for inventory screen, optional |
| `danger` | boolean | Triggers danger LED pattern if true |
| `source` | string | `"game"`, `"rcon"`, `"mcp"`, `"ai-companion"` |

### `camera_scan`

Identifies an item or creature via camera screenshot + LLM vision.

| Field | Type | Description |
|---|---|---|
| `gameId` | string | Active game profile ID |
| `image` | string | Base64-encoded JPEG screenshot (optional; context-only if absent) |
| `gameState` | object | Current game state for context |

**Response:**

| Field | Type | Description |
|---|---|---|
| `subject` | string | Identified item/creature name |
| `tag` | string | Category tag (e.g. `"hostile mob"`, `"rare weapon"`) |
| `lore` | string | 2–3 sentence in-world description |

## LED color mapping

| Color | Game meaning |
|---|---|
| Green | Safe — health full, no threats |
| Red | Danger — threat detected, low health |
| Amber | Quest update — objective changed or completed |
| Blue | Listening / magic / special ability |
| Teal | AI narration / lore mode |
| Off | Disconnected / idle |

Colors are per-profile configurable in `GAME_PROFILES[].ledSafe/ledDanger/ledQuest/ledMagic`.

## Troubleshooting

**R1 shows "Bridge timeout" / red LED**
- Confirm `openclaw serve` is running on your local machine
- For Minecraft: verify RCON is enabled in `server.properties` and the password matches your `.env`
- For MCP games: confirm the MCP server is running on the configured port
- Both devices must be on the same network

**Commands return AI fallback responses instead of game data**
- The MCP bridge at `MCP_HOST:MCP_PORT` is not responding — check that your game's MCP server is running
- For Minecraft, ensure the server is online and RCON credentials are correct

**Camera scan generates lore but doesn't identify the right item**
- If no image is provided (camera capture not yet implemented), lore is generated from game context only
- With a real screenshot, ensure `VISION_MODEL` is set to a vision-capable model

## Security notes

- RCON passwords are stored only in `.env` on your local machine. Never commit `.env` to source control.
- The skill runs entirely on your local machine. No game data is sent to third parties except the configured LLM provider for identification and narration.
- OpenClaw communicates over localhost by default. Do not expose the OpenClaw port to the internet.
- Camera screenshots (if used) are processed locally by the LLM API call and not stored by this skill.
