const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 600;

// ---------------- INPUT ----------------
const keys = {};
window.addEventListener("keydown", e => {
  keys[e.key] = true;

  // Element switching
  if (e.key === "1") currentElement = "fire";
  if (e.key === "2") currentElement = "water";
  if (e.key === "3") currentElement = "earth";
  if (e.key === "4") currentElement = "air";

  // Restart
  if (e.key === "r" && gameOver) restartGame();
});

window.addEventListener("keyup", e => keys[e.key] = false);

// ---------------- GAME STATE ----------------
let currentElement = "fire";
let gameOver = false;

// Score system
let score = 0;
let highScore = Number(localStorage.getItem("highScore") || 0);
let timeSurvived = 0;
let frameCounter = 0;

// ---------------- PLAYER ----------------
class Player {
  constructor() {
    this.x = canvas.width / 2;
    this.y = canvas.height / 2;
    this.size = 25;
    this.speed = 4;
    this.cooldown = 0;
    this.color = "white";
    this.hp = 100;
    this.dashing = false;
    this.dashTimer = 0;
  }

  update() {
    if (gameOver) return;

    let moveSpeed = this.speed;
    if (this.dashing) moveSpeed = this.speed * 3;

    if (keys["w"]) this.y -= moveSpeed;
    if (keys["s"]) this.y += moveSpeed;
    if (keys["a"]) this.x -= moveSpeed;
    if (keys["d"]) this.x += moveSpeed;

    this.x = Math.max(this.size, Math.min(canvas.width - this.size, this.x));
    this.y = Math.max(this.size, Math.min(canvas.height - this.size, this.y));

    if (this.cooldown > 0) this.cooldown--;

    if (this.dashing) {
      this.dashTimer--;
      if (this.dashTimer <= 0) this.dashing = false;
    }

    if (currentElement === "fire") this.color = "orange";
    if (currentElement === "water") this.color = "cyan";
    if (currentElement === "earth") this.color = "brown";
    if (currentElement === "air") this.color = "white";

    if (this.hp <= 0) {
      gameOver = true;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem("highScore", highScore);
      }
    }
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- ABILITIES ----------------
// FIRE: explosive fireball
class Fireball {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.speed = 8;
    this.angle = angle;
    this.size = 10;
    this.color = "orange";
    this.dead = false;
  }

  update() {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;

    if (
      this.x < 0 || this.x > canvas.width ||
      this.y < 0 || this.y > canvas.height
    ) {
      this.dead = true;
    }

    enemies.forEach(enemy => {
      const dx = enemy.x - this.x;
      const dy = enemy.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < enemy.size + this.size) {
        this.dead = true;
        explosions.push(new Explosion(this.x, this.y));
      }
    });
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

class Explosion {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 0;
    this.maxRadius = 40;
    this.done = false;
  }

  update() {
    this.radius += 3;
    if (this.radius >= this.maxRadius) {
      this.done = true;
    }
  }

  draw() {
    ctx.strokeStyle = "yellow";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// WATER: homing water whip
class WaterWhip {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speed = 5;
    this.size = 8;
    this.color = "cyan";
    this.dead = false;
  }

  getNearestEnemy() {
    if (enemies.length === 0) return null;
    let nearest = enemies[0];
    let bestDist = Infinity;
    enemies.forEach(e => {
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = e;
      }
    });
    return nearest;
  }

