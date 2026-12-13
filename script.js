const W = 600, H = 600, CW = 5, CH = 8;
const COLS = W / CW, ROWS = H / CH, N = COLS * ROWS;
const BX = 220;
const BUN_X = 392, CAT_X = 505;
const SC = 0.65;
const S_SC = 0.9;


const T = {
    IN: 0.5, OUT: 2.4, FILL0: 2.3, FILL1: 3.7, G0: 2.6, G1: 3.5,
    BG0: 3.4, BG1: 5.0, WAKE: 7.0, GRR: 8.6, HOP: 9.0,
    TX0: 10.2, TX1: 12.4, STAR: 13.1,
    ENT_B: 13.9, ENT_C: 14.6, TXOUT: 15.6,
    SANTA0: 16.2, SANTA1: 20.6,
    FW0: 21.0,
    HAT0: 26.0, HAT1: 26.7, HAT2: 27.4,
    PARTY: 28.3, LOOP: 34
};

function rng(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, u) => a + (b - a) * u;
const ease = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOut = x => 1 - Math.pow(1 - x, 3);
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }


const jump = (t, t0, h, d = 0.45) => { const u = (t - t0) / d; return u > 0 && u < 1 ? -4 * h * u * (1 - u) : 0; };

const partyHop = (t, off, h) => { const a = t - T.PARTY - off; return a < 0 ? 0 : jump(a % 1.5, 0, h); };
const blinkAt = (t, o) => (t + o) % 3.6 > 3.45;

const scene = document.getElementById('scene');
const ctx = scene.getContext('2d');
const DPR = Math.min(2, window.devicePixelRatio || 1);
scene.width = W * DPR; scene.height = H * DPR;

function layer() {
    const c = document.createElement('canvas');
    c.width = COLS; c.height = ROWS;
    return c.getContext('2d', { willReadFrequently: true });
}
function begin(x) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, COLS, ROWS);
    x.setTransform(COLS / W, 0, 0, ROWS / H, 0, 0);
}
const LB = layer(), LR = layer(), LT = layer();

const SHAPES = [
    [BX, 450, 115, 105, 0], [BX, 282, 112, 95, 0],
    [BX - 78, 200, 36, 36, 0], [BX + 78, 200, 36, 36, 0],
    [BX - 62, 540, 46, 28, 0], [BX + 62, 540, 46, 28, 0],
    [BX - 92, 445, 30, 52, 0.25], [BX + 92, 445, 30, 52, -0.25],
];
function inside(x, y) {
    for (const [cx, cy, rx, ry, r] of SHAPES) {
        const dx = x - cx, dy = y - cy, c = Math.cos(-r), s = Math.sin(-r);
        const u = dx * c - dy * s, v = dx * s + dy * c;
        if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) return true;
    }
    return false;
}
const OUTLINE = [];
for (let i = 0; i <= 420; i++) {
    const a = Math.PI * 0.75 + (i / 420) * Math.PI * 2;
    let r = 330;
    while (r > 0 && !inside(BX + Math.cos(a) * r, 380 + Math.sin(a) * r)) r -= 1;
    OUTLINE.push([BX + Math.cos(a) * r, 380 + Math.sin(a) * r]);
}
const GARLAND = [];
for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    GARLAND.push([BX - 150 + u * 300, 498 + 26 * Math.sin(u * Math.PI) + 5 * Math.sin(u * 17)]);
}
const BULB = ['#ff4d4d', '#4dff88', '#ffd24d', '#4db8ff', '#ff7ad9'];

const TX = 470, TIERS = [];
for (let k = 0; k < 5; k++) { const ay = 75 + k * 78; TIERS.push([ay, ay + 135, 42 + k * 22]); }
function inTree(R) {
    const [ay, by, hw] = TIERS[(R() * 5) | 0];
    const y = lerp(ay + 12, by - 4, Math.sqrt(R()));
    const half = hw * (y - ay) / (by - ay) * 0.9;
    return [TX + (R() * 2 - 1) * half, y];
}
const LIGHTS = [], ORN = [];
{
    const R = rng(7);
    TIERS.forEach(([ay, by, hw], k) => {
        const n = 6 + k * 2;
        for (let j = 0; j <= n; j++) {
            const u = j / n, y = by - 30 + 14 * Math.sin(u * Math.PI);
            const half = hw * (y - ay) / (by - ay) * 0.92;
            LIGHTS.push({ x: TX + (u * 2 - 1) * half, y, col: BULB[(j + k) % 5], p: R() * 6.28 });
        }
    });
    for (let i = 0; i < 26; i++) { const [x, y] = inTree(R); LIGHTS.push({ x, y, col: BULB[i % 5], p: R() * 6.28 }); }
    for (let i = 0; i < 22; i++) {
        const [x, y] = inTree(R);
        ORN.push({ x, y, r: 6 + R() * 4, col: ['#d9262f', '#f2c14e', '#c9d3e0', '#d9262f'][i % 4] });
    }
    LIGHTS.forEach(l => (l.on = T.STAR + ((l.y - 60) / 460) * 1.4));
}
const FLAKES = [];
{ const R = rng(11); for (let i = 0; i < 80; i++) FLAKES.push({ x: 24 + R() * 284, y: R() * 276, v: 14 + R() * 26, w: 0.5 + R(), p: R() * 6.28, s: 2 + R() * 2.5 }); }

function star(c, x, y, r1, r2) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r2 : r1;
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
}
function gift(c, x, y, w, h, box, rib) {
    c.fillStyle = box; c.fillRect(x, y, w, h);
    c.fillStyle = rib; c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h / 2 - 3, w, 6);
    ell(c, x + w / 2 - 9, y - 4, 9, 5, 0.4); c.fill(); ell(c, x + w / 2 + 9, y - 4, 9, 5, -0.4); c.fill();
}

