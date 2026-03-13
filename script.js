const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let trial = 0;
let lives = 3;
let sumMT = 0;
let startTime = 0;

let target = { x: 0, y: 0, size: 80 };
let isTargetActive = false;
let waitingForStart = true;

let animationFrame = 0;
let ghosts = [];
let dataLog = [];

let pathDistance = 0;
let lastMouse = null;
let pathPoints = [];

const obstacleSelect = document.getElementById("obstacle");

// START BLOCK
const startBlock = { x: 50, y: 400, w: 40, h: 40 };

// Pools
const distanceOptions = [180, 260, 340, 440];
const sizeOptions = [30, 40, 50, 60, 80, 120];

function createGhosts() {
  ghosts = [];
  for (let i = 0; i < 6; i++) {
    ghosts.push({
      x: Math.random() * 700 + 50,
      y: Math.random() * 350 + 50,
      speedX: (Math.random() - 0.5) * 4,
      speedY: (Math.random() - 0.5) * 4,
    });
  }
}

// Track cursor movement and draw path
canvas.addEventListener("mousemove", (e) => {
  if (!isTargetActive) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (lastMouse) {
    const dx = x - lastMouse.x;
    const dy = y - lastMouse.y;
    pathDistance += Math.hypot(dx, dy);
  }

  lastMouse = { x, y };
  pathPoints.push({ x, y });
});

function getRandomTargetPosition() {
  pathDistance = 0;
  lastMouse = null;
  pathPoints = [];
  target.size = sizeOptions[Math.floor(Math.random() * sizeOptions.length)];
  const distance = distanceOptions[Math.floor(Math.random() * distanceOptions.length)];

  target.x = 90 + distance + Math.random() * 80;
  target.y = 100 + Math.random() * 220;

  startTime = performance.now();
  isTargetActive = true;
}

function calculateIDStraight() {
  const startX = startBlock.x + startBlock.w / 2;
  const startY = startBlock.y + startBlock.h / 2;
  const D = Math.hypot(target.x - startX, target.y - startY);
  const W = target.size;
  return Math.log2(D / W + 1).toFixed(3);
}

function calculateIDPath() {
  const W = target.size;
  return Math.log2(pathDistance / W + 1).toFixed(3);
}

function getStraightDistance() {
  const startX = startBlock.x + startBlock.w / 2;
  const startY = startBlock.y + startBlock.h / 2;
  return Math.hypot(target.x - startX, target.y - startY);
}

function drawBackground() {
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // START BLOCK
  ctx.fillStyle = "#00ff88";
  ctx.fillRect(startBlock.x, startBlock.y, startBlock.w, startBlock.h);
  ctx.fillStyle = "white";
  ctx.font = "14px Arial";
  ctx.fillText("START", startBlock.x - 2, startBlock.y - 5);

  if (obstacleSelect.value === "on") {
    ctx.fillStyle = "#ff3366";
    ctx.fillRect(320, 120, 25, 260);
  }
}

function drawGhosts() {
  ctx.fillStyle = "rgba(255,80,255,0.75)";
  ghosts.forEach((g) => {
    ctx.beginPath();
    ctx.arc(g.x, g.y, 19, 0, Math.PI * 2);
    ctx.fill();
    g.x += g.speedX;
    g.y += g.speedY;
    if (g.x < 30 || g.x > canvas.width - 30) g.speedX *= -1;
    if (g.y < 30 || g.y > canvas.height - 100) g.speedY *= -1;
  });
}

function drawTarget() {
  if (!isTargetActive) return;
  const shake = Math.sin(animationFrame * 0.45) * 7;
  ctx.fillStyle = "#ff3366";
  ctx.fillRect(target.x + shake, target.y, target.size, target.size);
  ctx.strokeStyle = "#ffff00";
  ctx.lineWidth = 6;
  ctx.strokeRect(target.x + shake, target.y, target.size, target.size);
}

function drawPath() {
  if (pathPoints.length < 2) return;
  ctx.strokeStyle = "cyan";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pathPoints[0].x, pathPoints[0].y);
  for (let i = 1; i < pathPoints.length; i++) {
    ctx.lineTo(pathPoints[i].x, pathPoints[i].y);
  }
  ctx.stroke();
}

function clickedStartBlock(x, y) {
  return (
    x > startBlock.x &&
    x < startBlock.x + startBlock.w &&
    y > startBlock.y &&
    y < startBlock.y + startBlock.h
  );
}

function checkClick(x, y) {
  if (!isTargetActive) return;

  const MT = Math.round(performance.now() - startTime);
  const hit =
    x > target.x &&
    x < target.x + target.size &&
    y > target.y &&
    y < target.y + target.size;

  const straightDistance = getStraightDistance();
  const ID_straight = calculateIDStraight();
  const ID_path = calculateIDPath();

  dataLog.push([
    trial + 1,
    Math.round(straightDistance),
    Math.round(pathDistance),
    target.size,
    ID_straight,
    ID_path,
    MT,
    hit ? "Yes" : "No",
    new Date().toISOString(),
  ]);

  if (hit) {
    sumMT += MT;
    trial++;
    document.getElementById("trial").textContent = trial;
    document.getElementById("lastTime").textContent = MT;
    document.getElementById("avgTime").textContent =
      trial >= 3 ? Math.round(sumMT / trial) : "—";
    document.getElementById(
      "feedback"
    ).innerHTML = `✅ Hit! ${MT} ms | ID Straight = ${ID_straight}, ID Path = ${ID_path}`;
  } else {
    lives--;
    document.getElementById("lives").textContent = lives;
    document.getElementById(
      "feedback"
    ).innerHTML = `❌ Miss! Lives remaining: ${lives}`;
  }

  // reset target & path for next trial
  isTargetActive = false;
  pathPoints = [];
  lastMouse = null;
  pathDistance = 0;

  if (lives <= 0 || trial >= 10) {
    downloadCSV();
    return;
  }

  waitingForStart = true;
  document.getElementById(
    "feedback"
  ).innerHTML += `<br>➡ Click the GREEN START block for next trial`;
}

function downloadCSV() {
  let csv =
    "Trial,StraightDistance_px,ActualPath_px,W_px,ID_Straight_Distance,ID_Actual_Path,MT_ms,Hit,Timestamp\n";
  dataLog.forEach((row) => (csv += row.join(",") + "\n"));
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "fitts-data.csv";
  a.click();
}

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (waitingForStart) {
    if (clickedStartBlock(x, y)) {
      waitingForStart = false;
      getRandomTargetPosition();
    }
    return;
  }

  checkClick(x, y);
});

function animate() {
  drawBackground();
  drawGhosts();
  drawPath();
  drawTarget();
  animationFrame++;
  requestAnimationFrame(animate);
}

document.getElementById("startBtn").addEventListener("click", () => {
  trial = 0;
  sumMT = 0;
  dataLog = [];
  lives = 3;
  document.getElementById("trial").textContent = "0";
  document.getElementById("avgTime").textContent = "—";
  document.getElementById("lastTime").textContent = "—";
  document.getElementById("lives").textContent = "3";
  waitingForStart = true;
  createGhosts();
  document.getElementById("feedback").innerHTML =
    "Click the GREEN START block to begin.";
});

document
  .getElementById("resetBtn")
  .addEventListener("click", () => location.reload());

animate();