  update() {
    const target = this.getNearestEnemy();
    if (target) {
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const angle = Math.atan2(dy, dx);
      this.x += Math.cos(angle) * this.speed;
      this.y += Math.sin(angle) * this.speed;

      const dist = Math.hypot(dx, dy);
      if (dist < target.size + this.size) {
        target.hp -= 40;
        if (target.hp <= 0) {
          enemies.splice(enemies.indexOf(target), 1);
          score += 10;
        }
        this.dead = true;
      }
    } else {
      this.y -= this.speed;
    }

    if (
      this.x < 0 || this.x > canvas.width ||
      this.y < 0 || this.y > canvas.height
    ) {
      this.dead = true;
    }
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// EARTH: wall
class EarthWall {
  constructor(x, y, angle) {
    const length = 80;
    this.width = length;
    this.height = 20;
    this.angle = angle;
    this.life = 300;
    this.x = x + Math.cos(angle) * 50;
    this.y = y + Math.sin(angle) * 50;
  }

  update() {
    this.life--;
  }

  isDead() {
    return this.life <= 0;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = "sienna";
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    ctx.restore();
  }

  blocks(enemy) {
    const dx = enemy.x - this.x;
    const dy = enemy.y - this.y;
    const angle = -this.angle;
    const localX = dx * Math.cos(angle) - dy * Math.sin(angle;
    const localY = dx * Math.sin(angle) + dy * Math.cos(angle);

    return (
      Math.abs(localX) < this.width / 2 + enemy.size &&
      Math.abs(localY) < this.height / 2 + enemy.size
    );
  }
}

// ---------------- ENEMIES ----------------
class Enemy {
  constructor(type) {
    this.type = type;
    this.x = Math.random() < 0.5 ? 0 : canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = 20;
    this.t = 0;

    if (type === "fire") {
      this.color = "red";
      this.speed = 2.5;
      this.hp = 40;
      this.damage = 10;
    } else if (type === "water") {
      this.color = "blue";
      this.speed = 1.2;
      this.hp = 70;
      this.damage = 15;
    } else if (type === "earth") {
      this.color = "brown";
      this.speed = 0.8;
      this.hp = 120;
      this.damage = 25;
    } else if (type === "air") {
      this.color = "white";
      this.speed = 2;
      this.hp = 35;
      this.damage = 10;
    } else {
      this.color = "red";
      this.speed = 1.5;
      this.hp = 50;
      this.damage = 10;
    }
  }

  update(player) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    if (this.type === "fire") {
      this.x += Math.cos(angle) * this.speed;
      this.y += Math.sin(angle) * this.speed;
    } else if (this.type === "water") {
      const desiredMin = 150;
      const desiredMax = 250;
      if (dist > desiredMax) {
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
      } else if (dist < desiredMin) {
        this.x -= Math.cos(angle) * this.speed;
        this.y -= Math.sin(angle) * this.speed;
      }
    } else if (this.type === "earth") {
      this.x += Math.cos(angle) * this.speed;
      this.y += Math.sin(angle) * this.speed;
    } else if (this.type === "air") {
      this.t += 0.1;
      const zigzagAngle = angle + Math.sin(this.t) * 0.7;
      this.x += Math.cos(zigzagAngle) * this.speed;
      this.y += Math.sin(zigzagAngle) * this.speed;
    }

    const hitDist = this.size + player.size;
    if (dist < hitDist) {
      player.hp -= this.damage;
      this.x += Math.cos(angle + Math.PI) * 30;
      this.y += Math.sin(angle + Math.PI) * 30;
    }
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- GAME OBJECTS ----------------
const player = new Player();
const enemies = [];
const fireballs = [];
const explosions = [];
const waterWhips = [];
const earthWalls = [];

function spawnEnemy() {
  const r = Math.random();
  let type;
  if (r < 0.5) type = "fire";
  else if (r < 0.7) type = "water";
  else if (r < 0.9) type = "earth";
  else type = "air";

  enemies.push(new Enemy(type));
}
setInterval(spawnEnemy, 2000);

// ---------------- MOUSE ----------------
const mouse = { x: 0, y: 0 };
canvas.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

// ---------------- RESTART ----------------
function restartGame() {
  player.hp = 100;
  enemies.length = 0;
  fireballs.length = 0;
  explosions.length = 0;
  waterWhips.length = 0;
  earthWalls.length = 0;
  score = 0;
  timeSurvived = 0;
  frameCounter = 0;
  gameOver = false;
}

// ---------------- MAIN LOOP ----------------
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  player.update();
  player.draw();

  if (!gameOver) {
    frameCounter++;
    if (frameCounter % 60 === 0) {
      timeSurvived++;
      score++;
    }

    if (keys[" "] && player.cooldown === 0) {
      const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

      if (currentElement === "fire") {
        fireballs.push(new Fireball(player.x, player.y, angle));
        player.cooldown = 20;
      }

      if (currentElement === "water") {
        waterWhips.push(new WaterWhip(player.x, player.y));
        player.cooldown = 30;
      }

      if (currentElement === "earth") {
        earthWalls.push(new EarthWall(player.x, player.y, angle));
        player.cooldown = 60;
      }

      if (currentElement === "air") {
        const dx = mouse.x - player.x;
        const dy = mouse.y - player.y;
        const dashAngle = Math.atan2(dy, dx);
        player.x += Math.cos(dashAngle) * 80;
        player.y += Math.sin(dashAngle) * 80;
        player.dashing = true;
        player.dashTimer = 10;
        player.cooldown = 40;
      }
    }

    fireballs.forEach((f, i) => {
      f.update();
      f.draw();
      if (f.dead) fireballs.splice(i, 1);
    });

    explosions.forEach((ex, i) => {
      ex.update();
      ex.draw();

      enemies.forEach((enemy, j) => {
        const dx = enemy.x - ex.x;
        const dy = enemy.y - ex.y;
        const dist = Math.hypot(dx, dy);

        if (dist < ex.radius) {
          enemy.hp -= 50;
          if (enemy.hp <= 0) {
            enemies.splice(j, 1);
            score += 10;
          }
        }
      });

      if (ex.done) explosions.splice(i, 1);
    });

    waterWhips.forEach((w, i) => {
      w.update();
      w.draw();
      if (w.dead) waterWhips.splice(i, 1);
    });

    earthWalls.forEach((wall, i) => {
      wall.update();
      wall.draw();
      if (wall.isDead()) earthWalls.splice(i, 1);
    });

    enemies.forEach(e => {
      let blocked = false;
      earthWalls.forEach(wall => {
        if (wall.blocks(e)) blocked = true;
      });

      if (!blocked) e.update(player);

      e.draw();
    });
  }

  // HUD (top-right)
  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.textAlign = "right";
  ctx.fillText("Score: " + score, canvas.width - 10, 20);
  ctx.fillText("High Score: " + highScore, canvas.width - 10, 40);
  ctx.fillText("Time: " + timeSurvived + "s", canvas.width - 10, 60);

  // Left HUD
  ctx.textAlign = "left";
  ctx.fillText("Element: " + currentElement.toUpperCase(), 10, 20);
  ctx.fillText("HP: " + player.hp, 10, 40);

  if (gameOver) {
    ctx.fillStyle = "red";
    ctx.font = "48px Arial";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 20);

    ctx.font = "24px Arial";
    ctx.fillText("Final Score: " + score, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText("High Score: " + highScore, canvas.width / 2, canvas.height / 2 + 50);
    ctx.fillText("Press R to Restart", canvas.width / 2, canvas.height / 2 + 90);
  }

  requestAnimationFrame(gameLoop);
}

gameLoop();