const staticBg = layer();
function drawStatic(c) {
    begin(c);
    const R = rng(3);
    c.fillStyle = '#24170f'; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 24) { c.fillStyle = '#2b1c13'; c.fillRect(x, 0, 10, 520); }

    const wx = 20, wy = 30, ww = 290, wh = 290;
    let g = c.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#0c1838'); g.addColorStop(1, '#2a4068');
    c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,235,${0.3 + R() * 0.6})`; c.fillRect(wx + R() * ww, wy + R() * 150, 2, 2); }
    c.fillStyle = '#f6efcf'; ell(c, 268, 66, 15, 15); c.fill();
    let x = wx;
    while (x < wx + ww) {
        const w = 30 + R() * 35, h = 40 + R() * 55, base = wy + wh - 14;
        c.fillStyle = '#121c2c'; c.fillRect(x, base - h, w, h);
        c.beginPath(); c.moveTo(x - 4, base - h); c.lineTo(x + w / 2, base - h - 18 - R() * 10); c.lineTo(x + w + 4, base - h); c.fill();
        c.strokeStyle = '#d3deee'; c.lineWidth = 4; c.stroke();
        for (let yy = base - h + 10; yy < base - 10; yy += 16)
            for (let xx = x + 6; xx < x + w - 8; xx += 13)
                if (R() < 0.55) { c.fillStyle = '#ffc85a'; c.fillRect(xx, yy, 6, 7); }
        x += w + 4;
    }
    c.fillStyle = '#c3cfe2'; c.fillRect(wx, wy + wh - 14, ww, 14);
    c.strokeStyle = '#6e5442'; c.lineWidth = 12; c.strokeRect(wx, wy, ww, wh);
    c.lineWidth = 7; c.beginPath();
    c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2);
    c.stroke();
    c.fillStyle = '#80634c'; c.fillRect(wx - 14, wy + wh + 4, ww + 28, 12);

    c.fillStyle = '#301d12'; c.fillRect(0, 520, W, 80);
    c.fillStyle = '#45301f'; c.fillRect(0, 514, W, 7);
    c.strokeStyle = '#1d1209'; c.lineWidth = 2;
    for (let y = 540; y < 600; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

    c.fillStyle = '#4a2e1a'; c.fillRect(TX - 15, 515, 30, 30);
    for (let k = 4; k >= 0; k--) {
        const [ay, by, hw] = TIERS[k];
        g = c.createLinearGradient(TX - hw, 0, TX + hw, 0);
        g.addColorStop(0, '#134222'); g.addColorStop(0.5, '#23763b'); g.addColorStop(1, '#10361b');
        c.fillStyle = g; c.beginPath();
        c.moveTo(TX, ay); c.lineTo(TX + hw, by); c.quadraticCurveTo(TX, by + 14, TX - hw, by); c.closePath(); c.fill();
    }
    c.lineWidth = 2;
    for (let i = 0; i < 500; i++) {
        const [px, py] = inTree(R);
        c.strokeStyle = R() < 0.5 ? '#38a052' : '#174a27';
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + (px < TX ? -6 : 6), py + 5); c.stroke();
    }
    for (const o of ORN) {
        c.fillStyle = o.col; ell(c, o.x, o.y, o.r, o.r); c.fill();
        c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, o.x - o.r * 0.35, o.y - o.r * 0.35, o.r * 0.3, o.r * 0.3); c.fill();
    }
    gift(c, 515, 500, 62, 48, '#b8262e', '#f2c14e');
    gift(c, 385, 520, 48, 36, '#1f7a46', '#e8414d');
    gift(c, 556, 530, 40, 30, '#2a5bb0', '#f4f4f4');
}
drawStatic(staticBg);

function drawDeer(c, t, i) {
    const ph = t * 11 + i * 1.3, lead = i === 3;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#a8703f'; c.lineWidth = 3.4;
    for (let k = 0; k < 4; k++) {
        const q = ph + k * 1.6, lx = (k < 2 ? -11 : 11) + (k % 2) * 5;
        c.beginPath(); c.moveTo(lx, 6); c.lineTo(lx + 9 * Math.sin(q), 19 - 3 * Math.max(0, Math.cos(q))); c.stroke();
    }
    c.fillStyle = '#c98a52'; ell(c, 0, 0, 19, 9); c.fill();
    c.fillStyle = '#f0d9b0'; ell(c, 0, 3, 12, 4); c.fill();
    c.fillStyle = '#ffffff'; ell(c, 19, -3, 4, 3); c.fill();
    c.strokeStyle = '#c98a52'; c.lineWidth = 8; c.beginPath(); c.moveTo(-14, -3); c.lineTo(-21, -9); c.stroke();
    c.fillStyle = '#c98a52'; ell(c, -23, -10, 7.5, 7); c.fill();
    c.fillStyle = '#e0a56c'; ell(c, -29, -7, 5.5, 4.2); c.fill();
    c.fillStyle = '#fff'; ell(c, -24, -12, 1.4, 1.4); c.fill();
    if (lead) {
        c.fillStyle = 'rgba(255,60,60,.35)'; ell(c, -34, -7, 8, 8); c.fill();
        c.fillStyle = '#ff3030'; ell(c, -34, -7, 3.4, 3.4); c.fill();
    } else { c.fillStyle = '#2a160c'; ell(c, -34, -7, 2.4, 2.4); c.fill(); }
    c.strokeStyle = '#e8d3a8'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-21, -15); c.lineTo(-18, -28); c.moveTo(-18, -23); c.lineTo(-11, -27); c.moveTo(-18, -28); c.lineTo(-23, -34);
    c.stroke();
    c.restore();
}
function drawSleigh(c, t) {
    c.lineCap = 'round';
    c.strokeStyle = '#e8c060'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-42, 20); c.lineTo(36, 20); c.quadraticCurveTo(54, 20, 50, 6);
    c.moveTo(-42, 20); c.quadraticCurveTo(-56, 20, -52, 7);
    c.moveTo(-24, 20); c.lineTo(-24, 8); c.moveTo(22, 20); c.lineTo(22, 8); c.stroke();
    c.fillStyle = '#ff3b44'; c.beginPath();
    c.moveTo(-46, -14); c.quadraticCurveTo(-48, 10, -30, 10); c.lineTo(34, 10);
    c.quadraticCurveTo(54, 6, 52, -24); c.quadraticCurveTo(44, -12, 30, -14); c.closePath(); c.fill();
    c.strokeStyle = '#e8c060'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, 5); c.lineTo(34, 5); c.stroke();
    c.fillStyle = '#6b4a2a'; ell(c, 36, -24, 16, 15); c.fill();
    c.fillStyle = '#e8c060'; ell(c, 36, -37, 5, 3); c.fill();
    c.fillStyle = '#2a8c4a'; c.fillRect(22, -38, 11, 11);
    c.fillStyle = '#ffd23f'; c.fillRect(26, -38, 3, 11);
    c.fillStyle = '#ff3b44'; ell(c, 0, -20, 13, 15); c.fill();
    c.fillStyle = '#1a1a1a'; c.fillRect(-12, -18, 24, 3);
    c.fillStyle = '#f2c9a5'; ell(c, -2, -41, 8, 8); c.fill();
    c.fillStyle = '#ffffff'; ell(c, -4, -35, 7.5, 6); c.fill();
    c.fillStyle = '#ff3b44'; c.beginPath(); c.moveTo(-11, -46); c.lineTo(7, -46); c.lineTo(15, -60 + 2 * Math.sin(t * 6)); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; ell(c, -2, -46, 9.5, 3); c.fill(); ell(c, 15, -60 + 2 * Math.sin(t * 6), 3.2, 3.2); c.fill();
    const wv = 4 * Math.sin(t * 8);
    c.strokeStyle = '#d0242e'; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, -26); c.lineTo(-22, -38 + wv); c.stroke();
    c.fillStyle = '#ffffff'; ell(c, -23, -39 + wv, 3.4, 3.4); c.fill();
}
function drawSanta(c, t) {
    const a = (t - T.SANTA0) / (T.SANTA1 - T.SANTA0);
    if (a < 0 || a > 1) return;
    const sx = lerp(304 + 255 * S_SC, 26 - 60 * S_SC, a), sy = lerp(128, 102, a) + 5 * Math.sin(t * 3);
    c.save(); c.beginPath(); c.rect(26, 36, 278, 266); c.clip();
    for (let k = 0; k < 16; k++) {
        const g = (t * 1.5 + k / 16) % 1;
        c.globalAlpha = 1 - g; c.fillStyle = k % 3 ? '#ffe08a' : '#ffffff';
        c.fillRect(sx + (52 + g * 110) * S_SC, sy + (8 + g * 45 + 8 * Math.sin(k * 5)) * S_SC, 3, 3);
    }
    c.globalAlpha = 1;
    c.translate(sx, sy); c.scale(S_SC, S_SC); c.rotate(0.08);
    c.fillStyle = 'rgba(255,220,140,.18)'; ell(c, -120, 0, 185, 48); c.fill();
    c.strokeStyle = '#e8d9a0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-34, -8);
    for (let i = 0; i < 4; i++) c.lineTo(-80 - i * 52 + 12, 7 * Math.sin(t * 5 - i * 0.9) - 6);
    c.stroke();
    drawSleigh(c, t);
    for (let i = 0; i < 4; i++) {
        c.save(); c.translate(-80 - i * 52, 7 * Math.sin(t * 5 - i * 0.9)); drawDeer(c, t, i); c.restore();
    }
    c.restore();
    c.strokeStyle = '#6e5442'; c.lineWidth = 7; c.beginPath();
    c.moveTo(165, 30); c.lineTo(165, 320); c.moveTo(20, 175); c.lineTo(310, 175); c.stroke();
}

function drawBg(c, t) {
    c.drawImage(staticBg.canvas, 0, 0, W, H);
    c.save(); c.beginPath(); c.rect(26, 36, 278, 266); c.clip();
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (const f of FLAKES) {
        const y = 36 + ((f.y + t * f.v) % 276), x = f.x + 8 * Math.sin(t * f.w + f.p);
        c.fillRect(x, y, f.s, f.s);
    }
    c.restore();
    drawSanta(c, t);

    for (const l of LIGHTS) {
        let col = '#fff1c4', k = 0.55 + 0.45 * Math.sin(t * 3 + l.p);
        if (t > l.on) {
            col = l.col;
            const chase = 1 + 0.9 * Math.exp(-Math.pow((t - l.on) / 0.25, 2));
            k = (0.6 + 0.4 * Math.sin(t * 4 + l.p)) * chase;
        }
        c.globalAlpha = clamp(0.25 * k); c.fillStyle = col; ell(c, l.x, l.y, 11, 11); c.fill();
        c.globalAlpha = clamp(k); ell(c, l.x, l.y, 4.5, 4.5); c.fill();
    }
    c.globalAlpha = 1;
    const boost = t > T.STAR ? 1 + 1.5 * Math.exp(-(t - T.STAR) * 2) : 0.4;
    const g = c.createRadialGradient(TX, 62, 2, TX, 62, 60 * boost);
    g.addColorStop(0, 'rgba(255,225,130,.9)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = g; c.fillRect(TX - 100, 0, 200, 160);
    c.fillStyle = '#ffd95a'; star(c, TX, 62, 24, 10); c.fill();
}

function partyHat(c, w, h, a, b, pom) {
    c.save();
    c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(0, -h); c.lineTo(w / 2, 0); c.closePath();
    c.fillStyle = a; c.fill(); c.clip();
    c.fillStyle = b;
    for (let k = 0; k < 3; k++) {
        const y = -h * (0.2 + k * 0.27);
        c.beginPath(); c.moveTo(-w, y + w * 0.15); c.lineTo(w, y - w * 0.15);
        c.lineTo(w, y - w * 0.15 + h * 0.1); c.lineTo(-w, y + w * 0.15 + h * 0.1); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = b; ell(c, 0, 0, w / 2 + 2, w * 0.09); c.fill();
    c.fillStyle = pom; ell(c, 0, -h, w * 0.16, w * 0.16); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -w * 0.04, -h - w * 0.04, w * 0.05, w * 0.05); c.fill();
}
function hatState(t, t0) {
    const a = t - t0;
    if (a < 0) return null;
    if (a < 0.45) { const u = a / 0.45; return { dy: -320 * (1 - u * u), rot: -0.35 * (1 - u) }; }
    const b = a - 0.45;
    return { dy: -16 * Math.abs(Math.sin(b * 8)) * Math.exp(-b * 4.5), rot: 0.18 * Math.exp(-b * 3.5) * Math.sin(b * 14) };
}

function drawBear(c, t) {
    if (t < T.FILL0) return;
    const p = clamp((t - T.FILL0) / (T.FILL1 - T.FILL0));
    const awake = t >= T.WAKE;
    c.save();
    if (p < 1) { c.beginPath(); c.arc(BX, 570, easeOut(p) * 430, 0, Math.PI * 2); c.clip(); }

    const hop = jump(t, T.HOP, 26) + jump(t, T.HAT0 + 0.45, 16) + partyHop(t, 0, 26);
    const br = awake ? 1 + 0.006 * Math.sin(t * 2.2) : 1 + 0.018 * Math.sin(t * 2.4);
    c.translate(BX, 568 + hop); c.scale(1 - (br - 1) * 0.5, br); c.translate(-BX, -568);

    const fur = (cx, cy, r) => {
        const g = c.createRadialGradient(cx - 35, cy - 45, 10, cx, cy, r);
        g.addColorStop(0, '#dba46b'); g.addColorStop(1, '#9a6434'); return g;
    };

    c.fillStyle = fur(BX, 450, 140); ell(c, BX, 450, 115, 105); c.fill();
    c.fillStyle = '#f2d9b0'; ell(c, BX, 465, 70, 72); c.fill();
    c.fillStyle = '#a86e3c';
    ell(c, BX - 92, 445, 30, 52, 0.25); c.fill(); ell(c, BX + 92, 445, 30, 52, -0.25); c.fill();
    for (const s of [-1, 1]) {
        c.fillStyle = '#b07440'; ell(c, BX + s * 62, 540, 46, 28); c.fill();
        c.fillStyle = '#f0c9a4'; ell(c, BX + s * 62, 544, 24, 15); c.fill();
        for (let j = -1; j <= 1; j++) { ell(c, BX + s * 62 + j * 14, 524, 6, 5); c.fill(); }
    }


    const bump = awake ? -16 * Math.exp(-Math.pow((t - T.WAKE - 0.12) / 0.12, 2)) : 0;
    const tilt = t > T.GRR ? 0.07 * Math.sin((t - T.GRR) * 1.6) : awake ? 0 : -0.05 + 0.02 * Math.sin(t * 1.2);
    const droop = awake ? 0 : 6;
    c.save();
    c.translate(BX, 360); c.rotate(tilt); c.translate(-BX, -360 + bump + droop);
    const wig = awake ? Math.pow(Math.max(0, Math.sin(t * 2.1)), 12) * 6 : 0;
    for (const s of [-1, 1]) {
        const ey = 200 - (s > 0 ? wig : 0);
        c.fillStyle = '#ad713d'; ell(c, BX + s * 78, ey, 36, 36); c.fill();
        c.fillStyle = '#eaa79a'; ell(c, BX + s * 78, ey + 3, 19, 19); c.fill();
    }
    c.fillStyle = fur(BX, 282, 135); ell(c, BX, 282, 112, 95); c.fill();
    c.fillStyle = '#f4dcb6'; ell(c, BX, 318, 46, 34); c.fill();
    c.fillStyle = 'rgba(255,120,140,.75)';
    ell(c, BX - 70, 316, 16, 10); c.fill(); ell(c, BX + 70, 316, 16, 10); c.fill();
    c.fillStyle = '#3a2418'; ell(c, BX, 302, 15, 10); c.fill();
    c.fillStyle = '#fff'; ell(c, BX - 4, 299, 4, 2.5); c.fill();
    c.strokeStyle = '#3a2418'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(BX, 311); c.lineTo(BX, 320);
    c.arc(BX - 8, 320, 8, 0, Math.PI * 0.9); c.moveTo(BX + 16, 320); c.arc(BX + 8, 320, 8, 0, Math.PI * 0.9, false);
    c.stroke();

    const blink = awake && (t - T.WAKE) % 3.1 > 2.95;
    for (const s of [-1, 1]) {
        const ex = BX + s * 45, ey = 270;
        if (!awake || blink) {
            c.strokeStyle = '#3a2418'; c.lineWidth = 5;
            c.beginPath(); c.arc(ex, ey - 6, 14, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
        } else {
            const o = easeOut(clamp((t - T.WAKE) / 0.18));
            c.fillStyle = '#2a160c'; ell(c, ex, ey, 18, 18 * o); c.fill();
            c.fillStyle = '#6b3a1c'; ell(c, ex, ey + 3, 11, 10 * o); c.fill();
            c.fillStyle = '#fff'; ell(c, ex - 6, ey - 6 * o, 6, 6 * o); c.fill();
            ell(c, ex + 6, ey + 6 * o, 3, 3 * o); c.fill();
        }
    }
    const hs = hatState(t, T.HAT0);
    if (hs) {
        c.save(); c.translate(BX + 4, 194 + hs.dy); c.rotate(-0.12 + hs.rot);
        partyHat(c, 66, 98, '#ffcc33', '#e83e5a', '#ff7ac8'); c.restore();
    }
    c.restore();



    c.fillStyle = '#e3303a';
    c.beginPath(); c.moveTo(BX, 375); c.lineTo(BX - 36, 358); c.lineTo(BX - 36, 394); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(BX, 375); c.lineTo(BX + 36, 358); c.lineTo(BX + 36, 394); c.closePath(); c.fill();
    c.fillStyle = '#a81d27'; ell(c, BX, 375, 10, 10); c.fill();
    c.restore();
}


function drawBunny(c, t) {
    if (t < T.ENT_B) return;
    const p = clamp((t - T.ENT_B) / 1.9);
    const x = lerp(700, BUN_X, p);
    const air = p < 1 ? Math.abs(Math.sin(p * Math.PI * 6)) * 24 : 0;
    const hop = -air + jump(t, T.ENT_B + 2.3, 16) + jump(t, T.HAT1 + 0.45, 20) + partyHop(t, 0.25, 24);
    const br = 1 + 0.012 * Math.sin(t * 2.6 + 1);
    const hs = hatState(t, T.HAT1), blink = blinkAt(t, 0.7);
    c.save();
    c.translate(x, 568 + hop); c.scale(SC, SC * br);
    const fur = c.createRadialGradient(-20, -110, 10, 0, -85, 95);
    fur.addColorStop(0, '#ffffff'); fur.addColorStop(1, '#d6cdc4');
    for (const s of [-1, 1]) {
        c.fillStyle = '#e9e2da'; ell(c, s * 32, -6, 30, 15); c.fill();
        c.fillStyle = '#f0b8c0'; ell(c, s * 32, -4, 14, 7); c.fill();
    }
    c.fillStyle = fur; ell(c, 0, -85, 62, 74); c.fill();
    c.fillStyle = '#ffffff'; ell(c, 0, -72, 36, 46); c.fill();
    for (const s of [-1, 1]) { c.fillStyle = '#ece5dd'; ell(c, s * 56, -92, 16, 38, s * 0.2); c.fill(); }
    c.fillStyle = '#4aa3e8';
    c.beginPath(); c.moveTo(0, -140); c.lineTo(-22, -152); c.lineTo(-22, -128); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, -140); c.lineTo(22, -152); c.lineTo(22, -128); c.closePath(); c.fill();
    c.fillStyle = '#2f78b5'; ell(c, 0, -140, 6, 6); c.fill();

    c.save();
    c.translate(0, -190); c.rotate(0.04 * Math.sin(t * 1.7)); c.translate(0, 190);
    for (const s of [-1, 1]) {
        c.save(); c.translate(s * 40, -232); c.rotate(s * 0.2 + 0.05 * Math.sin(t * 2.2 + s));
        c.fillStyle = '#f3eee8'; ell(c, 0, -52, 16, 58); c.fill();
        c.fillStyle = '#f4b6c2'; ell(c, 0, -50, 8, 44); c.fill();
        c.restore();
    }
    c.fillStyle = fur; ell(c, 0, -190, 64, 54); c.fill();
    c.fillStyle = 'rgba(255,140,160,.7)'; ell(c, -42, -176, 12, 8); c.fill(); ell(c, 42, -176, 12, 8); c.fill();
    for (const s of [-1, 1]) {
        if (blink) {
            c.strokeStyle = '#3a2a2a'; c.lineWidth = 3; c.lineCap = 'round';
            c.beginPath(); c.arc(s * 26, -198, 8, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
        } else {
            c.fillStyle = '#2a1a1a'; ell(c, s * 26, -196, 8, 10.5); c.fill();
            c.fillStyle = '#ffffff'; ell(c, s * 26 - 2.5, -200, 3, 3.4); c.fill();
        }
    }
    c.fillStyle = '#ffffff'; c.fillRect(-4, -176, 8, 8);
    c.strokeStyle = '#d7cfd2'; c.lineWidth = 1; c.strokeRect(-4, -176, 8, 8);
    c.fillStyle = '#f08aa0'; ell(c, 0, -182, 6, 4.5); c.fill();
    c.strokeStyle = '#7a4a55'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -178); c.lineTo(0, -174); c.moveTo(-9, -172); c.quadraticCurveTo(-4.5, -166, 0, -174);
    c.quadraticCurveTo(4.5, -166, 9, -172); c.stroke();
    c.strokeStyle = 'rgba(120,100,100,.7)'; c.lineWidth = 1.5; c.beginPath();
    for (const s of [-1, 1]) { c.moveTo(s * 30, -183); c.lineTo(s * 64, -188); c.moveTo(s * 30, -178); c.lineTo(s * 64, -174); }
    c.stroke();
    if (hs) {
        c.save(); c.translate(0, -238 + hs.dy); c.rotate(-0.15 + hs.rot);
        partyHat(c, 38, 66, '#4aa3e8', '#ffffff', '#ffd23f'); c.restore();
    }
    c.restore();
    c.restore();
}


function drawCat(c, t) {
    if (t < T.ENT_C) return;
    const p = clamp((t - T.ENT_C) / 1.7);
    const x = lerp(700, CAT_X, p);
    const bob = p < 1 ? -Math.abs(Math.sin(p * Math.PI * 9)) * 6 : 0;
    const hop = bob + jump(t, T.ENT_C + 2.2, 14) + jump(t, T.HAT2 + 0.45, 20) + partyHop(t, 0.5, 24);
    const br = 1 + 0.012 * Math.sin(t * 2.4 + 2);
    const hs = hatState(t, T.HAT2), blink = blinkAt(t, 1.9);
    const sway = 14 * Math.sin(t * 2.4);
    c.save();
    c.translate(x, 568 + hop); c.scale(SC, SC * br);
    c.lineCap = 'round';
    c.strokeStyle = '#a7a9ae'; c.lineWidth = 20;
    c.beginPath(); c.moveTo(42, -20); c.bezierCurveTo(100, -10, 112, -80, 84 + sway, -125); c.stroke();
    c.strokeStyle = '#6e7076'; c.setLineDash([6, 11]);
    c.beginPath(); c.moveTo(42, -20); c.bezierCurveTo(100, -10, 112, -80, 84 + sway, -125); c.stroke();
    c.setLineDash([]);
    const fur = c.createRadialGradient(-20, -110, 10, 0, -85, 95);
    fur.addColorStop(0, '#cfd1d5'); fur.addColorStop(1, '#8e9096');
    for (const s of [-1, 1]) {
        c.fillStyle = '#b9bbbf'; ell(c, s * 28, -6, 26, 14); c.fill();
        c.fillStyle = '#f0b8c0'; ell(c, s * 28, -4, 11, 6); c.fill();
    }
    c.fillStyle = fur; ell(c, 0, -78, 56, 66); c.fill();
    c.fillStyle = '#f1f1f2'; ell(c, 0, -68, 32, 44); c.fill();
    c.strokeStyle = '#6a6c72'; c.lineWidth = 3;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(s * 50, -100 + i * 14); c.lineTo(s * 37, -97 + i * 14); c.stroke();
    }
    for (const s of [-1, 1]) { c.fillStyle = '#b5b7bb'; ell(c, s * 46, -72, 13, 34, s * 0.15); c.fill(); }
    c.strokeStyle = '#d9262f'; c.lineWidth = 7;
    c.beginPath(); c.ellipse(0, -134, 30, 8, 0, 0, Math.PI); c.stroke();
    c.fillStyle = '#ffd23f'; ell(c, 0, -123, 6.5, 6.5); c.fill();
    c.fillStyle = '#fff6c0'; ell(c, -2, -125, 2, 2); c.fill();

    c.save();
    c.translate(0, -176); c.rotate(0.05 * Math.sin(t * 1.3)); c.translate(0, 176);
    for (const s of [-1, 1]) {
        c.save(); c.scale(s, 1);
        c.fillStyle = '#a9abb0'; c.beginPath(); c.moveTo(-60, -196); c.lineTo(-52, -272); c.lineTo(-14, -226); c.closePath(); c.fill();
        c.fillStyle = '#f0a8b4'; c.beginPath(); c.moveTo(-50, -208); c.lineTo(-47, -256); c.lineTo(-24, -226); c.closePath(); c.fill();
        c.restore();
    }
    c.fillStyle = fur; ell(c, 0, -176, 66, 54); c.fill();
    c.strokeStyle = '#5e6066'; c.lineWidth = 4;
    for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(k * 16, -228); c.lineTo(k * 12, -211); c.stroke(); }
    for (const s of [-1, 1]) for (const y of [-172, -160]) { c.beginPath(); c.moveTo(s * 60, y); c.lineTo(s * 45, y + 2); c.stroke(); }
    c.fillStyle = '#f2f2f3'; ell(c, 0, -158, 26, 18); c.fill();
    for (const s of [-1, 1]) {
        if (blink) {
            c.strokeStyle = '#2a3a2c'; c.lineWidth = 3.5;
            c.beginPath(); c.arc(s * 27, -190, 11, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
        } else {
            c.fillStyle = '#1f3a22'; ell(c, s * 27, -184, 13.5, 14.5); c.fill();
            c.fillStyle = '#4fbf5f'; ell(c, s * 27, -183, 10.5, 11.5); c.fill();
            c.fillStyle = '#0c1a0e'; ell(c, s * 27, -183, 4.5, 8); c.fill();
            c.fillStyle = '#ffffff'; ell(c, s * 27 - 4, -190, 3.6, 3.6); c.fill(); ell(c, s * 27 + 4, -178, 1.9, 1.9); c.fill();
        }
    }
    c.fillStyle = '#f08aa0'; c.beginPath(); c.moveTo(-5, -168); c.lineTo(5, -168); c.lineTo(0, -161); c.closePath(); c.fill();
    c.strokeStyle = '#7a4a55'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -161); c.lineTo(0, -157);
    c.moveTo(-9, -155); c.quadraticCurveTo(-4.5, -150, 0, -157); c.quadraticCurveTo(4.5, -150, 9, -155); c.stroke();
    c.strokeStyle = 'rgba(245,245,245,.85)'; c.lineWidth = 1.6; c.beginPath();
    for (const s of [-1, 1]) { c.moveTo(s * 34, -160); c.lineTo(s * 72, -167); c.moveTo(s * 34, -155); c.lineTo(s * 72, -152); }
    c.stroke();
    if (hs) {
        c.save(); c.translate(4, -228 + hs.dy); c.rotate(0.18 + hs.rot);
        partyHat(c, 38, 64, '#8a4fe0', '#ffd23f', '#ff7ac8'); c.restore();
    }
    c.restore();
    c.restore();
}

const FONT = 'italic 700 60px Georgia, "Times New Roman", serif';
const TXT = [{ s: 'Merry', x: 120, y: 95 }, { s: 'Christmas', x: 45, y: 160 }];
{ const m = LT; m.font = FONT; TXT.forEach(l => (l.w = m.measureText(l.s).width)); }
const TDUR = (T.TX1 - T.TX0) / 2;
const HEARTS = [];
{
    const R = rng(5);
    for (let t0 = T.HOP + 0.1; t0 < T.TXOUT; t0 += 0.55)
        HEARTS.push({ t0, x: BX + (R() - 0.5) * 170, y: 190 + R() * 30, s: 13 + R() * 7, p: R() * 6.28 });
    const spots = [[BX, 190], [BUN_X, 385], [CAT_X, 395]];
    for (let t0 = T.PARTY, i = 0; t0 < T.LOOP - 1; t0 += 0.35, i++) {
        const [hx, hy] = spots[i % 3];
        HEARTS.push({ t0, x: hx + (R() - 0.5) * 60, y: hy + R() * 20, s: 11 + R() * 6, p: R() * 6.28 });
    }
}
const CONF = [];
{
    const R = rng(33), cols = ['#ff5a5f', '#ffd23f', '#4cc9f0', '#b388ff', '#6ee7a0', '#ff8fd0'];
    [[T.HAT0, BX, 130], [T.HAT1, BUN_X, 372], [T.HAT2, CAT_X, 384]].forEach(([th, x, y]) => {
        for (let k = 0; k < 34; k++)
            CONF.push({ t0: th + 0.45, x, y, vx: (R() - 0.5) * 240, vy: -(130 + R() * 170), s: 4 + R() * 3, sp: (R() - 0.5) * 14, p: R() * 6.28, col: cols[(R() * 6) | 0] });
    });
}
function heart(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.4);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
    c.fill();
}
function drawTop(c, t) {
    if (t > T.IN && t < T.FILL1 + 0.6) {
        const n = Math.floor(clamp((t - T.IN) / (T.OUT - T.IN)) * (OUTLINE.length - 1));
        c.globalAlpha = 1 - clamp((t - T.FILL1 + 0.3) / 0.6);
        c.strokeStyle = '#efe6d6'; c.lineWidth = 5; c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i <= n; i++) i ? c.lineTo(...OUTLINE[i]) : c.moveTo(...OUTLINE[i]);
        c.stroke(); c.globalAlpha = 1;
    }
    const gp = clamp((t - T.G0) / (T.G1 - T.G0));
    if (gp > 0) {
        const n = Math.floor(gp * 60);
        c.strokeStyle = '#2f6a38'; c.lineWidth = 3; c.beginPath();
        for (let i = 0; i <= n; i++) i ? c.lineTo(...GARLAND[i]) : c.moveTo(...GARLAND[i]);
        c.stroke();
        for (let i = 2; i <= n; i += 4) {
            const [x, y] = GARLAND[i], k = 0.6 + 0.4 * Math.sin(t * 4 + i);
            c.fillStyle = BULB[(i >> 2) % 5];
            c.globalAlpha = 0.3 * k; ell(c, x, y + 6, 12, 12); c.fill();
            c.globalAlpha = k; ell(c, x, y + 6, 5, 7); c.fill();
        }
        c.globalAlpha = 1;
    }
    if (t > T.BG1 - 0.3 && t < T.WAKE) {                     // z z z
        c.fillStyle = '#dfe8ff';
        for (let k = 0; k < 3; k++) {
            const a = (t * 0.7 + k / 3) % 1;
            c.globalAlpha = Math.sin(a * Math.PI);
            c.font = `bold ${14 + a * 12}px monospace`;
            c.fillText('z', BX + 80 + a * 50, 215 - a * 70);
        }
        c.globalAlpha = 1;
    }
    if (t > T.GRR && t < T.GRR + 1.8) {
        const pop = easeOut(clamp((t - T.GRR) / 0.2));
        c.globalAlpha = 1 - clamp((t - T.GRR - 1.4) / 0.4);
        c.fillStyle = '#ffffff'; c.font = `bold ${24 * pop}px monospace`;
        c.fillText('grr!', BX + 100, 205); c.globalAlpha = 1;
    }
    for (const h of HEARTS) {
        const age = t - h.t0;
        if (age < 0 || age > 3.2) continue;
        c.globalAlpha = age < 0.3 ? age / 0.3 : 1 - clamp((age - 2.4) / 0.8);
        c.fillStyle = '#ff6fa3';
        heart(c, h.x + 10 * Math.sin(age * 3 + h.p), h.y - age * 45, h.s);
    }
    c.globalAlpha = 1;
    const fade = 1 - clamp((t - T.TXOUT) / 0.7);
    if (fade > 0) TXT.forEach((l, i) => {
        const p = clamp((t - T.TX0 - i * TDUR) / (TDUR * 0.9));
        if (p <= 0) return;
        c.save(); c.globalAlpha = fade; c.beginPath(); c.rect(l.x - 10, l.y - 70, l.w * p + 10, 95); c.clip();
        c.font = FONT; c.fillStyle = '#ffe7a0'; c.fillText(l.s, l.x, l.y);
        c.restore();
    });
    for (const q of CONF) {
        const age = t - q.t0;
        if (age < 0 || age > 2.4) continue;
        c.globalAlpha = 1 - clamp((age - 1.8) / 0.6);
        c.save();
        c.translate(q.x + q.vx * age + 10 * Math.sin(age * 7 + q.p), q.y + q.vy * age + 160 * age * age);
        c.rotate(age * q.sp + q.p); c.fillStyle = q.col; c.fillRect(-q.s / 2, -q.s / 2, q.s, q.s * 0.6);
        c.restore();
    }
    c.globalAlpha = 1;
}

function cometPos(t) {
    const O = OUTLINE, G = GARLAND;
    if (t < T.IN) { const u = ease(t / T.IN); return [lerp(-30, O[0][0], u), lerp(610, O[0][1], u)]; }
    if (t < T.OUT) {
        const f = ((t - T.IN) / (T.OUT - T.IN)) * (O.length - 1), i = f | 0, u = f - i;
        const a = O[i], b = O[Math.min(i + 1, O.length - 1)];
        return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    }
    if (t < T.G0) { const u = ease((t - T.OUT) / (T.G0 - T.OUT)), a = O[O.length - 1]; return [lerp(a[0], G[0][0], u), lerp(a[1], G[0][1], u)]; }
    if (t < T.G1) { const i = Math.min(60, Math.floor(((t - T.G0) / (T.G1 - T.G0)) * 60)); return G[i]; }
    if (t < T.G1 + 0.6) { const u = ease((t - T.G1) / 0.6); return [lerp(G[60][0], 660, u), lerp(G[60][1], -40, u)]; }
    if (t < T.TX0 - 0.6) return null;
    if (t < T.TX0) { const u = ease((t - T.TX0 + 0.6) / 0.6); return [lerp(-40, TXT[0].x, u), lerp(30, TXT[0].y - 22, u)]; }
    if (t < T.TX1) {
        const i = t < T.TX0 + TDUR ? 0 : 1, l = TXT[i], s = (t - T.TX0 - i * TDUR) / TDUR;
        if (s < 0.9) { const p = s / 0.9; return [l.x + l.w * p, l.y - 22 + 10 * Math.sin(p * 30)]; }
        const u = ease((s - 0.9) / 0.1), n = TXT[1];
        return i === 0 ? [lerp(l.x + l.w, n.x, u), lerp(l.y - 22, n.y - 22, u)] : [l.x + l.w, l.y - 22];
    }
    if (t < T.STAR) {
        const u = ease((t - T.TX1) / (T.STAR - T.TX1)), l = TXT[1];
        return [lerp(l.x + l.w, TX, u), lerp(l.y - 22, 62, u) - Math.sin(u * Math.PI) * 70];
    }
    return null;
}
let sparks = [], trail = [], burst = false;
const PASTEL = ['#fff3c4', '#ffd98a', '#ffe9f2', '#d6f0ff', '#fff'];
function drawComet(t, dt) {
    const R = Math.random, p = cometPos(t);
    if (p) {
        trail.unshift(p); if (trail.length > 14) trail.pop();
        for (let k = 0; k < 3; k++)
            sparks.push({ x: p[0] + (R() - 0.5) * 8, y: p[1] + (R() - 0.5) * 8, vx: (R() - 0.5) * 40, vy: (R() - 0.3) * 40, age: 0, life: 0.5 + R() * 0.8, ch: '*+.·\''[(R() * 5) | 0], col: PASTEL[(R() * 5) | 0] });
    } else trail = [];
    if (t > T.STAR && !burst) {
        burst = true;
        for (let k = 0; k < 70; k++) {
            const a = R() * Math.PI * 2, v = 40 + R() * 140;
            sparks.push({ x: TX, y: 62, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.8 + R() * 0.9, ch: '*+.'[(R() * 3) | 0], col: PASTEL[(R() * 5) | 0] });
        }
    }
    ctx.font = 'bold 10px monospace';
    sparks = sparks.filter(s => (s.age += dt) < s.life);
    for (const s of sparks) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 20 * dt;
        ctx.globalAlpha = 1 - s.age / s.life; ctx.fillStyle = s.col; ctx.fillText(s.ch, s.x, s.y);
    }
    trail.forEach((q, i) => { ctx.globalAlpha = 0.6 * (1 - i / 14); ctx.fillStyle = '#ffe6a8'; ell(ctx, q[0], q[1], 3 - i * 0.18, 3 - i * 0.18); ctx.fill(); });
    ctx.globalAlpha = 1;
    if (p) {
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 28);
        g.addColorStop(0, 'rgba(255,245,210,.95)'); g.addColorStop(0.25, 'rgba(255,215,140,.5)'); g.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = g; ctx.fillRect(p[0] - 30, p[1] - 30, 60, 60);
        ctx.fillStyle = '#fff'; ell(ctx, p[0], p[1], 3.5, 3.5); ctx.fill();
    }
}


const FW = [];
{
    const R = rng(21), cols = ['#ff6b6b', '#ffd93d', '#6bcbff', '#c77dff', '#7dffb2', '#ff9ad5', '#fff3c4'];
    for (let i = 0; i < 10; i++) {
        const ex = 70 + R() * 460, ey = 70 + R() * 170, n = 44 + ((R() * 20) | 0), ring = R() < 0.5, ps = [];
        for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + R() * 0.1, v = ring ? 105 + R() * 10 : 40 + R() * 110;
            ps.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, ch: '*+.'[(R() * 3) | 0], p: R() * 6.28 });
        }
        FW.push({ t0: T.FW0 + i * 0.46 + R() * 0.2, sx: ex + (R() - 0.5) * 60, ex, ey, col: cols[i % cols.length], ps, rise: 0.85 });
    }
}
function drawFireworks(t) {
    ctx.font = 'bold 12px monospace';
    for (const f of FW) {
        const a = t - f.t0;
        if (a < 0 || a > f.rise + 1.9) continue;
        ctx.fillStyle = f.col;
        if (a < f.rise) {
            const u = a / f.rise;
            for (let j = 0; j < 8; j++) {
                const e = easeOut(Math.max(0, u - j * 0.03));
                ctx.globalAlpha = 0.8 * (1 - j / 8);
                ctx.fillText(j ? '.' : '*', lerp(f.sx, f.ex, e), lerp(340, f.ey, e));
            }
        } else {
            const b = a - f.rise;
            if (b < 0.18) {
                const g = ctx.createRadialGradient(f.ex, f.ey, 0, f.ex, f.ey, 70);
                g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.globalAlpha = 1 - b / 0.18; ctx.fillStyle = g; ctx.fillRect(f.ex - 70, f.ey - 70, 140, 140);
                ctx.fillStyle = f.col;
            }
            const d = (1 - Math.exp(-1.8 * b)) / 1.8, life = 1.7;
            for (const q of f.ps) {
                const al = (1 - Math.pow(b / life, 1.5)) * (0.7 + 0.3 * Math.sin(b * 30 + q.p));
                if (al <= 0) continue;
                ctx.globalAlpha = al;
                ctx.fillText(q.ch, f.ex + q.vx * d, f.ey + q.vy * d + 35 * b * b);
            }
        }
    }
    ctx.globalAlpha = 1;
}

const RAMP = " .`'-:;~+=*!icoxae%#&@";
const NOISE = new Float32Array(N); { const R = rng(9); for (let i = 0; i < N; i++) NOISE[i] = R(); }
const CR = new Float32Array(N), CG = new Float32Array(N), CB = new Float32Array(N), LUM = new Float32Array(N);
const glow = document.createElement('canvas'); glow.width = W / 4; glow.height = H / 4;
const gctx = glow.getContext('2d');

