
(function () {
    "use strict";
    window.R1StatsConfig = { appName: 'ZZT', appIcon: '🙂' };
    const $ = (id) => document.getElementById(id[0] === '#' ? id.slice(1) : id);
    const cv = $('board'), ctx = cv.getContext('2d');
    const COLS = 16, ROWS = 13, CELL = 14;
    cv.width = COLS * CELL; cv.height = ROWS * CELL;

    // Game state
    const G = {
        px: 1, py: 1, dir: [1, 0], health: 100, gems: 0, score: 0,
        ammo: 0, keys: { red: 0, blue: 0, green: 0 }, over: false,
        board: 0, best: 0, message: '', screen: 'title'
    };

    // Tile set
    const TILES = {
        ' ': { glyph: ' ', color: '#000' },
        '█': { glyph: '█', color: '#888' },
        '▓': { glyph: '▓', color: '#a64' },
        '♦': { glyph: '♦', color: '#0ff' },
        '§': { glyph: '§', color: '#bbb' },
        '▲': { glyph: '▲', color: '#f44' },
        '╬': { glyph: '╬', color: '#f44' },
        'O': { glyph: 'O', color: '#a64' },
        '~': { glyph: '~', color: '#48f' },
        'Ω': { glyph: 'Ω', color: '#f33' },
        '☼': { glyph: '☼', color: '#ff0' }
    };

    // Pristine boards (16x13). Working copy is cloned per run so replays start fresh.
    const BOARDS_SRC = [
        [
            "████████████████",
            "█              █",
            "█  ♦   ♦   ♦   █",
            "█  ▓▓▓▓  ▓▓▓▓  █",
            "█              █",
            "█              █",
            "█  ♦    ♦   ♦  █",
            "█              █",
            "█  ♦       ♦   █",
            "█  ▓▓▓▓  ▓▓▓▓  █",
            "█      ♦       █",
            "█ §           ☼█",
            "████████████████"
        ],
        [
            "████████████████",
            "█              █",
            "█ ▲         §  █",
            "█  ♦      Ω▓   █",
            "█          ▓   █",
            "█          ▓   █",
            "█ ♦      O  ♦  █",
            "█   ♦      ♦   █",
            "█              █",
            "█▓▓▓▓▓▓╬▓▓▓▓▓▓▓█",
            "█              █",
            "█      ☼       █",
            "████████████████"
        ],
        [
            "████████████████",
            "█      ☼       █",
            "█ §♦        ♦§ █",
            "█   Ω      Ω   █",
            "█              █",
            "█              █",
            "█~~~~~~  ~~~~~~█",
            "█              █",
            "█              █",
            "█      Ω       █",
            "█ §♦        ♦  █",
            "█      ♦♦      █",
            "████████████████"
        ]
    ];
    const START = [[1, 1], [1, 1], [1, 11]];
    let BOARDS = BOARDS_SRC.map((b) => b.slice());
    function resetBoards() { BOARDS = BOARDS_SRC.map((b) => b.slice()); }

    // Tiles that block walking. Bullets are handled separately in shoot().
    const SOLID = new Set(['█', '▓', '~', 'O']);

    function setTile(x, y, ch) {
        const row = BOARDS[G.board][y].split('');
        row[x] = ch;
        BOARDS[G.board][y] = row.join('');
    }

    // ---- rendering ----
    function renderStats() {
        const el = $('stats');
        if (el) el.textContent = `♥${G.health} ♦${G.gems} ⚷${G.keys.red} ►${G.ammo} ★${G.score}`;
    }
    function renderMessage(msg) {
        const el = $('message');
        if (el) el.textContent = msg || '';
    }

    function centerText(lines, color) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cx = cv.width / 2;
        let y = cv.height / 2 - (lines.length - 1) * 11;
        for (const [text, size, c] of lines) {
            ctx.fillStyle = c || color || '#fff';
            ctx.font = size + 'px monospace';
            ctx.fillText(text, cx, y);
            y += 22;
        }
    }

    function render() {
        if (G.screen === 'title') {
            centerText([['ZZT', 22, '#ff0'], ['BEST ' + G.best, 12, '#cda'], ['PTT to start', 11, '#8fb']]);
            renderStats(); renderMessage('');
            return;
        }
        if (G.screen === 'win') {
            centerText([['YOU WIN!', 20, '#0fa'], ['SCORE ' + G.score, 12, '#cda'], ['PTT to play again', 10, '#8fb']]);
            return;
        }
        if (G.screen === 'over') {
            centerText([['GAME OVER', 18, '#f33'], ['SCORE ' + G.score, 12, '#cda'], ['PTT to restart', 11, '#8fb']]);
            return;
        }

        const board = BOARDS[G.board];
        if (!board) return;
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '13px monospace';
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                const tile = board[y][x];
                const def = TILES[tile];
                if (!def || tile === ' ') continue;
                ctx.fillStyle = def.color;
                ctx.fillText(def.glyph, x * CELL + CELL / 2, y * CELL + CELL / 2 + 1);
            }
        }
        // player on top
        ctx.fillStyle = '#fff';
        ctx.fillText('☺', G.px * CELL + CELL / 2, G.py * CELL + CELL / 2 + 1);

        renderStats();
        renderMessage(G.message);
    }

    // ---- helpers ----
    function inBounds(x, y) { return x >= 0 && x < COLS && y >= 0 && y < ROWS; }
    function walkable(x, y) {
        if (!inBounds(x, y)) return false;
        return !SOLID.has(BOARDS[G.board][y][x]);
    }
    function flashLED(c) { setLED(c); setTimeout(() => { if (!G.over && G.screen === 'play') setLED('green'); }, 400); }

    function hurt(n) {
        G.health -= n;
        flashLED('red');
        if (G.health <= 0) { G.health = 0; endGame('over'); return; }
        render();
    }

    function endGame(which) {
        G.over = (which === 'over');
        G.screen = which;
        speak(which === 'win' ? 'You win!' : 'Game over');
        setLED(which === 'win' ? 'teal' : 'red');
        saveState();
        render();
    }

    function advanceBoard() {
        G.board++;
        if (G.board >= BOARDS.length) { endGame('win'); return; }
        const s = START[G.board];
        G.px = s[0]; G.py = s[1];
        G.message = 'Board ' + (G.board + 1);
        speak('Board ' + (G.board + 1));
        flashLED('amber');
        render();
    }

    // ---- movement ----
    function step(dx, dy) {
        if (G.over || G.screen !== 'play') return;
        if (dx !== 0 || dy !== 0) G.dir = [dx, dy];   // face the way we move (for shooting)

        const nx = G.px + dx, ny = G.py + dy;
        if (!inBounds(nx, ny)) return;
        const tile = BOARDS[G.board][ny][nx];

        switch (tile) {
            case '♦': G.gems++; G.score += 10; setTile(nx, ny, ' '); G.message = '+10'; break;
            case '§': G.ammo += 5; setTile(nx, ny, ' '); G.message = '+5 ammo'; break;
            case '▲': G.keys.red++; setTile(nx, ny, ' '); G.message = 'Got a key'; break;
            case '╬':
                if (G.keys.red > 0) { G.keys.red--; setTile(nx, ny, ' '); G.message = 'Door opens'; }
                else { G.message = 'You need a key!'; flashLED('red'); return; }
                break;
            case 'Ω': hurt(10); return;                 // bump the lion: take damage, stay put
            case '☼': advanceBoard(); return;
            case 'O': {
                const bx = nx + dx, by = ny + dy;
                if (walkable(bx, by) && BOARDS[G.board][by][bx] === ' ') { setTile(nx, ny, ' '); setTile(bx, by, 'O'); }
                else return;                            // boulder can't move -> blocked
                break;
            }
            default:
                if (SOLID.has(tile)) return;            // wall / breakable / water
        }

        G.px = nx; G.py = ny;
        render();
    }

    function shoot() {
        if (G.over || G.screen !== 'play') return;
        if (G.ammo <= 0) { G.message = 'No ammo'; render(); speak('No ammo.'); return; }
        G.ammo--;
        const [dx, dy] = G.dir;
        let x = G.px + dx, y = G.py + dy;
        while (inBounds(x, y)) {
            const tile = BOARDS[G.board][y][x];
            if (tile === '▓') { setTile(x, y, ' '); break; }       // breakable wall
            if (tile === 'Ω') { G.score += 20; setTile(x, y, ' '); G.message = 'Hit!'; break; }
            if (tile === '█' || tile === '~' || tile === 'O' || tile === '╬') break;  // bullet stops
            x += dx; y += dy;
        }
        render();
    }

    function cycleFacing(dir) {
        if (G.over || G.screen !== 'play') return;
        const [dx, dy] = G.dir;
        G.dir = dir === 1 ? [-dy, dx] : [dy, -dx];      // rotate facing 90deg
        speak('Turn.');
        render();
    }

    function enemyTick() {
        if (G.over || G.screen !== 'play') return;
        const board = BOARDS[G.board];
        const lions = [];
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (board[y][x] === 'Ω') lions.push([x, y]);
        for (const [x, y] of lions) {
            if (BOARDS[G.board][y][x] !== 'Ω') continue;            // killed/moved already
            const dx = G.px - x, dy = G.py - y;
            let mx = x, my = y;
            if (Math.abs(dx) >= Math.abs(dy)) { if (dx !== 0) mx += dx > 0 ? 1 : -1; }
            else { if (dy !== 0) my += dy > 0 ? 1 : -1; }
            if (mx === G.px && my === G.py) {
                hurt(10);
                if (G.over) return;
                continue;
            }
            if (inBounds(mx, my) && BOARDS[G.board][my][mx] === ' ') { setTile(x, y, ' '); setTile(mx, my, 'Ω'); }
        }
        render();
    }

    // ---- persistence ----
    async function saveState() {
        if (G.score > G.best) G.best = G.score;
        await R1.storageSet('zzt_best', G.best);
    }
    async function loadState() {
        const best = await R1.storageGet('zzt_best');
        if (typeof best === 'number') G.best = best;
    }

    // ---- run control ----
    async function startGame() {
        resetBoards();
        G.over = false; G.screen = 'play';
        G.board = 0; G.health = 100; G.gems = 0; G.score = 0; G.ammo = 0;
        G.keys = { red: 0, blue: 0, green: 0 };
        G.dir = [1, 0];
        const s = START[0]; G.px = s[0]; G.py = s[1];
        G.message = 'Board 1';
        speak('Board 1'); setLED('green'); render();
    }
    function toTitle() {
        G.over = false; G.screen = 'title'; G.message = '';
        setLED('green'); render();
    }

    // ---- init / input ----
    async function init() {
        await loadState();

        // swipe = move (primary input on R1); shared helper, never preventDefaults
        R1.onSwipe((dir) => {
            if (G.screen !== 'play') return;
            const m = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
            if (m) step(m[0], m[1]);
        });

        // PTT: start / shoot / restart depending on screen
        window.addEventListener('sideClick', () => {
            if (G.screen === 'title') startGame();
            else if (G.screen === 'win' || G.screen === 'over') toTitle();
            else shoot();
        });

        // scroll wheel: turn in place
        window.addEventListener('scrollUp', () => cycleFacing(-1));
        window.addEventListener('scrollDown', () => cycleFacing(1));

        // long-press: quit to title
        window.addEventListener('longPressStart', () => { if (G.screen === 'play') toTitle(); });

        // desktop/emulator convenience only (one step per press)
        window.addEventListener('keydown', (e) => {
            if (G.screen !== 'play') {
                if (e.key === 'Enter' || e.key === ' ') {
                    if (G.screen === 'title') startGame(); else toTitle();
                } else {
                    speak(G.screen === 'title' ? 'Press PTT to start.' : 'Game over.');
                }
                return;
            }
            const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
            if (m) step(m[0], m[1]);
            else if (e.key === ' ') shoot();
        });

        setInterval(() => { if (!G.over && G.screen === 'play') enemyTick(); }, 320);
        setLED('green');
        render();
    }

    if (location.search.includes('zzttest')) window.__zzt = { G, getBoards: () => BOARDS, START };  // test-only handle, inert in production
    init();
})();
    