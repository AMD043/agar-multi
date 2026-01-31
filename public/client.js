const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const lb = document.getElementById("lb");

let socket = io();

let myId = null;
let players = {};
let foods = [];
let viruses = [];
let leaderboard = [];

let mouse = { x: 0, y: 0 };
let skinImages = {};

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

// ---------------- MENU ----------------
function play() {
    const pseudo = document.getElementById("pseudo").value || "Player";
    const skin = document.getElementById("skin").value;

    socket.emit("join", {
        name: pseudo,
        skin: skin,
        spectator: false
    });

    document.getElementById("menu").style.display = "none";
    canvas.style.display = "block";

    if (skin) loadSkin(skin);
}

function spectate() {
    socket.emit("join", {
        name: "Spectator",
        skin: null,
        spectator: true
    });

    document.getElementById("menu").style.display = "none";
    canvas.style.display = "block";
}

// ---------------- SKINS ----------------
function loadSkin(name) {
    const img = new Image();
    img.src = "skins/" + name;
    skinImages[name] = img;
}

// ---------------- SOCKET ----------------
socket.on("state", data => {
    players = data.players;
    foods = data.foods;
    viruses = data.viruses;
    leaderboard = data.leaderboard;
    updateLeaderboard();
});

socket.on("connect", () => {
    myId = socket.id;
});

// ---------------- INPUT ----------------
canvas.addEventListener("mousemove", e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener("keydown", e => {
    if (e.code === "Space") socket.emit("split");
    if (e.code === "KeyW") socket.emit("eject");
});

function sendInput() {
    const me = players[myId];
    if (!me || me.spectator) return;

    const dx = mouse.x - canvas.width / 2;
    const dy = mouse.y - canvas.height / 2;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;

    socket.emit("input", {
        dx: dx / d,
        dy: dy / d
    });
}

// ---------------- DRAW ----------------
function updateLeaderboard() {
    lb.innerHTML = "";
    leaderboard.forEach((p, i) => {
        const li = document.createElement("li");
        li.textContent = `${i + 1}. ${p.name} - ${p.score}`;
        lb.appendChild(li);
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const me = players[myId];
    if (!me) return;

    const zoom = Math.pow(40 / me.radius, 0.3);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-me.x, -me.y);

    drawGrid();
    drawFoods();
    drawViruses();
    drawPlayers();

    ctx.restore();
}

function drawGrid() {
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1;

    for (let x = -5000; x <= 5000; x += 100) {
        ctx.beginPath();
        ctx.moveTo(x, -5000);
        ctx.lineTo(x, 5000);
        ctx.stroke();
    }
    for (let y = -5000; y <= 5000; y += 100) {
        ctx.beginPath();
        ctx.moveTo(-5000, y);
        ctx.lineTo(5000, y);
        ctx.stroke();
    }
}

function drawFoods() {
    for (const f of foods) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = f.color;
        ctx.fill();
    }
}

function drawViruses() {
    for (const v of viruses) {
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
        ctx.fillStyle = v.color;
        ctx.fill();
    }
}

function drawPlayers() {
    for (const id in players) {
        const p = players[id];

        if (p.skin && skinImages[p.skin]) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(
                skinImages[p.skin],
                p.x - p.radius,
                p.y - p.radius,
                p.radius * 2,
                p.radius * 2
            );
            ctx.restore();
        } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
        }

        ctx.fillStyle = "white";
        ctx.font = "14px Arial";
        ctx.textAlign = "center";
        ctx.fillText(p.name, p.x, p.y - p.radius - 5);
    }
}

// ---------------- LOOP ----------------
function loop() {
    sendInput();
    draw();
    requestAnimationFrame(loop);
}
loop();