function render(t, dt) {
    begin(LB); drawBg(LB, t);
    begin(LR); drawBear(LR, t); drawBunny(LR, t); drawCat(LR, t);
    begin(LT); drawTop(LT, t);
    const b = LB.getImageData(0, 0, COLS, ROWS).data;
    const r = LR.getImageData(0, 0, COLS, ROWS).data;
    const o = LT.getImageData(0, 0, COLS, ROWS).data;
    const pBg = clamp((t - T.BG0) / (T.BG1 - T.BG0));
    for (let i = 0, j = 0; i < N; i++, j += 4) {
        const cx = i % COLS, cy = (i / COLS) | 0;
        const d = Math.hypot((cx * CW - BX) / W, (cy * CH - 380) / H);
        const vis = clamp((pBg * 1.6 - d * 0.9 - NOISE[i] * 0.5) * 4);
        let R = b[j] * vis, G = b[j + 1] * vis, B = b[j + 2] * vis;
        const ar = r[j + 3] / 255, at = o[j + 3] / 255;
        R = R * (1 - ar) + r[j] * ar; G = G * (1 - ar) + r[j + 1] * ar; B = B * (1 - ar) + r[j + 2] * ar;
        R = R * (1 - at) + o[j] * at; G = G * (1 - at) + o[j + 1] * at; B = B * (1 - at) + o[j + 2] * at;
        CR[i] = R; CG[i] = G; CB[i] = B;
        LUM[i] = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.font = `700 ${CH + 1}px ui-monospace,Menlo,Consolas,monospace`;
    ctx.textBaseline = 'top';
    let count = 0;
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
        const i = cy * COLS + cx, L = LUM[i];
        if (L < 0.035) continue;
        let ch = '';
        if (L > 0.1 && cx > 0 && cx < COLS - 1 && cy > 0 && cy < ROWS - 1) {
            const gx = LUM[i + 1] - LUM[i - 1], gy = LUM[i + COLS] - LUM[i - COLS];
            if (gx * gx + gy * gy > 0.09) {
                const a = Math.atan2(Math.abs(gy), Math.abs(gx));
                ch = a < 0.39 ? '|' : a > 1.18 ? '-' : gx * gy > 0 ? '/' : '\\';
            }
        }
        if (!ch) ch = RAMP[Math.min(RAMP.length - 1, 1 + ((Math.pow(L, 0.75) * (RAMP.length - 1)) | 0))];
        const m = Math.max(CR[i], CG[i], CB[i]) / 255, f = (0.45 + 0.55 * m) / Math.max(m, 0.01);
        ctx.fillStyle = `rgb(${(CR[i] * f) | 0},${(CG[i] * f) | 0},${(CB[i] * f) | 0})`;
        ctx.fillText(ch, cx * CW, cy * CH);
        count++;
    }
    gctx.clearRect(0, 0, glow.width, glow.height);
    gctx.drawImage(scene, 0, 0, glow.width, glow.height);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5;
    ctx.drawImage(glow, 0, 0, W, H);
    ctx.globalAlpha = 1;
    drawComet(t, dt);
    drawFireworks(t);
    ctx.globalCompositeOperation = 'source-over';
    return count + sparks.length;
}

