const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const killsEl = document.getElementById("kills");
const healthEl = document.getElementById("health");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");

const WIDTH = 800;
const HEIGHT = 600;
const ENEMIES_TO_CLEAR_LEVEL = 10;

let player;
let bullets = [];
let enemies = [];
let score = 0;
let level = 1;
let kills = 0;
let spawnCounter = 0;
let shootCooldown = 0;
let gameState = "ready";
let keys = {};
let lastFrameTime = 0;

function resetPlayer() {
  player = {
    x: WIDTH / 2 - 21,
    y: HEIGHT - 90,
    width: 42,
    height: 42,
    health: 5,
    speed: 5
  };
}

function updateHud() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  killsEl.textContent = `${kills} / ${ENEMIES_TO_CLEAR_LEVEL}`;
  healthEl.textContent = Array.from(
    { length: 5 },
    (_, index) => index < player.health ? "♥" : "♡"
  ).join(" ");
}

function showOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  startBtn.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function startNewGame() {
  resetPlayer();
  bullets = [];
  enemies = [];
  score = 0;
  level = 1;
  kills = 0;
  spawnCounter = 0;
  shootCooldown = 0;
  gameState = "playing";
  updateHud();
  hideOverlay();
}

function startNextLevel() {
  level += 1;
  kills = 0;
  spawnCounter = 0;
  shootCooldown = 0;
  bullets = [];
  enemies = [];
  resetPlayer(); // Restore health to five hearts for each new level.
  gameState = "playing";
  updateHud();
  hideOverlay();
}

function togglePause() {
  if (gameState === "playing") {
    gameState = "paused";
    showOverlay("PAUSED", "Press P or the button below to resume.", "RESUME");
  } else if (gameState === "paused") {
    gameState = "playing";
    hideOverlay();
  }
}

function endGame() {
  gameState = "over";
  showOverlay("GAME OVER", `Final score: ${score}. Try again!`, "PLAY AGAIN");
}

function rectanglesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function spawnEnemy() {
  const enemySpeed = Math.min(2 + Math.floor(level / 2), 7);
  const size = 34;

  enemies.push({
    x: Math.random() * (WIDTH - size),
    y: -size,
    size,
    speed: enemySpeed
  });
}

function update(deltaTime) {
  const frameScale = deltaTime / 16.67;

  if (keys.ArrowLeft || keys.a || keys.A) player.x -= player.speed * frameScale;
  if (keys.ArrowRight || keys.d || keys.D) player.x += player.speed * frameScale;
  if (keys.ArrowUp || keys.w || keys.W) player.y -= player.speed * frameScale;
  if (keys.ArrowDown || keys.s || keys.S) player.y += player.speed * frameScale;

  player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));
  player.y = Math.max(65, Math.min(HEIGHT - player.height, player.y));

  if (shootCooldown > 0) shootCooldown -= frameScale;

  if ((keys[" "] || keys.Space) && shootCooldown <= 0) {
    bullets.push({
      x: player.x + player.width / 2 - 3,
      y: player.y - 12,
      width: 6,
      height: 16
    });
    shootCooldown = 14;
  }

  spawnCounter += frameScale;
  const spawnDelay = Math.max(22, 75 - level * 7);

  if (spawnCounter >= spawnDelay) {
    spawnCounter = 0;
    spawnEnemy();
  }

  for (const bullet of bullets) bullet.y -= 9 * frameScale;
  for (const enemy of enemies) enemy.y += enemy.speed * frameScale;

  // Remove bullets that have moved off the screen.
  bullets = bullets.filter(bullet => bullet.y + bullet.height > 0);

  // Detect bullet/enemy collisions.
  for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex--) {
    const bullet = bullets[bulletIndex];
    let bulletHit = false;

    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex--) {
      const enemy = enemies[enemyIndex];
      const enemyBox = {
        x: enemy.x + 2,
        y: enemy.y + 2,
        width: enemy.size - 4,
        height: enemy.size - 4
      };

      if (rectanglesOverlap(bullet, enemyBox)) {
        enemies.splice(enemyIndex, 1);
        bullets.splice(bulletIndex, 1);
        score += 10;
        kills += 1;
        bulletHit = true;
        break;
      }
    }

    if (bulletHit && kills >= ENEMIES_TO_CLEAR_LEVEL) {
      gameState = "levelComplete";
      bullets = [];
      enemies = [];
      updateHud();
      showOverlay(
        `LEVEL ${level} COMPLETED!`,
        "Your health will be restored to five hearts on the next level.",
        `START LEVEL ${level + 1}`
      );
      return;
    }
  }

  // Detect enemies that hit the player or pass the bottom of the screen.
  for (let index = enemies.length - 1; index >= 0; index--) {
    const enemy = enemies[index];
    const enemyBox = {
      x: enemy.x + 2,
      y: enemy.y + 2,
      width: enemy.size - 4,
      height: enemy.size - 4
    };

    const playerBox = {
      x: player.x + 5,
      y: player.y + 5,
      width: player.width - 10,
      height: player.height - 10
    };

    if (enemy.y > HEIGHT || rectanglesOverlap(enemyBox, playerBox)) {
      enemies.splice(index, 1);
      player.health -= 1;

      if (player.health <= 0) {
        player.health = 0;
        updateHud();
        endGame();
        return;
      }
    }
  }

  updateHud();
}

