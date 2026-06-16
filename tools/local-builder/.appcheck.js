
"use strict";

window.R1StatsConfig = { appName: 'Centipede R1', appIcon: '🐛' };

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 240;
canvas.height = 282;

let score = 0;
let highScore = 0;
let wave = 1;
let centipedes = [];
let mushrooms = [];
let bullets = [];
let cannonX = canvas.width / 2;
let gameRunning = true;

const SFX = {
  fire: new Audio('fire.wav'),
  hit: new Audio('hit.wav'),
  fanfare: new Audio('fanfare.wav')
};

async function loadHighScore() {
  try {
    highScore = await R1.storageGet('centipede_high_score') || 0;
  } catch (_) {}
}

async function saveHighScore() {
  try {
    if (score > highScore) {
      await R1.storageSet('centipede_high_score', score);
      highScore = score;
    }
  } catch (_) {}
}

function resetGame() {
  score = 0;
  wave = 1;
  centipedes = [];
  mushrooms = [];
  bullets = [];
  cannonX = canvas.width / 2;
  gameRunning = true;
  spawnCentipede();
}

function spawnCentipede() {
  const x = Math.random() * (canvas.width - 5);
  centipedes.push({ x, y: 0, length: wave });
}

function spawnMushroom() {
  const x = Math.random() * (canvas.width - 10);
  mushrooms.push({ x, y: canvas.height - 20 });
}

function updateGame() {
  if (!gameRunning) return;

  // Move bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y -= 5;
    if (bullets[i].y < 0) {
      bullets.splice(i, 1);
    }
  }

  // Move centipedes
  for (let i = centipedes.length - 1; i >= 0; i--) {
    centipedes[i].y += 2;
    if (centipedes[i].y > canvas.height) {
      gameRunning = false;
    }
  }

  // Check for collisions
  for (let i = bullets.length - 1; i >= 0; i--) {
    for (let j = centipedes.length - 1; j >= 0; j--) {
      if (bullets[i].x > centipedes[j].x && bullets[i].x < centipedes[j].x + 5 &&
          bullets[i].y > centipedes[j].y && bullets[i].y < centipedes[j].y + 10) {
        SFX.hit.play();
        score += centipedes[j].length;
        saveHighScore();
        if (centipedes[j].length > 1) {
          const half = Math.floor(centipedes[j].length / 2);
          centipedes.push({ x: centipedes[j].x, y: centipedes[j].y + 10, length: half });
          centipedes.push({ x: centipedes[j].x + 5, y: centipedes[j].y + 10, length: centipedes[j].length - half });
        }
        bullets.splice(i, 1);
        centipedes.splice(j, 1);
      }
    }
  }

  // Spawn new wave
  if (centipedes.length === 0) {
    SFX.fanfare.play();
    wave++;
    spawnCentipede();
  }

  // Move mushrooms
  for (let i = mushrooms.length - 1; i >= 0; i--) {
    if (mushrooms[i].y < canvas.height - 20) {
      mushrooms[i].y += 1;
    }
  }
}

function drawGame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw centipedes
  for (const centipede of centipedes) {
    ctx.fillStyle = 'lime';
    ctx.fillRect(centipede.x, centipede.y, 5, 10);
  }

  // Draw mushrooms
  for (const mushroom of mushrooms) {
    ctx.fillStyle = 'brown';
    ctx.fillRect(mushroom.x, mushroom.y, 10, 20);
  }

  // Draw bullets
  for (const bullet of bullets) {
    ctx.fillStyle = 'red';
    ctx.fillRect(bullet.x, bullet.y, 3, 5);
  }

  // Draw cannon
  ctx.fillStyle = 'blue';
  ctx.fillRect(cannonX - 10, canvas.height - 20, 20, 10);

  // Draw score and high score
  ctx.fillStyle = '#e8ddd4';
  ctx.font = '16px sans-serif';
  ctx.fillText(`Score: ${score}`, 10, 20);
  ctx.fillText(`High Score: ${highScore}`, 10, 40);
}

function gameLoop() {
  updateGame();
  drawGame();
  if (gameRunning) {
    requestAnimationFrame(gameLoop);
  }
}

window.addEventListener('sideClick', () => {
  SFX.fire.play();
  bullets.push({ x: cannonX, y: canvas.height - 20 });
});

window.addEventListener('scrollUp', () => {
  cannonX = Math.max(10, cannonX - 5);
});

window.addEventListener('scrollDown', () => {
  cannonX = Math.min(canvas.width - 10, cannonX + 5);
});

loadHighScore();
resetGame();
gameLoop();