const linesEl = document.getElementById('lines'), stEl = document.getElementById('st');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function hl(s) {
    const re = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|of|new|true|false|null|continue)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
        out += esc(s.slice(last, m.index));
        const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'm' : 'f';
        out += `<span class="${cls}">${esc(m[0])}</span>`;
        last = re.lastIndex;
    }
    return out + esc(s.slice(last));
}

const SRC = [drawBear, drawBunny, drawCat, partyHat, drawSanta, drawDeer, drawFireworks, drawTop, render]
    .map(f => f.toString()).join('\n\n').split('\n');
linesEl.innerHTML = SRC.map((l, i) => `<div class="ln"><span class="n">${i + 1}</span><span>${hl(l) || ' '}</span></div>`).join('');
const rows = linesEl.children;
let cur = -1;
function scrollCode(t) {
    const c = Math.floor(clamp(t / T.LOOP) * (SRC.length - 1));
    if (c === cur) return;
    if (cur >= 0) rows[cur].classList.remove('cur');
    rows[c].classList.add('cur'); cur = c;
    linesEl.style.transform = `translateY(${-Math.max(0, c - 5) * 15}px)`;
}

const offset = parseFloat((location.hash.match(/t=([\d.]+)/) || [])[1]) || 0;
let start = performance.now() - offset * 1000, prev = performance.now(), frame = 0;
function restart() { start = performance.now(); sparks = []; trail = []; burst = false; frame = 0; }
scene.addEventListener('click', restart);
function loop(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    let t = (now - start) / 1000;
    if (t > T.LOOP) { restart(); t = 0; }
    const n = render(t, dt);
    scrollCode(t);
    if (typeof Sound !== 'undefined') Sound.update(t);
    frame++;
    stEl.textContent = `frame ${frame}   glyphs+strokes ${n.toLocaleString('en')}   t ${t.toFixed(2)}s`;
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);