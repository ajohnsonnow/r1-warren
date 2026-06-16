---
name: chess-coach
description: Voice-powered chess skill for the Rabbit R1. Play games, train openings, solve timed tactics puzzles, and analyze positions by speaking moves aloud. Includes a five-level minimax AI engine and LLM-generated move commentary.
version: 1.0.0
author: rabbit-r1-skillz
---

# ChessCoach Skill

ChessCoach turns the Rabbit R1 into a hands-free chess companion. You speak moves in standard algebraic notation (SAN) or UCI format; the skill validates them, updates the board, and either responds with an AI move or provides spoken commentary on the position. At difficulty level 4 and above, the skill delegates move selection to an external Stockfish process via the `chess-engine` ocSend channel, giving you engine-strength opposition. At lower difficulty levels, an on-device minimax search handles move generation without any external dependency.

The skill covers four modes:

- **Play** — play a full game against the built-in AI at one of five difficulty levels.
- **Openings** — work through a named opening line with spoken move cues and explanations.
- **Tactics** — solve a timed tactics puzzle; the R1 reads the position and tracks your clock.
- **Analyze** — speak any position or paste a FEN string and receive LLM-generated commentary on the best plan.

---

## Commands

| Command | Description | Required params | Optional params |
|---|---|---|---|
| `new-game` | Start a new game against the AI | `difficulty` (1–5) | `color` (`white`/`black`, default `white`) |
| `move` | Submit a move in the current game | `san` (e.g. `e4`, `Nf3`) | — |
| `analyze` | Analyze a position and return the best plan | `fen` (FEN string) | `depth` (1–20, default 15) |
| `openings` | Start an opening training session | `name` (e.g. `sicilian-najdorf`) | — |
| `tactics` | Load a tactics puzzle | `puzzle-id` (string) | `time-limit` (seconds, default 60) |
| `hint` | Request a hint in an active game or puzzle | — | — |
| `resign` | Resign the current game | — | — |
| `status` | Read the current board state and FEN aloud | — | — |

---

## Prerequisites

### Node.js

Node.js 18 or later is required. Verify with:

```
node --version
```