function drawBackground() {
  ctx.fillStyle = "#05081c";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const time = performance.now() / 80;

  for (let index = 0; index < 75; index++) {
    const x = (index * 137) % WIDTH;
    const y = (index * 83 + time) % HEIGHT;

    ctx.fillStyle = index % 5 === 0 ? "#8edcff" : "#dceaff";
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawPlayer() {
  ctx.fillStyle = "#32beff";
  ctx.beginPath();
  ctx.moveTo(player.x + 21, player.y);
  ctx.lineTo(player.x, player.y + 42);
  ctx.lineTo(player.x + 42, player.y + 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(player.x + 21, player.y + 21, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBullets() {
  bullets.forEach(bullet => {
    ctx.fillStyle = "#ffeb50";
    ctx.beginPath();
    ctx.roundRect(bullet.x, bullet.y, bullet.width, bullet.height, 4);
    ctx.fill();
  });
}

function drawEnemies() {
  enemies.forEach(enemy => {
    ctx.fillStyle = "#ff4b5f";
    ctx.beginPath();
    ctx.arc(enemy.x + 17, enemy.y + 17, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(enemy.x + 11, enemy.y + 14, 3, 0, Math.PI * 2);
    ctx.arc(enemy.x + 24, enemy.y + 14, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#101522";
    ctx.fillRect(enemy.x + 11, enemy.y + 14, 2, 2);
    ctx.fillRect(enemy.x + 24, enemy.y + 14, 2, 2);
  });
}

function draw() {
  drawBackground();
  drawPlayer();
  drawBullets();
  drawEnemies();
}

function gameLoop(timestamp) {
  const deltaTime = lastFrameTime
    ? Math.min(timestamp - lastFrameTime, 40)
    : 16.67;

  lastFrameTime = timestamp;

  if (gameState === "playing") {
    update(deltaTime);
  }

  draw();
  requestAnimationFrame(gameLoop);
}

// Start, resume, advance level, or restart using the overlay button.
startBtn.addEventListener("click", () => {
  if (gameState === "ready" || gameState === "over") {
    startNewGame();
  } else if (gameState === "levelComplete") {
    startNextLevel();
  } else if (gameState === "paused") {
    togglePause();
  }
});

window.addEventListener("keydown", event => {
  const controlledKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "];

  if (controlledKeys.includes(event.key)) {
    event.preventDefault();
  }

  keys[event.key] = true;

  if (event.key.toLowerCase() === "p") {
    togglePause();
  }

  if (event.key === "Enter") {
    if (gameState === "ready" || gameState === "over") {
      startNewGame();
    } else if (gameState === "levelComplete") {
      startNextLevel();
    } else if (gameState === "paused") {
      togglePause();
    }
  }
});

window.addEventListener("keyup", event => {
  keys[event.key] = false;
});

window.addEventListener("blur", () => {
  keys = {};
});

// IMPORTANT: Initialize every game object before the first animation frame.
resetPlayer();
bullets = [];
enemies = [];
score = 0;
level = 1;
kills = 0;
spawnCounter = 0;
shootCooldown = 0;
gameState = "ready";

updateHud();
requestAnimationFrame(gameLoop);