Download from [nodejs.org](https://nodejs.org) if needed.

### OpenClaw daemon

The OpenClaw daemon must be running before starting the skill. OpenClaw routes `ocSend`/`ocReceive` messages between skills and registered external processes. Start it with:

```
openclaw start
```

Confirm it is healthy:

```
openclaw status
```

### Stockfish chess engine

Stockfish is required for difficulty level 4 and 5. At lower difficulty levels the on-device minimax engine is used and Stockfish is not required.

**Linux (Debian / Ubuntu):**

```
sudo apt update && sudo apt install stockfish
```

**macOS (Homebrew):**

```
brew install stockfish
```

**Windows:**

Using winget (Windows 10 build 1709+):

```
winget install Stockfish.Stockfish
```

Or download the Windows binary from [stockfishchess.org/download](https://stockfishchess.org/download), unzip it, and add the folder containing `stockfish.exe` to your `PATH` environment variable.

Verify the installation on all platforms:

```
stockfish
```

You should see a UCI prompt. Type `quit` to exit.

---

## Skill installation

1. Clone or copy the `chess-coach` directory into your R1 skills folder.

2. Install Node dependencies:

```
cd chess-coach
npm install
```

3. Register the `chess-engine` external process with OpenClaw so the skill can reach Stockfish:

```
openclaw register chess-engine --exec stockfish --protocol uci
```

4. Verify the registration:

```
openclaw list
```

`chess-engine` should appear in the output with status `ready`.

5. Load the skill into the R1 skill runner:

```
r1 skill load ./chess-coach
```

---

## How each command works

### `new-game`

Initializes a fresh board in the starting position. Internally stores a FEN string representing the current position and a move history array. When `difficulty` is 1–3, the skill uses an on-device minimax search with alpha-beta pruning to select moves. When `difficulty` is 4 or 5, after each user move the skill calls `ocSend` to delegate move selection to Stockfish (see [Stockfish integration](#stockfish-integration) below). The AI move is converted to SAN, appended to history, and spoken aloud by the R1.

### `move`

Accepts a move in standard algebraic notation or full UCI format (e.g. `e2e4`). The skill validates the move against the current position's legal move list. If valid, the board is updated; if invalid, the R1 reads "Illegal move, please try again." After a valid player move the skill checks for checkmate, stalemate, and draw conditions before requesting the AI reply.

### `analyze`

Accepts a FEN string describing any legal chess position. The skill sends the position to Stockfish at the requested depth (default 15), collects the top candidate move and evaluation score, and passes both to the LLM to generate spoken commentary explaining the strategic idea behind the best plan.

### `openings`

Loads a named opening line from the bundled opening book. The R1 reads each move, waits for the user to speak the expected reply, confirms correct responses, and corrects wrong ones with an explanation. Deviations from the main line are detected and the session forks into the appropriate variation.

### `tactics`

Loads a tactics puzzle by ID. The R1 reads the position description and starts a countdown timer. The user speaks candidate moves; the skill checks each against the puzzle solution tree. Correct moves advance to the next branch; incorrect moves are flagged immediately. On timeout or after the final move the skill reports the result and offers to explain the solution.

### `hint`

In an active game, `hint` calls `analyze` on the current position at depth 10 and speaks the suggested move without playing it. In a tactics session, `hint` reveals the first move of the solution and deducts time from the clock.

### `resign`

Ends the current game, speaks the final position evaluation, and offers to start a new game.

### `status`

Reads the current FEN string aloud and describes the material balance, whose turn it is, and any active check.

---

## Response shapes

### `move` response

```json
{
  "ok": true,
  "playerMove": "e4",
  "aiMove": "e5",
  "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2",
  "status": "ongoing",
  "commentary": "Black responds symmetrically, entering open-game territory."
}
```

`status` is one of `ongoing`, `checkmate`, `stalemate`, `draw-repetition`, `draw-fifty-move`, `draw-insufficient`.

### `analyze` response

```json
{
  "ok": true,
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
  "bestMove": "e5",
  "evaluation": "+0.15",
  "depth": 15,
  "commentary": "The position is roughly equal. Black's most principled reply is 1...e5, contesting the center immediately."
}
```

`evaluation` is in pawn units from White's perspective; `+` favors White, `-` favors Black. Forced-mate lines are reported as `#N` (e.g. `#3`).

### `tactics` response (on solution completion)

```json
{
  "ok": true,
  "puzzleId": "tct-00471",
  "solved": true,
  "movesPlayed": ["Rxf7", "Kxf7", "Qd5+"],
  "timeUsed": 34,
  "timeLimit": 60
}
```

### Error response (all commands)

```json
{
  "ok": false,
  "error": "ILLEGAL_MOVE",
  "message": "Nf6 is not legal in the current position.",
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
}
```

---

## Stockfish integration

### When Stockfish is called

Stockfish is invoked only when `difficulty >= 4`. At difficulty 1–3 the on-device minimax engine handles all move generation and Stockfish is never contacted.

The call site is at **line 1472** of `index.html`:

```js
ocSend('chess-engine', 'bestmove', { fen: currentFen, depth: difficultyDepth });
```

`difficultyDepth` maps difficulty to UCI search depth:

| Difficulty | UCI depth |
|---|---|
| 4 | 15 |
| 5 | 20 |

The skill waits up to **8000 ms** for the response (ocReceive timeout set at line 1473). If no response arrives within that window the skill falls back to the minimax engine and logs a warning.

### How OpenClaw spawns Stockfish

When the `chess-engine` skill channel receives a `bestmove` command, OpenClaw spawns Stockfish as a child process (or reuses a warm instance), sends UCI commands over stdin, and returns the `bestmove` token from stdout.

The UCI exchange looks like this:

```
uci
isready
position fen <fen>
go depth <depth>
```

OpenClaw reads stdout line by line until it sees a line beginning with `bestmove`, extracts the move token, and delivers it back through the ocReceive callback.

### Parsing the `bestmove` output

The raw Stockfish output line looks like:

```
bestmove e2e4 ponder e7e5
```

OpenClaw strips the `ponder` clause and returns only the UCI move string (`e2e4`). The skill converts this to SAN using the board's legal-move list before speaking it aloud.

---

## Configuration

Configuration lives in `chess-coach/config.json`. All fields are optional; defaults are shown.

```json
{
  "stockfishPath": "stockfish",
  "minDepth": 10,
  "maxDepth": 20,
  "ocReceiveTimeout": 8000,
  "llmCommentary": true,
  "language": "en-US",
  "speechRate": 1.0
}
```

| Field | Type | Default | Description |
|---|---|---|---|
| `stockfishPath` | string | `"stockfish"` | Absolute path to the Stockfish binary, or just `"stockfish"` if it is on `PATH`. |
| `minDepth` | number | `10` | Minimum UCI search depth used for hints. |
| `maxDepth` | number | `20` | Maximum UCI search depth (difficulty 5). |
| `ocReceiveTimeout` | number | `8000` | Milliseconds to wait for a Stockfish response before falling back to minimax. |
| `llmCommentary` | boolean | `true` | Whether to generate LLM commentary after each AI move. Set to `false` to reduce latency. |
| `language` | string | `"en-US"` | BCP-47 language tag for TTS output. |
| `speechRate` | number | `1.0` | TTS speech rate multiplier (0.5–2.0). |

---

## Security

**Stockfish runs as a local child process.** No FEN data or game history leaves the device unless `llmCommentary` is enabled, in which case position FEN strings are sent to the configured LLM endpoint. If you are playing sensitive or private games, set `llmCommentary: false` in `config.json`.

**Input validation.** All move strings received from voice recognition are validated against the legal-move list for the current position before being applied. Malformed FEN strings passed to `analyze` are rejected with a `INVALID_FEN` error before reaching Stockfish.

**OpenClaw channel scope.** The `chess-engine` channel is registered as read-only by Stockfish — it can only receive position queries and return move strings. It has no file-system or network access of its own.

**No remote code execution surface.** Stockfish receives only `position fen <fen>` and `go depth <n>` commands. No shell metacharacters in FEN strings are passed to a shell; OpenClaw writes to the child process stdin directly without invoking a shell interpreter.

---

## Troubleshooting

### "chess-engine channel not found"

OpenClaw cannot find the `chess-engine` registration. Run:

```
openclaw list
```

If `chess-engine` is missing, re-register it:

```
openclaw register chess-engine --exec stockfish --protocol uci
```

If it appears but shows `error`, check that Stockfish is on `PATH`:

```
stockfish
```

### "ocReceive timeout after 8000 ms"

Stockfish did not return a move within the timeout window. Possible causes:

- Stockfish binary is not found or is taking too long at the requested depth. Lower `maxDepth` in `config.json`.
- The OpenClaw daemon is not running. Run `openclaw status` and restart if needed.
- The device is under heavy load. The skill will automatically fall back to the minimax engine and log a warning — gameplay will continue uninterrupted.

### "Illegal move" when the move looks correct

Voice recognition may have transcribed the move incorrectly (e.g. "night" instead of "knight"). Speak slowly and use the full piece name: "knight f3", "bishop c4". You can also spell out moves: "N-F-3".

### LLM commentary is slow or absent

Commentary requires a network connection to the configured LLM endpoint. If you are offline or the endpoint is slow, set `llmCommentary: false` in `config.json` to disable it. The skill functions fully without commentary.

### Stockfish gives a different move than expected

This is normal. At depth 15–20 Stockfish explores millions of positions. The move it selects is engine-optimal for the given depth, which may differ from what human guides recommend. Use the `analyze` command with a shallower depth if you want a more human-style suggestion.

### Windows: `winget` not found

`winget` ships with Windows 10 build 1709 and later. If it is missing, update Windows or download the Stockfish Windows binary directly from [stockfishchess.org/download](https://stockfishchess.org/download), unzip, and add the folder to your `PATH` via **System Properties > Environment Variables**.
