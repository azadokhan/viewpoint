'use strict';
/* =========================================================
   oc_inside.js — OpenCity's 'enter any building'. Houses,
   apartments, offices and warehouses get a front door you can
   walk through, into rooms laid out from that address: furniture,
   the people who live or work there, and things worth taking.
   Get seen and they call 911. Stay too long and HPD comes in.
   ========================================================= */
const OCRooms = (() => {
  /* ---------- textures: drawn once, shared by every room, measured in metres ---------- */
  const TC = {};
  const tex = (key, w, h, draw) => TC[key] || (TC[key] = (() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; let s = 7; for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    draw(c.getContext('2d'), w, h, mulberry32(s)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
  })());
  const speck = (g, w, h, n, a, s, rr) => { for (let i = 0; i < n; i++) { g.fillStyle = rr() < 0.5 ? `rgba(0,0,0,${rr() * a})` : `rgba(255,255,255,${rr() * a})`; g.fillRect(rr() * w, rr() * h, s, s); } };
  const T = {
    planks: tone => tex('planks' + tone, 512, 512, (g, w, h, rr) => {
      const [r0, g0, b0] = { oak: [148, 104, 64], koa: [98, 57, 35], ash: [132, 115, 92] }[tone];
      for (let i = 0; i < 16; i++) { let x = -rr() * 200; while (x < w) { const L = 150 + rr() * 190, v = 0.86 + rr() * 0.26; g.fillStyle = `rgb(${r0 * v | 0},${g0 * v | 0},${b0 * v | 0})`; g.fillRect(x, i * 32, L, 32); for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(${r0 * 0.4 | 0},${g0 * 0.35 | 0},${b0 * 0.3 | 0},${0.08 + rr() * 0.13})`; g.lineWidth = 0.7 + rr(); const y = i * 32 + rr() * 32; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L * 0.3, y + rr() * 6 - 3, x + L * 0.6, y + rr() * 6 - 3, x + L, y); g.stroke(); } g.fillStyle = 'rgba(20,10,4,.5)'; g.fillRect(x, i * 32, 1.5, 32); x += L; } g.fillStyle = 'rgba(20,10,4,.42)'; g.fillRect(0, i * 32, w, 1.4); g.fillStyle = 'rgba(255,240,215,.12)'; g.fillRect(0, i * 32 + 1.4, w, 1.2); }
    }),
    tile: c => tex('tile' + c, 256, 256, (g, w, h, rr) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = `rgba(${rr() < 0.5 ? '0,0,0' : '255,255,255'},${rr() * 0.07})`; g.fillRect(i * 64, j * 64, 64, 64); } speck(g, w, h, 2600, 0.035, 2, rr); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(70,64,56,.55)'; g.fillRect(i * 64, 0, 2.5, h); g.fillRect(0, i * 64, w, 2.5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(i * 64 + 2.5, 0, 1, h); g.fillRect(0, i * 64 + 2.5, w, 1); } }),
    carpet: c => tex('carpet' + c, 256, 256, (g, w, h, rr) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(i * 128, j * 128, 128, 128); for (let k = 0; k < 42; k++) { g.fillStyle = `rgba(${rr() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; (i + j) % 2 ? g.fillRect(i * 128 + k * 3, j * 128, 1.5, 128) : g.fillRect(i * 128, j * 128 + k * 3, 128, 1.5); } } speck(g, w, h, 12000, 0.11, 1.4, rr); }),
    conc: () => tex('conc', 512, 512, (g, w, h, rr) => { g.fillStyle = '#6d6c68'; g.fillRect(0, 0, w, h); for (let k = 0; k < 34; k++) { const x = rr() * w, y = rr() * h, r = 30 + rr() * 90, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rr() < 0.6 ? 'rgba(50,46,40,.09)' : 'rgba(255,255,255,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } speck(g, w, h, 16000, 0.08, 1.6, rr); g.strokeStyle = 'rgba(40,38,34,.55)'; g.lineWidth = 2.5; g.strokeRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(40,36,30,.3)'; g.lineWidth = 1; g.beginPath(); let x = rr() * w, y = rr() * h; g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += rr() * 34 - 12; y += rr() * 34 - 12; g.lineTo(x, y); } g.stroke(); } }),
    plaster: () => tex('plaster', 256, 256, (g, w, h, rr) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, 0.028, 2, rr); }),
    block: () => tex('block', 256, 256, (g, w, h, rr) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, 0.05, 2, rr); g.fillStyle = 'rgba(60,60,60,.28)'; for (let j = 0; j < 4; j++) { g.fillRect(0, j * 64, w, 2); for (let i = 0; i < 2; i++) g.fillRect(i * 128 + (j % 2) * 64, j * 64, 2, 64); } }),
    grain: () => tex('grain', 256, 256, (g, w, h, rr) => { g.fillStyle = '#f2ece4'; g.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(70,40,18,${0.05 + rr() * 0.16})`; g.lineWidth = 0.6 + rr() * 1.6; const y = rr() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rr() * 14 - 7, w * 0.7, y + rr() * 14 - 7, w, y); g.stroke(); } }),
    weave: () => tex('weave', 128, 128, (g, w, h, rr) => { g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { g.fillStyle = `rgba(0,0,0,${(i + j) % 2 ? 0.07 : 0.015 + rr() * 0.03})`; g.fillRect(i * 4, j * 4, 4, 4); } }),
    crate: () => tex('crate', 256, 256, (g, w, h, rr) => { g.fillStyle = '#b78d58'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const v = 0.85 + rr() * 0.3; g.fillStyle = `rgb(${183 * v | 0},${141 * v | 0},${88 * v | 0})`; g.fillRect(0, i * 43, w, 41); g.fillStyle = 'rgba(40,22,8,.6)'; g.fillRect(0, i * 43 + 41, w, 2); } g.fillStyle = 'rgba(120,84,44,1)'; g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h); g.save(); g.translate(w / 2, h / 2); g.rotate(0.78); g.fillRect(-190, -12, 380, 24); g.restore(); speck(g, w, h, 5000, 0.12, 2, rr); }),
    rug: k => tex('rug' + k, 512, 384, (g, w, h, rr) => { const P = [['#7a2f2a', '#e6c79a', '#23384a'], ['#2c4a5e', '#e9dcc2', '#c9743a'], ['#d8cbb2', '#6a7a5c', '#b5563c']][k]; g.fillStyle = P[0]; g.fillRect(0, 0, w, h); g.strokeStyle = P[1]; g.lineWidth = 12; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 3; g.strokeRect(38, 38, w - 76, h - 76); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const x = 74 + i * 60.5, y = 70 + j * 61; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = (i + j) % 2 ? P[1] : P[2]; g.fillRect(-15, -15, 30, 30); g.fillStyle = P[0]; g.fillRect(-7, -7, 14, 14); g.restore(); } speck(g, w, h, 26000, 0.1, 1.6, rr); }),
    /* what you see out of the window */
    view: k => tex('view' + k, 256, 256, (g, w, h, rr) => {
      const q = g.createLinearGradient(0, 0, 0, h); (k === 'day' ? [[0, '#6fb2e8'], [0.55, '#cfe8f6'], [1, '#f3f6ee']] : k === 'dusk' ? [[0, '#4a5a9a'], [0.5, '#f2a56b'], [1, '#ffd9a0']] : [[0, '#0b1226'], [0.7, '#1a2748'], [1, '#2a3552']]).forEach(s => q.addColorStop(s[0], s[1])); g.fillStyle = q; g.fillRect(0, 0, w, h);
      const hill = (y, c, a) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); let yy = y; for (let x = 0; x <= w; x += 8) { yy += (rr() - 0.5) * a; g.lineTo(x, yy + Math.sin(x * 0.03 + y) * a * 2); } g.lineTo(w, h); g.fill(); };
      const nt = k === 'night'; hill(140, nt ? '#121a30' : k === 'dusk' ? '#6a5a7a' : '#7fa3a0', 7); hill(172, nt ? '#0d1424' : k === 'dusk' ? '#3f4a48' : '#5d8a5c', 5);
      if (nt) for (let i = 0; i < 46; i++) { g.fillStyle = pick(['#ffd98a', '#fff0c8', '#ffb45a'], rr); g.fillRect(rr() * w, 176 + rr() * 60, 2.4, 2.4); }
      for (let i = 0; i < 3; i++) { const x = 30 + i * 92 + rr() * 20, y = 150 + rr() * 20; g.strokeStyle = nt ? '#070b14' : '#5a4632'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 8, y + 50, x + 4, y); g.stroke(); g.strokeStyle = nt ? '#0a1018' : '#2f6a38'; g.lineWidth = 4; for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; g.beginPath(); g.moveTo(x + 4, y); g.quadraticCurveTo(x + 4 + Math.cos(t) * 22, y - 16 + Math.sin(t) * 6, x + 4 + Math.cos(t) * 38, y + 8 + Math.sin(t) * 14); g.stroke(); } }
    }),
    art: k => tex('art' + k, 256, 192, (g, w, h, rr) => {
      if (k === 0) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f2744a'); q.addColorStop(0.55, '#ffd08a'); q.addColorStop(0.56, '#1f5f7a'); q.addColorStop(1, '#0f3346'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(w * 0.6, h * 0.5, 24, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,200,.5)'; for (let i = 0; i < 8; i++) g.fillRect(w * 0.6 - 26 + rr() * 20, h * 0.58 + i * 9, 20 + rr() * 30, 2.5); }
      else if (k === 1) { g.fillStyle = '#f1e9dc'; g.fillRect(0, 0, w, h); for (const [x, y, r, c] of [[80, 90, 46, '#d9583b'], [150, 74, 34, '#e9a13b'], [140, 124, 52, '#28556b']]) { g.fillStyle = c; g.globalAlpha = 0.86; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1; }
      else if (k === 2) { g.fillStyle = '#dfeae2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f6a4a'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + (i - 2) * 24, h / 2, w / 2 + (i - 2) * 54, 34 + Math.abs(i - 2) * 26); g.stroke(); for (let t = 0.35; t < 1; t += 0.1) { const x = lerp(w / 2, w / 2 + (i - 2) * 54, t), y = lerp(h, 34 + Math.abs(i - 2) * 26, t); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 13, y - 9); g.lineTo(x, y); g.lineTo(x + 13, y - 9); g.stroke(); } } }
      else if (k === 3) { g.fillStyle = '#15283a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9f2f4'; for (let i = 0; i < 9; i++) { g.lineWidth = 2 + i * 0.5; g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, 60 + i * 15 + Math.sin(x * 0.03 + i * 0.7) * (16 - i)); g.stroke(); } }
      else { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const x = 60 + i * 68, y = 96 + (i % 2) * 14; for (let a = 0; a < 5; a++) { const t = a / 5 * TAU; g.fillStyle = ['#e0457b', '#f2a03b', '#d7263d'][i]; g.beginPath(); g.ellipse(x + Math.cos(t) * 17, y + Math.sin(t) * 17, 17, 11, t, 0, TAU); g.fill(); } g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); } }
    }),
    screen: k => tex('screen' + k, 256, 160, (g, w, h, rr) => {
      if (k === 0) { g.fillStyle = '#f5f7fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b7f4a'; g.fillRect(0, 0, w, 16); g.strokeStyle = '#cfd6dd'; for (let i = 0; i < 9; i++) { g.strokeRect(i * 32, 16, 32, h); } for (let j = 0; j < 12; j++) { g.beginPath(); g.moveTo(0, 28 + j * 12); g.lineTo(w, 28 + j * 12); g.stroke(); for (let i = 0; i < 7; i++) if (rr() < 0.8) { g.fillStyle = i ? '#5a6672' : '#26323e'; g.fillRect(i * 32 + 5, 20 + j * 12, 10 + rr() * 14, 4); } } }
      else if (k === 1) { g.fillStyle = '#12161f'; g.fillRect(0, 0, w, h); for (let j = 0; j < 17; j++) { let x = 12 + Math.floor(rr() * 4) * 12; for (let i = 0; i < 4; i++) { const L = 12 + rr() * 34; g.fillStyle = pick(['#7fd1ff', '#ffb86b', '#c792ea', '#a5e075', '#d6deeb'], rr); g.fillRect(x, 10 + j * 9, L, 4); x += L + 6; } } }
      else if (k === 2) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#22324f'; g.fillRect(0, 0, 58, h); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(8, 14 + i * 16, 36, 5); } for (let i = 0; i < 7; i++) { const H = 20 + rr() * 78; g.fillStyle = ['#3a7bd5', '#e9853b'][i % 2]; g.fillRect(74 + i * 25, h - 18 - H, 17, H); } g.fillStyle = '#26323e'; g.fillRect(74, 14, 90, 8); }
      else if (k === 3) { g.fillStyle = '#eef2f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6db5'; g.fillRect(0, 0, w, 20); for (let j = 0; j < 8; j++) { g.fillStyle = j === 1 ? '#d7e6fb' : '#ffffff'; g.fillRect(6, 26 + j * 16, w - 12, 14); g.fillStyle = '#4a5560'; g.fillRect(14, 31 + j * 16, 40 + rr() * 20, 4); g.fillStyle = '#9aa4ae'; g.fillRect(90, 31 + j * 16, 60 + rr() * 80, 4); } }
      else if (k === 4) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3a8fd0'); q.addColorStop(0.5, '#bfe6f2'); q.addColorStop(0.52, '#1f86a8'); q.addColorStop(1, '#0d4a66'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#f4fbff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(40 + i * 50, 98 + (i % 2) * 14, 40, 5, 0, 0, TAU); g.fill(); } g.fillStyle = '#c3272b'; g.fillRect(0, h - 30, w, 22); g.fillStyle = '#fff'; g.font = '800 14px Nunito, Arial'; g.fillText('SURF REPORT: 6 FT, GLASSY', 10, h - 14); }
      else { g.fillStyle = '#1a2a52'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b48a'; g.beginPath(); g.arc(w * 0.36, 66, 22, 0, TAU); g.fill(); g.fillStyle = '#2a3a6a'; g.fillRect(w * 0.36 - 38, 88, 76, 50); g.fillStyle = '#3f8fd0'; g.fillRect(w * 0.6, 26, 84, 64); g.fillStyle = '#fff'; g.fillRect(w * 0.6 + 8, 40, 50, 6); g.fillRect(w * 0.6 + 8, 54, 66, 6); g.fillStyle = '#c3272b'; g.fillRect(0, h - 32, w, 24); g.fillStyle = '#fff'; g.font = '900 15px Nunito, Arial'; g.fillText('KHON: ANOTHER HEIST DOWNTOWN', 8, h - 15); }
    }),
    board: () => tex('board', 512, 256, (g, w, h, rr) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b5fb0'; g.lineWidth = 4; g.strokeRect(40, 46, 90, 50); g.strokeRect(210, 46, 90, 50); g.strokeRect(210, 150, 90, 50); g.beginPath(); g.moveTo(130, 71); g.lineTo(210, 71); g.moveTo(255, 96); g.lineTo(255, 150); g.stroke(); g.strokeStyle = '#c3272b'; g.beginPath(); g.moveTo(340, 200); for (let i = 0; i < 7; i++) g.lineTo(340 + i * 22, 200 - i * 17 + rr() * 22); g.stroke(); for (let i = 0; i < 7; i++) { g.fillStyle = pick(['#ffe066', '#ff9fb0', '#9fe0ff', '#b5f0a0'], rr); g.fillRect(30 + i * 22 + rr() * 10, 118 + rr() * 90, 26, 26); } g.fillStyle = '#26323e'; g.font = '800 22px Nunito, Arial'; g.fillText('Q3: STOP LOSING VANS', 200, 32); }),
    hazard: () => tex('hazard', 128, 128, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181b'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 160, 0); g.lineTo(i * 64 + 128, 0); g.fill(); } }),
    ribs: () => tex('ribs', 64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(0.25, 'rgba(0,0,0,.02)'); q.addColorStop(0.75, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }),
    glow: () => tex('glow', 64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,110,.95)'); q.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })
  };
  const EMAILS = ['"Whoever keeps parking in my spot: I will find you." From Facilities', '"Reminder: the Q3 party is cancelled. Again." From HR', '"The backup server is under the third desk. Do not tell Dave." From IT', '"Whoever ate my poke bowl, I have the camera footage." From Karen', '"Invoice attached. Please pay this time." From Accounting', '"The copier is haunted. Use the other one." From Facilities'];

  /* a box whose edges are rounded just enough to catch the light; UVs in metres */
  function bevel(w, h, d, b = 0.01) {
    b = Math.min(b, w * 0.45, h * 0.45, d * 0.45);
    const X = w / 2, Y = h / 2, Z = d / 2, x = X - b, y = Y - b, z = Z - b, P = [], N = [], U = [];
    const V = (f, i, j, k) => f === 0 ? [i * X, j * y, k * z, i, 0, 0, k * z, j * y] : f === 1 ? [i * x, j * Y, k * z, 0, j, 0, i * x, k * z] : [i * x, j * y, k * Z, 0, 0, k, i * x, j * y];
    const tri = (a, e, c) => { const ux = e[0] - a[0], uy = e[1] - a[1], uz = e[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], k = (uy * vz - uz * vy) * (a[3] + e[3] + c[3]) + (uz * vx - ux * vz) * (a[4] + e[4] + c[4]) + (ux * vy - uy * vx) * (a[5] + e[5] + c[5]); for (const v of k < 0 ? [a, c, e] : [a, e, c]) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); } };
    const quad = (a, e, c, f) => { tri(a, e, c); tri(a, c, f); };
    for (const s of [-1, 1]) { quad(V(0, s, -1, -1), V(0, s, 1, -1), V(0, s, 1, 1), V(0, s, -1, 1)); quad(V(1, -1, s, -1), V(1, 1, s, -1), V(1, 1, s, 1), V(1, -1, s, 1)); quad(V(2, -1, -1, s), V(2, 1, -1, s), V(2, 1, 1, s), V(2, -1, 1, s)); }
    for (const a of [-1, 1]) for (const c of [-1, 1]) { quad(V(0, a, c, -1), V(0, a, c, 1), V(1, a, c, 1), V(1, a, c, -1)); quad(V(0, a, -1, c), V(0, a, 1, c), V(2, a, 1, c), V(2, a, -1, c)); quad(V(1, -1, a, c), V(1, 1, a, c), V(2, 1, a, c), V(2, -1, a, c)); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) tri(V(0, i, j, k), V(1, i, j, k), V(2, i, j, k));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  }
  OC.bevel = bevel;
  /* hanging cloth */
  function cloth(w, h, folds, depth = 0.05) { const g = new THREE.PlaneGeometry(w, h, folds * 6, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * folds * TAU) * depth * (1 - 0.35 * (p.getY(i) / h + 0.5))); g.computeVertexNormals(); return g; }

  /* the shell of a room and the tools to furnish it. The front door is at z = -D/2, looking in along +z */
  function kit(W, D, H, o, rnd) {
    const sc = new THREE.Group(), I = { root: sc, W, D, H, obst: [], people: [], loot: [], terms: [], mats: [], geos: [], spin: [], exit: { x: 0, z: -D / 2 + 0.7 }, hint: '' }, MC = {};
    const M = (c, x = {}) => { const k = c + JSON.stringify(x, (kk, v) => v && v.isTexture ? v.uuid : v && v.isColor ? v.getHexString() : v); if (MC[k]) return MC[k]; const { uv, ...r } = x, m = new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c), roughness: 0.75, metalness: 0, envMapIntensity: 0.35 }, r)); m.userData.uv = uv || 1; I.mats.push(m); return (MC[k] = m); };
    const wood = (c = '#7a5638', x = {}) => M(c, Object.assign({ map: T.grain(), uv: 0.9, roughness: 0.55 }, x)), fabric = c => M(c, { map: T.weave(), uv: 2.4, roughness: 0.96 }), glow = (c, k = 1) => M('#ffffff', { emissive: new THREE.Color(c), emissiveIntensity: k });
    const solid = (x0, z0, x1, z1, h) => I.obst.push([x0, z0, x1, z1, h]);
    const at = (x = 0, z = 0, ry = 0, y0 = 0) => {
      const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = ry; sc.add(g); const cs = Math.cos(ry), sn = Math.sin(ry);
      const q = {
        g, add(geo, m, px = 0, py = 0, pz = 0, r) { const ob = new THREE.Mesh(geo, m); ob.position.set(px, py, pz); if (r) ob.rotation.set(r[0], r[1] || 0, r[2] || 0); g.add(ob); return ob; },
        b(w, h, d, px, py, pz, m, r, bv) { return q.add(bevel(w, h, d, bv), m, px, py + h / 2, pz, r); },
        s(w, h, d, px, py, pz, m, r, rad) { return q.add(roundedBox(w, h, d, rad || Math.min(w, h, d) * 0.44, 4), m, px, py + h / 2, pz, r); },
        c(r0, h, px, py, pz, m, r1, seg = 18, r) { return q.add(new THREE.CylinderGeometry(r1 == null ? r0 : r1, r0, h, seg), m, px, py + h / 2, pz, r); },
        ball(r, px, py, pz, m, sx = 1, sy = 1, sz = 1) { const geo = new THREE.SphereGeometry(r, 16, 12); geo.scale(sx, sy, sz); return q.add(geo, m, px, py, pz); },
        plane(w, h, px, py, pz, m, r) { return q.add(new THREE.PlaneGeometry(w, h), m, px, py, pz, r); },
        solid(w, d, h, px = 0, pz = 0) { const cx = x + px * cs + pz * sn, cz = z - px * sn + pz * cs, hw = (Math.abs(w * cs) + Math.abs(d * sn)) / 2, hd = (Math.abs(w * sn) + Math.abs(d * cs)) / 2; solid(cx - hw, cz - hd, cx + hw, cz + hd, y0 + h); return q; },
        world(px, pz) { return [x + px * cs + pz * sn, z - px * sn + pz * cs]; }
      }; return q;
    };
    // floor, walls, ceiling, skirting
    const metres = (g, su, sv) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su, u.getY(i) * sv); return g; };
    const R0 = at(); R0.add(metres(new THREE.PlaneGeometry(W, D), W, D), M('#ffffff', { map: o.floor, uv: o.fuv, roughness: o.frough || 0.6, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 24 }), 0, 0, 0, [-Math.PI / 2]);
    const wallM = M(o.wall, { map: o.block ? T.block() : T.plaster(), uv: o.block ? 0.62 : 0.5, roughness: 0.94 });
    R0.add(metres(new THREE.PlaneGeometry(W, H), W, H), o.back ? M(o.back, { map: T.plaster(), uv: 0.5, roughness: 0.94 }) : wallM, 0, H / 2, D / 2, [0, Math.PI]); R0.add(metres(new THREE.PlaneGeometry(W, H), W, H), wallM, 0, H / 2, -D / 2);
    for (const s of [-1, 1]) R0.add(metres(new THREE.PlaneGeometry(D, H), D, H), wallM, s * W / 2, H / 2, 0, [0, -s * Math.PI / 2]);
    R0.add(metres(new THREE.PlaneGeometry(W, D), W, D), M(o.ceil || '#f6f3ec', { roughness: 1, emissive: new THREE.Color(o.ceil || '#f6f3ec'), emissiveIntensity: o.ceilGlow != null ? o.ceilGlow : 0.4 }), 0, H, 0, [Math.PI / 2]);
    if (o.trim) { const tm = M(o.trim, { roughness: 0.5 }), th = 0.1; R0.b(W, th, 0.025, 0, 0, D / 2 - 0.012, tm); for (const s of [-1, 1]) { R0.b((W - 1.2) / 2, th, 0.025, s * (W + 1.2) / 4, 0, -D / 2 + 0.012, tm); R0.b(0.025, th, D, s * (W / 2 - 0.012), 0, 0, tm); } }
    solid(-W / 2 - 0.6, -D / 2 - 0.6, W / 2 + 0.6, -D / 2, H); solid(-W / 2 - 0.6, D / 2, W / 2 + 0.6, D / 2 + 0.6, H); solid(-W / 2 - 0.6, -D / 2, -W / 2, D / 2, H); solid(W / 2, -D / 2, W / 2 + 0.6, D / 2, H);
    // inner walls with a doorway
    const doorGap = (axis, at0, a0, a1, g0, g1, m, casing) => {
      const t = 0.12, seg = (p0, p1, y0, y1) => { if (p1 - p0 < 0.02) return; const L = p1 - p0, c = (p0 + p1) / 2; axis === 'x' ? R0.b(t, y1 - y0, L, at0, y0, c, m, null, 0.004) : R0.b(L, y1 - y0, t, c, y0, at0, m, null, 0.004); if (y0 === 0) axis === 'x' ? solid(at0 - t / 2, p0, at0 + t / 2, p1, H) : solid(p0, at0 - t / 2, p1, at0 + t / 2, H); };
      if (g1 > g0) { seg(a0, g0, 0, H); seg(g1, a1, 0, H); seg(g0, g1, 2.12, H); if (casing) for (const [p, w, y, h] of [[g0, 0.08, 0, 2.12], [g1, 0.08, 0, 2.12], [(g0 + g1) / 2, g1 - g0 + 0.16, 2.12, 0.09]]) axis === 'x' ? R0.b(t + 0.05, h, w, at0, y, p, casing) : R0.b(w, h, t + 0.05, p, y, at0, casing); }
      else seg(a0, a1, 0, H);
    };
    // the way out
    const X = at(0, -D / 2 + 0.02);
    if (o.steelDoor) { X.b(1.24, 2.26, 0.05, 0, 0, 0, M('#2a2d31', { roughness: 0.5, metalness: 0.4 })); X.b(1.04, 2.12, 0.06, 0, 0, 0.02, M('#7d848c', { roughness: 0.45, metalness: 0.4 })); X.b(0.86, 0.06, 0.07, 0, 1.0, 0.07, M('#c8ccd2', { roughness: 0.3, metalness: 0.7 })); }
    else { const f = M('#f3efe6', { roughness: 0.5 }), dm = wood(pick(['#6a3b26', '#3b4f5e', '#40584a', '#7a5638'], rnd)); X.b(1.2, 2.24, 0.05, 0, 0, 0, f); X.b(0.98, 2.1, 0.05, 0, 0, 0.02, dm); for (const [y, h] of [[0.2, 0.75], [1.15, 0.75]]) for (const s of [-1, 1]) X.b(0.36, h, 0.02, s * 0.22, y, 0.045, dm); X.ball(0.035, 0.4, 1.02, 0.1, M('#d6b45a', { metalness: 0.9, roughness: 0.25 })); X.b(0.05, 0.12, 0.03, 0.4, 1.14, 0.05, M('#d6b45a', { metalness: 0.9, roughness: 0.25 })); }
    if (o.exitSign) { const m = M('#ffffff', { map: Tex.label('EXIT', { size: 50, color: '#ffffff', bg: '#1b7f3a', pad: 20 }), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.7 }); m.emissiveMap = m.map; X.b(0.66, 0.26, 0.06, 0, 2.38, 0.03, M('#1a1c1f')); X.plane(0.6, 0.2, 0, 2.51, 0.065, m); }
    // windows: a frame, the view outside, then curtains or blinds
    const hr = (typeof Realism !== 'undefined' && Realism.s && Realism.s.dayNight && Realism.hour) || 13, k = hr > 7 && hr < 17.6 ? 'day' : (hr > 5.6 && hr <= 7) || (hr >= 17.6 && hr < 19.2) ? 'dusk' : 'night'; I.night = k === 'night';
    const viewM = M('#ffffff', { map: T.view(k), roughness: 0.2 }); viewM.emissive = new THREE.Color('#ffffff'); viewM.emissiveMap = viewM.map; viewM.emissiveIntensity = k === 'day' ? 0.95 : k === 'dusk' ? 0.8 : 0.7; viewM.color.set('#111');
    const win = (x, z, ry, w = 1.6, h = 1.25, y = 0.95, style = 'curtain', c = '#e9dfcb') => {
      const q = at(x, z, ry), f = M('#f3efe6', { roughness: 0.5 }), cl = M(c, { map: T.weave(), uv: 3, roughness: 0.95, side: THREE.DoubleSide });
      q.plane(w, h, 0, y + h / 2, 0.012, viewM); for (const s of [-1, 1]) { q.b(0.07, h + 0.14, 0.06, s * (w / 2 + 0.03), y - 0.07, 0.03, f); q.b(w, 0.07, 0.06, 0, s < 0 ? y - 0.07 : y + h, 0.03, f); } q.b(0.035, h, 0.04, 0, y, 0.025, f); q.b(w, 0.035, 0.04, 0, y + h * 0.5, 0.025, f); q.b(w + 0.24, 0.04, 0.16, 0, y - 0.1, 0.08, f);
      if (style === 'curtain') { q.c(0.014, w + 0.9, 0, y + h + 0.16 - (w + 0.9) / 2, 0.13, M('#3a332a', { metalness: 0.6, roughness: 0.4 }), null, 8).rotation.z = Math.PI / 2; for (const s of [-1, 1]) q.add(cloth(0.52, h + 0.62, 4), cl, s * (w / 2 + 0.13), y + h / 2 - 0.13, 0.12); }
      else if (style === 'blind') for (let i = 0; i < Math.floor(h / 0.07) * 0.55; i++) q.b(w - 0.02, 0.006, 0.05, 0, y + h - 0.04 - i * 0.07, 0.06, M('#eceae4', { roughness: 0.6 }), [0.5]);
    };
    // small things rooms share
    const pic = (x, z, ry, k2, w = 0.9, h = 0.68, y = 1.5) => { const q = at(x, z, ry); q.b(w + 0.08, h + 0.08, 0.035, 0, y - h / 2 - 0.04, 0.018, wood('#2a2019')); q.plane(w, h, 0, y, 0.038, M('#ffffff', { map: T.art(k2), roughness: 0.5 })); };
    const plant = (x, z, s = 1, pot = '#c9c2b4') => { const q = at(x, z, rnd() * 6), lf = [M('#3f7a3a', { side: THREE.DoubleSide, roughness: 0.8 }), M('#2f6a34', { side: THREE.DoubleSide, roughness: 0.8 })]; q.c(0.15 * s, 0.32 * s, 0, 0, 0, M(pot, { roughness: 0.5 }), 0.2 * s, 20); q.c(0.175 * s, 0.02, 0, 0.29 * s, 0, M('#3a2a1c', { roughness: 1 })); for (let i = 0; i < 13; i++) { const a = i * 2.4, L = (0.62 + rnd() * 0.45) * s, g = new THREE.PlaneGeometry(0.17 * s, L, 2, 6), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const t = p.getY(v) / L + 0.5, wd = Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.07)); p.setXYZ(v, p.getX(v) * wd, t * L * Math.cos(t * 0.95), t * t * L * 0.62 + Math.abs(p.getX(v)) * 0.25); } g.computeVertexNormals(); q.add(g, lf[i % 2], 0, 0.28 * s, 0, [0, a, 0]).rotation.x = -(i % 3) * 0.12; } solid(x - 0.2 * s, z - 0.2 * s, x + 0.2 * s, z + 0.2 * s, 0.6); };
    const chair = (x, z, ry, c, cush) => { const q = at(x, z, ry), m = wood(c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.b(0.035, sz < 0 ? 0.92 : 0.45, 0.035, sx * 0.19, 0, sz * 0.19, m); q.b(0.44, 0.035, 0.44, 0, 0.44, 0, m); if (cush) q.s(0.4, 0.05, 0.4, 0, 0.47, 0.01, fabric(cush)); for (const y of [0.62, 0.76, 0.88]) q.b(0.36, 0.05, 0.02, 0, y, -0.19, m); q.solid(0.42, 0.42, 0.5); };
    const deskChair = (x, z, ry, c = '#25282d') => { const q = at(x, z, ry), m = M('#1d1f23', { roughness: 0.5 }), f = fabric(c); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; q.b(0.05, 0.03, 0.3, Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15, m, [0, a, 0]); q.ball(0.03, Math.sin(a) * 0.28, 0.035, Math.cos(a) * 0.28, m); } q.c(0.028, 0.34, 0, 0.08, 0, M('#8a9097', { metalness: 0.8, roughness: 0.3 })); q.s(0.48, 0.09, 0.46, 0, 0.42, 0, f); q.s(0.44, 0.56, 0.07, 0, 0.56, -0.22, f, [-0.1]); for (const s of [-1, 1]) { q.b(0.04, 0.2, 0.04, s * 0.26, 0.46, -0.04, m); q.b(0.06, 0.03, 0.26, s * 0.26, 0.65, -0.02, m); } };
    const mug = (q, x, y, z, c) => { q.c(0.036, 0.09, x, y, z, M(c, { roughness: 0.4 }), 0.04, 14); q.c(0.033, 0.004, x, y + 0.084, z, M('#3a2214')); };
    const lamp = (q, x, y, z, c = '#caa36a') => { q.c(0.07, 0.03, x, y, z, M(c, { roughness: 0.35 })); q.ball(0.075, x, y + 0.11, z, M(c, { roughness: 0.35 }), 1, 1.15, 1); q.c(0.008, 0.1, x, y + 0.18, z, M('#b9a070', { metalness: 0.8, roughness: 0.3 })); q.add(new THREE.CylinderGeometry(0.09, 0.15, 0.2, 20, 1, true), M('#f6ead2', { emissive: new THREE.Color('#ffd39a'), emissiveIntensity: 0.95, side: THREE.DoubleSide }), x, y + 0.34, z); };
    const loot = (x, z, y, label, amt, hold) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); I.mats.push(sp.material); sp.scale.setScalar(0.42); sp.position.set(x, y, z); sc.add(sp); I.loot.push({ x, z, y, label, amt: Math.round(amt), hold: hold || 1.4, sp }); };
    const person = (x, z, h, act = 'stand', y = 0, look = 'guest') => I.people.push({ x, z, h, act, y, look, seed: rnd() });
    /* join everything that never moves, one mesh per material */
    const bake = () => {
      sc.updateMatrixWorld(true); const by = new Map(), gone = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
      sc.traverse(ob => { if (!ob.isMesh || ob.userData.dyn) return; let p = ob.parent; while (p && p !== sc) { if (p.userData.dyn) return; p = p.parent; } if (!by.has(ob.material)) by.set(ob.material, []); by.get(ob.material).push(ob); });
      for (const [m, L] of by) {
        const gs = L.map(ob => ob.geometry.index ? ob.geometry.toNonIndexed() : ob.geometry); let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), s = m.userData.uv || 1; let i = 0;
        L.forEach((ob, q) => { const g = gs[q], p = g.attributes.position, no = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(ob.matrixWorld); for (let k = 0; k < p.count; k++, i++) { v.fromBufferAttribute(p, k).applyMatrix4(ob.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; v.fromBufferAttribute(no, k).applyMatrix3(nm).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; U[i * 2] = u.getX(k) * s; U[i * 2 + 1] = u.getY(k) * s; } ob.geometry.dispose(); gone.push(ob); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeBoundingSphere(); I.geos.push(g); const j = new THREE.Mesh(g, m); j.receiveShadow = false; sc.add(j);
      }
      for (const ob of gone) ob.parent.remove(ob); for (const c of sc.children.slice()) if (c.isGroup && !c.userData.dyn && !c.children.length) sc.remove(c);
    };
    return { I, sc, M, wood, fabric, glow, at, R0, solid, doorGap, wallM, win, pic, plant, chair, deskChair, mug, lamp, loot, person, bake };
  }

  /* ---------- furniture that more than one room uses. Local +z is the front ---------- */
  const sofa = (K, x, z, ry, w, c, c2) => {
    const q = K.at(x, z, ry), f = K.fabric(c), f2 = K.fabric(c2), leg = K.wood('#3a2719'), n = w > 1.4 ? 2 : 1, cw = (w - 0.42) / n;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.c(0.024, 0.12, sx * (w / 2 - 0.1), 0, sz * 0.36, leg, 0.03, 10);
    q.s(w - 0.06, 0.2, 0.86, 0, 0.11, 0, f, null, 0.05); q.s(w - 0.1, 0.56, 0.2, 0, 0.27, -0.36, f, [-0.1], 0.08); for (const s of [-1, 1]) q.s(0.21, 0.5, 0.9, s * (w / 2 - 0.105), 0.11, 0, f, null, 0.08);
    for (let i = 0; i < n; i++) { const cx = -w / 2 + 0.21 + cw * (i + 0.5); q.s(cw - 0.015, 0.17, 0.7, cx, 0.29, 0.08, f, null, 0.065); q.s(cw - 0.04, 0.4, 0.17, cx, 0.42, -0.21, f, [-0.2], 0.075); }
    q.s(0.38, 0.38, 0.13, -w / 2 + 0.42, 0.45, -0.04, f2, [-0.38, 0.35, 0.1]); if (n > 1) q.s(0.38, 0.38, 0.13, w / 2 - 0.42, 0.45, -0.04, f2, [-0.38, -0.3, -0.12]);
    q.solid(w, 0.9, 0.8); return q;
  };
  const tv = (K, x, z, ry, w, k) => {
    const q = K.at(x, z, ry), m = K.wood('#5b3d28'), dk = K.M('#0e0f12', { roughness: 0.25 }); q.b(w + 0.5, 0.36, 0.4, 0, 0.12, 0, m); for (let i = 0; i < 3; i++) { q.b((w + 0.44) / 3 - 0.02, 0.3, 0.015, (i - 1) * (w + 0.44) / 3, 0.15, 0.205, K.wood('#6d4a31')); q.b(0.1, 0.012, 0.02, (i - 1) * (w + 0.44) / 3, 0.38, 0.218, K.M('#c9b27a', { metalness: 0.8, roughness: 0.3 })); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.b(0.04, 0.12, 0.04, sx * (w / 2 + 0.15), 0, sz * 0.14, m);
    q.b(0.5, 0.02, 0.22, 0, 0.48, 0, dk); q.b(0.06, 0.1, 0.05, 0, 0.5, -0.03, dk); q.b(w, w * 0.57, 0.045, 0, 0.58, 0, dk); const sm = K.M('#000000', { map: T.screen(k), emissive: new THREE.Color('#ffffff'), emissiveMap: T.screen(k), emissiveIntensity: 0.9, roughness: 0.2 }); q.plane(w - 0.04, w * 0.57 - 0.05, 0, 0.58 + w * 0.285, 0.025, sm);
    q.b(w * 0.62, 0.06, 0.08, 0, 0.48, 0.14, dk); q.solid(w + 0.5, 0.42, 0.6);
  };
  const shelf = (K, x, z, ry, w, h, c, rnd) => {
    const q = K.at(x, z, ry), m = K.wood(c); for (const s of [-1, 1]) q.b(0.03, h, 0.3, s * w / 2, 0, 0, m); q.b(w, h, 0.012, 0, 0, -0.145, m); const n = Math.round(h / 0.38);
    for (let i = 0; i <= n; i++) { const y = i * (h - 0.03) / n; q.b(w, 0.025, 0.29, 0, y, 0, m); if (i === n) break; let px = -w / 2 + 0.05; const end = w / 2 - 0.05; while (px < end) { if (rnd() < 0.14) { const g = rnd(); if (g < 0.5) q.c(0.05, 0.14, px + 0.09, y + 0.025, 0, K.M(pick(['#d9d2c3', '#5e8fa8', '#c9743a'], rnd), { roughness: 0.4 }), 0.035); else q.ball(0.06, px + 0.09, y + 0.085, 0, K.M(pick(['#c9a24a', '#3f7a5a', '#e8e2d6'], rnd), { roughness: 0.4 })); px += 0.2; continue; } const t = 0.022 + rnd() * 0.026, bh = 0.2 + rnd() * 0.1; if (px + t > end) break; q.b(t, bh, 0.17 + rnd() * 0.04, px + t / 2, y + 0.025, -0.02, K.M(pick(['#8f2f2f', '#2a5d8f', '#e0c068', '#3d4a3c', '#efe9dc', '#6b3f6a', '#c9743a', '#1f2a36'], rnd), { roughness: 0.8 }), rnd() < 0.08 ? [0, 0, -0.12] : null, 0.003); px += t + 0.003; } }
    q.solid(w, 0.32, h);
  };
  const fan = (K, x, z, H) => { const q = K.at(x, z), m = K.wood('#5b3d28'), me = K.M('#b9a070', { metalness: 0.8, roughness: 0.35 }); q.c(0.012, 0.26, 0, H - 0.26, 0, me); q.c(0.1, 0.09, 0, H - 0.34, 0, me, 0.08); q.ball(0.11, 0, H - 0.4, 0, K.glow('#ffe9c4', 1), 1, 0.7, 1); const r = K.at(x, z, 0, H - 0.29); r.g.userData.dyn = true; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; r.b(0.13, 0.012, 0.62, Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45, m, [0.12, a, 0], 0.004); } K.I.spin.push(r.g); };
  const flush = (K, x, z, H) => { const q = K.at(x, z); q.c(0.19, 0.03, 0, H - 0.03, 0, K.M('#d8cfbd', { roughness: 0.4 }), null, 28); q.ball(0.17, 0, H - 0.03, 0, K.glow('#ffedd0', 1.05), 1, 0.42, 1); };
  const pendant = (K, x, z, H, y = 1.75, c = '#23333f') => { const q = K.at(x, z); q.c(0.005, H - y - 0.2, 0, y + 0.2, 0, K.M('#1d1d1f')); q.add(new THREE.CylinderGeometry(0.05, 0.21, 0.2, 24, 1, true), K.M(c, { side: THREE.DoubleSide, roughness: 0.4 }), 0, y + 0.1, 0); q.ball(0.055, 0, y + 0.06, 0, K.glow('#ffe6b8', 1.3)); };
  /* a kitchen along a wall: units run along local x, front +z */
  const kitchen = (K, x, z, ry, plan, H, o) => {
    const q = K.at(x, z, ry), n = plan.length, L = n * 0.62, d = 0.62, door = K.M(o.door, { roughness: 0.45 }), top = K.M(o.top, { roughness: 0.28 }), me = K.M('#c4c9cf', { metalness: 0.75, roughness: 0.28 }), dk = K.M('#15171a', { roughness: 0.2 }), hd = K.M(o.metal || '#c9b27a', { metalness: 0.85, roughness: 0.3 });
    q.plane(L, 0.56, 0, 1.2, -d / 2 + 0.012, K.M('#ffffff', { map: T.tile(o.splash), roughness: 0.25 }));
    plan.forEach((k, i) => {
      const cx = -L / 2 + 0.62 * (i + 0.5);
      if (k === 'fridge') { q.b(0.6, 1.82, 0.62, cx, 0, 0.01, me, null, 0.025); q.b(0.585, 0.012, 0.01, cx, 1.16, 0.322, dk); q.b(0.025, 0.4, 0.035, cx - 0.22, 1.24, 0.34, dk); q.b(0.025, 0.55, 0.035, cx - 0.22, 0.52, 0.34, dk); for (let m = 0; m < 4; m++) q.b(0.05, 0.04, 0.008, cx + 0.06 + (m % 2) * 0.1, 1.42 + (m >> 1) * 0.11, 0.325, K.M(['#d7263d', '#e8b923', '#2f6db5', '#3f7a5a'][m])); q.b(0.13, 0.17, 0.004, cx + 0.1, 0.82, 0.323, K.M('#fbfaf4')); return; }
      q.b(0.62, 0.1, d - 0.08, cx, 0, -0.04, dk); q.b(0.62, 0.76, d - 0.04, cx, 0.1, -0.02, door, null, 0.004);
      if (k === 'stove') { q.b(0.58, 0.6, 0.03, cx, 0.16, d / 2 - 0.02, me); q.b(0.46, 0.34, 0.02, cx, 0.24, d / 2, dk); q.b(0.44, 0.02, 0.035, cx, 0.66, d / 2 + 0.02, me); q.b(0.62, 0.02, d, cx, 0.88, 0, dk); for (const [bx, bz] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) q.c(0.085, 0.008, cx + bx, 0.9, bz, K.M('#2d3036', { roughness: 0.5 }), null, 22); for (let b = 0; b < 4; b++) q.c(0.016, 0.02, cx - 0.21 + b * 0.14, 0.78, d / 2 + 0.01, me, null, 12, [Math.PI / 2]); q.b(0.6, 0.09, 0.42, cx, 1.62, -0.09, me); q.b(0.24, H - 1.71, 0.24, cx, 1.71, -0.17, me); q.c(0.11, 0.11, cx - 0.14, 0.91, 0.13, K.M('#a8322a', { roughness: 0.35 }), null, 22); return; }
      const face = (y, h, w = 0.58, dx = 0) => { q.b(w, h, 0.018, cx + dx, y, d / 2 - 0.032, door, null, 0.006); q.b(0.13, 0.012, 0.024, cx + dx, y + h - 0.05, d / 2 - 0.012, hd); };
      if (k === 'drawers') { face(0.13, 0.27); face(0.42, 0.21); face(0.65, 0.19); } else { face(0.13, 0.71, 0.285, -0.148); face(0.13, 0.71, 0.285, 0.148); }
      q.b(0.62, 0.04, d + 0.03, cx, 0.86, 0.01, top, null, 0.006);
      if (k === 'sink') { q.b(0.46, 0.012, 0.36, cx, 0.896, 0.02, me); q.b(0.4, 0.008, 0.3, cx, 0.905, 0.02, K.M('#4c5157', { metalness: 0.7, roughness: 0.35 })); q.c(0.014, 0.24, cx, 0.9, -0.2, me, null, 10); q.c(0.011, 0.17, cx, 1.05, -0.12, me, null, 10, [Math.PI / 2]); q.c(0.026, 0.16, cx + 0.2, 0.9, -0.2, K.M('#5fbf8a', { roughness: 0.3 }), 0.02); }
      else { if (k === 'cab') { q.b(0.62, 0.72, 0.34, cx, 1.5, -0.14, door, null, 0.004); for (const s of [-1, 1]) { q.b(0.295, 0.68, 0.016, cx + s * 0.15, 1.52, 0.035, door, null, 0.006); q.b(0.012, 0.13, 0.024, cx + s * 0.03, 1.56, 0.05, hd); } }
        if (i % 3 === 0) { q.b(0.24, 0.2, 0.16, cx, 0.9, -0.12, me, null, 0.03); q.b(0.16, 0.012, 0.03, cx, 1.1, -0.12, dk); } else if (i % 3 === 1) { q.b(0.3, 0.02, 0.2, cx, 0.9, 0.02, K.wood('#b98a55')); q.ball(0.045, cx - 0.05, 0.965, 0.02, K.M('#e8a12b', { roughness: 0.4 })); q.ball(0.042, cx + 0.05, 0.96, 0.05, K.M('#e8a12b', { roughness: 0.4 })); } else for (let j = 0; j < 3; j++) q.c(0.045 - j * 0.006, 0.17 - j * 0.03, cx - 0.12 + j * 0.12, 0.9, -0.16, K.M(['#efe6d3', '#d9a45a', '#8fae9b'][j], { roughness: 0.35 })); }
    });
    q.solid(L, d + 0.04, 1); return q;
  };
  const table = (K, x, z, w, d, c) => { const q = K.at(x, z), m = K.wood(c); q.b(w, 0.045, d, 0, 0.71, 0, m, null, 0.014); for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.b(0.055, 0.71, 0.055, sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07), m); q.solid(w, d, 0.76); q.c(0.13, 0.05, 0, 0.755, 0, K.M('#5e8fa8', { roughness: 0.3 }), 0.17, 24); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; q.ball(0.042, Math.cos(a) * 0.07, 0.83, Math.sin(a) * 0.07, K.M(['#e8a12b', '#d7263d', '#6fae4a', '#e8a12b', '#f2d230'][i], { roughness: 0.45 })); } return q; };
  const bed = (K, x, z, ry, w, c, c2) => { const q = K.at(x, z, ry), m = K.wood('#5b3d28'), wh = K.fabric('#fbfaf6'), b = K.fabric(c); q.b(w + 0.1, 0.24, 2.1, 0, 0.1, 0, m); q.b(w + 0.14, 1.0, 0.07, 0, 0, -1.07, m, null, 0.02); for (const sx of [-1, 1]) q.b(0.06, 0.1, 0.06, sx * w / 2, 0, 0.98, m); q.s(w, 0.24, 2.02, 0, 0.3, 0, wh, null, 0.08); q.s(w + 0.09, 0.16, 1.42, 0, 0.42, 0.33, b, null, 0.075); q.s(w + 0.1, 0.075, 0.34, 0, 0.545, -0.28, K.fabric(c2), null, 0.035); for (const s of [-1, 1]) { q.s(w * 0.44, 0.16, 0.42, s * w * 0.24, 0.52, -0.74, wh, [-0.26], 0.075); } q.s(0.4, 0.3, 0.12, 0, 0.56, -0.56, K.fabric(c2), [-0.5], 0.055); q.solid(w + 0.1, 2.15, 0.62); };
  const nightstand = (K, x, z, ry) => { const q = K.at(x, z, ry), m = K.wood('#6d4a31'); q.b(0.46, 0.42, 0.38, 0, 0.1, 0, m); for (const y of [0.14, 0.33]) { q.b(0.4, 0.16, 0.015, 0, y, 0.192, K.wood('#7d583a')); q.b(0.09, 0.012, 0.02, 0, y + 0.075, 0.205, K.M('#c9b27a', { metalness: 0.85, roughness: 0.3 })); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.b(0.035, 0.1, 0.035, sx * 0.19, 0, sz * 0.15, m); K.lamp(q, -0.08, 0.52, -0.02); q.solid(0.46, 0.4, 0.6); };
  const wardrobe = (K, x, z, ry, w, c) => { const q = K.at(x, z, ry), m = K.wood(c), me = K.M('#c9b27a', { metalness: 0.85, roughness: 0.3 }); q.b(w, 2.02, 0.56, 0, 0.04, 0, m, null, 0.008); q.b(w + 0.06, 0.05, 0.62, 0, 2.06, 0.01, m); for (const s of [-1, 1]) { q.b(w / 2 - 0.03, 1.92, 0.018, s * w / 4, 0.09, 0.285, m, null, 0.008); for (const [y, h] of [[0.18, 0.72], [1.02, 0.88]]) q.b(w / 2 - 0.2, h, 0.012, s * w / 4, y, 0.297, m, null, 0.006); q.b(0.014, 0.18, 0.03, s * 0.05, 1.0, 0.31, me); } q.solid(w, 0.6, 2.1); };
  /* what's by the front door */
  const entry = (K, x, z, side, rnd) => { const q = K.at(x, z); q.b(0.9, 0.014, 0.55, 0, 0, 0.45, K.M('#6b5a42', { roughness: 1, map: T.weave(), uv: 3 }), null, 0.005); const s = K.at(x + side * 1.15, z + 0.2), m = K.wood('#7a5638'); s.b(0.8, 0.03, 0.28, 0, 0.32, 0, m); s.b(0.8, 0.03, 0.28, 0, 0.12, 0, m); for (const a of [-1, 1]) s.b(0.03, 0.35, 0.28, a * 0.39, 0, 0, m); for (let i = 0; i < 5; i++) { const c = K.M(pick(['#e8e4da', '#1f2228', '#c0392b', '#2e86de', '#8a6a48'], rnd), { roughness: 0.7 }); for (const a of [-1, 1]) s.s(0.075, 0.07, 0.24, -0.3 + (i % 3) * 0.28 + a * 0.046, i < 3 ? 0.35 : 0.15, 0, c, null, 0.032); } s.solid(0.8, 0.3, 0.4); s.b(0.7, 0.07, 0.02, 0, 1.6, -0.14, m); for (let i = 0; i < 3; i++) { s.b(0.02, 0.02, 0.07, -0.24 + i * 0.24, 1.61, -0.1, K.M('#1d1d1f')); if (i < 2) s.s(0.3, 0.72, 0.1, -0.24 + i * 0.27, 0.9, -0.08, K.fabric(pick(['#3b4a63', '#c9743a', '#3d4a3c', '#e0c068'], rnd)), null, 0.045); } };

  /* ---------- the rooms ---------- */
  function home(door, rnd, apt) {
    const W = apt ? 10.6 : 12, D = apt ? 8 : 9.6, H = apt ? 2.65 : 2.8, floor = pick(['oak', 'koa', 'ash'], rnd), wall = pick(['#efe8da', '#dfe7e4', '#efe0cf', '#e6e2ec', '#e8ead6'], rnd), back = pick(['#5f7f86', '#b9694a', '#6f8464', '#3f5570', '#c99a4e', wall], rnd), sc = pick(['#3b4a63', '#7a3b3b', '#4a5b46', '#8e8a82', '#b98d5a', '#2f6d70'], rnd), sc2 = pick(['#e0a03b', '#d9d2c3', '#c9543a', '#7fb0b5'], rnd);
    const K = kit(W, D, H, { floor: T.planks(floor), fuv: 0.42, frough: 0.42, wall, back, trim: '#f3efe6' }, rnd), { I, at, M } = K, px = apt ? 1.9 : 1.5, wm = K.wallM, cs = M('#f3efe6', { roughness: 0.5 }), L = -W / 2, B = D / 2, F = -D / 2;
    I.private = true; I.lx = (L + px) / 2;
    // living room: TV on the left wall, the sofa looking at it
    const zc = apt ? 0.6 : 0.4; tv(K, L + 0.3, zc, Math.PI / 2, apt ? 1.25 : 1.5, rnd() < 0.5 ? 4 : 5); at(L + 2.15, zc).b(apt ? 2.3 : 2.8, 0.012, 2.3, 0, 0, 0, M('#ffffff', { map: T.rug((rnd() * 3) | 0), roughness: 1, uv: 0.4 }), null, 0.004);
    sofa(K, L + (apt ? 3.35 : 3.7), zc, -Math.PI / 2, apt ? 1.9 : 2.3, sc, sc2);
    { const q = at(L + 2.1, zc), m = K.wood('#6d4a31'); q.b(0.6, 0.035, 1.05, 0, 0.36, 0, m, null, 0.012); q.b(0.52, 0.02, 0.95, 0, 0.14, 0, m); for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.b(0.045, 0.36, 0.045, sx * 0.25, 0, sz * 0.47, m); K.mug(q, 0.12, 0.395, 0.3, '#e8e2d6'); q.b(0.2, 0.012, 0.27, -0.05, 0.395, -0.15, M('#c9543a'), [0, 0.3, 0]); q.b(0.19, 0.01, 0.26, -0.06, 0.408, -0.14, M('#e9e4d8'), [0, 0.1, 0]); q.b(0.045, 0.016, 0.16, 0.18, 0.395, 0.02, M('#17181b'), [0, 0.5, 0]); q.solid(0.6, 1.05, 0.4); }
    if (!apt) { sofa(K, L + 2.1, 2.75, Math.PI, 1.02, sc2, sc); shelf(K, L + 1.4, B - 0.2, Math.PI, 1.5, 2.0, '#6d4a31', rnd); fan(K, L + 2.6, 0.4, H); K.win(-1.1, B, Math.PI, 2.1, 1.3, 0.9, 'curtain', sc2); K.pic(-3.2, B, Math.PI, (rnd() * 5) | 0); K.win(L, -3.3, Math.PI / 2, 1.6, 1.25, 0.95, 'curtain', '#e9dfcb'); K.plant(L + 0.5, 3.9, 1.25); flush(K, -0.4, -3.6, H); }
    else { shelf(K, L + 1.0, B - 0.2, Math.PI, 1.2, 1.7, '#8a6a48', rnd); K.win(-1.9, B, Math.PI, 1.9, 1.25, 0.9, 'curtain', sc2); flush(K, L + 2.4, -1.4, H); flush(K, 0.4, 2.2, H); K.plant(L + 0.42, -2.6, 1.05, '#8fae9b'); }
    { const q = at(L + (apt ? 3.35 : 3.7), zc + (apt ? 1.25 : 1.55)); q.c(0.21, 0.03, 0, 0.5, 0, K.wood('#6d4a31'), null, 24); q.c(0.03, 0.5, 0, 0, 0, K.wood('#6d4a31')); q.c(0.15, 0.02, 0, 0, 0, K.wood('#6d4a31')); K.lamp(q, 0, 0.53, 0, '#5e8fa8'); q.solid(0.36, 0.36, 0.6); }
    K.pic(L, zc + (apt ? 2.2 : 2.6), Math.PI / 2, (rnd() * 5) | 0, 0.7, 0.9); K.pic(px - 0.07, apt ? -3.2 : -4.0, -Math.PI / 2, (rnd() * 5) | 0, 0.6, 0.78); entry(K, 0, F, -1, rnd);
    { const sx = L + (apt ? 1.5 : 2.3), q = at(sx, F + 0.26), m = K.wood('#7a5638'), m2 = K.wood('#8d6844'), me = M('#c9b27a', { metalness: 0.85, roughness: 0.3 }); q.b(1.5, 0.52, 0.4, 0, 0.16, 0, m, null, 0.01); for (let i = 0; i < 3; i++) { q.b(0.46, 0.44, 0.014, -0.49 + i * 0.49, 0.2, 0.205, m2, null, 0.005); q.ball(0.014, -0.32 + i * 0.49, 0.5, 0.22, me); } for (const a of [-1, 1]) for (const b of [-1, 1]) q.c(0.018, 0.16, a * 0.66, 0, b * 0.14, m, 0.024, 10); q.b(0.46, 0.1, 0.34, -0.4, 0.68, 0, M('#2a2019', { roughness: 0.4 })); q.c(0.145, 0.012, -0.44, 0.78, 0, M('#0d0d0f', { roughness: 0.25 }), null, 30); q.c(0.045, 0.014, -0.44, 0.781, 0, M('#d9583b'), null, 20); q.b(0.012, 0.014, 0.2, -0.23, 0.8, 0.0, me, [0, 0.35, 0]); K.lamp(q, 0.42, 0.68, 0, '#b9694a'); for (let i = 0; i < 6; i++) q.b(0.006, 0.31, 0.31, 0.02 + i * 0.012, 0.68, -0.01, M(pick(['#c9543a', '#2a5d8f', '#e0c068', '#1f2a36', '#6fae8a'], rnd)), [0, 0, -0.06], 0.002); q.solid(1.5, 0.42, 0.75); K.pic(sx, F, 0, (rnd() * 5) | 0, 1.0, 0.72, 1.62); }
    if (!apt || rnd() < 0.6) for (let i = 0; i < (apt ? 1 : 2); i++) { const q = at(L + 0.16 + i * 0.03, F + 0.62 + i * 0.62, Math.PI / 2), c = pick([['#f2ead6', '#d9583b'], ['#8fd0c8', '#f4f1e6'], ['#f2c14e', '#2a5d8f'], ['#f4f1e6', '#2f6a4a']], rnd), b = new THREE.SphereGeometry(1, 28, 16); b.scale(0.25, 1.0, 0.03); q.add(b, M(c[0], { roughness: 0.25 }), 0, 1.0, 0.02, [-0.07]); const st = new THREE.SphereGeometry(1, 20, 12); st.scale(0.05, 0.96, 0.031); q.add(st, M(c[1], { roughness: 0.25 }), 0.07, 1.0, 0.0215, [-0.07]); q.solid(0.5, 0.24, 2); }
    // kitchen on the front right
    const zw = apt ? 0.75 : 1.0, kd = pick([['#f1efe9', '#3a3d42', '#e8eceb'], ['#3f5a5e', '#efe9dc', '#f3f0e8'], ['#c8a57a', '#e9e6df', '#dfe8ea'], ['#7b8f7a', '#f0ebdf', '#f3f0e8']], rnd);
    K.doorGap('x', px, F, zw, apt ? -2.6 : -3.1, apt ? -0.7 : -0.9, wm, cs); K.doorGap('x', px, zw, B, apt ? 1.35 : 1.9, apt ? 2.25 : 2.8, wm, cs); K.doorGap('z', zw, px, W / 2, 0, 0, wm);
    at((px + W / 2) / 2 + 0.03, (F + zw) / 2).b(W / 2 - px - 0.06, 0.01, zw - F - 0.08, 0, 0, 0, M('#ffffff', { map: T.tile(pick(['#b9b2a3', '#93a3a1', '#a8957f'], rnd)), uv: 0.8, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 10 }), null, 0.003);
    const run = apt ? ['fridge', 'cab', 'stove', 'cab', 'sink', 'drawers'] : ['fridge', 'cab', 'drawers', 'stove', 'cab', 'sink', 'drawers', 'cab'], kz = F + 0.16 + run.length * 0.31; kitchen(K, W / 2 - 0.33, kz, -Math.PI / 2, run, H, { door: kd[0], top: kd[1], splash: kd[2] }); K.win(W / 2, kz + (apt ? 0.93 : 0.93), -Math.PI / 2, 0.95, 0.9, 1.2, 'none');
    const tx = px + (apt ? 1.35 : 1.75), tz = apt ? -3.35 : -4.1; table(K, tx, tz, apt ? 0.85 : 1.15, 0.8, '#8a6040'); K.chair(tx - (apt ? 0.62 : 0.8), tz, Math.PI / 2, '#6d4a31', sc2); K.chair(tx + (apt ? 0.62 : 0.8), tz, -Math.PI / 2, '#6d4a31', sc2); if (!apt) K.chair(tx, tz + 0.62, Math.PI, '#6d4a31', sc2); pendant(K, tx, tz, H); flush(K, (px + W / 2) / 2, zw - 1.3, H);
    // bedroom on the back right
    const bz = (zw + B) / 2 + (apt ? 0.05 : 0.15), bw = apt ? 1.35 : 1.6; bed(K, W / 2 - 1.12, bz, -Math.PI / 2, bw, pick(['#5f7f94', '#a8584a', '#7d8f6a', '#d9b36a', '#8a7f9a'], rnd), pick(['#efe6d3', '#d9a24a', '#3b4a63'], rnd)); nightstand(K, W / 2 - 0.28, bz - bw / 2 - 0.36, -Math.PI / 2); if (!apt) nightstand(K, W / 2 - 0.28, bz + bw / 2 + 0.36, -Math.PI / 2);
    const wx = px + (apt ? 1.75 : 2.5); wardrobe(K, wx, zw + 0.38, 0, apt ? 1.1 : 1.4, pick(['#8a6040', '#e9e2d4', '#4a3527'], rnd)); K.pic(W / 2, bz, -Math.PI / 2, (rnd() * 5) | 0, 1.1, 0.72, 1.62); flush(K, (px + W / 2) / 2, (zw + B) / 2, H);
    { const q = at(px + (apt ? 0.75 : 1.15), B - 0.32, Math.PI), m = K.wood('#8a6040'); q.b(1.1, 0.035, 0.5, 0, 0.7, 0, m, null, 0.01); for (const s of [-1, 1]) q.b(0.035, 0.7, 0.46, s * 0.52, 0, 0, m); q.b(0.32, 0.014, 0.22, -0.05, 0.735, 0.04, M('#b9bec5', { metalness: 0.7, roughness: 0.3 })); q.b(0.32, 0.21, 0.01, -0.05, 0.745, -0.09, M('#1d1f23'), [-0.25]); q.plane(0.3, 0.19, -0.05, 0.85, -0.082, M('#000000', { map: T.screen(3), emissive: new THREE.Color('#ffffff'), emissiveMap: T.screen(3), emissiveIntensity: 0.75 }), [-0.25]); K.mug(q, 0.3, 0.735, 0, '#c9543a'); q.solid(1.1, 0.5, 0.75); const [cx, cz] = q.world(-0.05, 0.62); K.deskChair(cx, cz, 0, '#5b6068'); const [tx2, tz2] = q.world(-0.05, 0.4); I.terms.push({ x: tx2, z: tz2 }); }
    if (!apt) K.win(px + 3.2, B, Math.PI, 1.5, 1.2, 0.95, 'curtain', '#dfe6e8');
    // worth taking
    K.loot(W / 2 - 0.3, bz - bw / 2 - 0.36, 0.72, 'Search the nightstand', 40 + rnd() * 160); K.loot(wx, zw + 0.72, 1.1, 'Search the wardrobe', 90 + rnd() * 300, 2); if (rnd() < 0.75) K.loot(W / 2 - 0.68, kz - 0.3, 0.8, 'Check the kitchen drawer', 15 + rnd() * 60); if (rnd() < 0.5) K.loot(L + 0.52, zc + 0.7, 0.55, 'Look behind the TV', 30 + rnd() * 120);
    // who's home
    if (rnd() > (I.night ? 0.2 : 0.3)) { if (rnd() < 0.6) K.person(L + (apt ? 3.28 : 3.62), zc + (rnd() < 0.5 ? -0.42 : 0.42), -Math.PI / 2, 'sit', 0.44); else K.person(W / 2 - 0.98, kz - 0.2, Math.PI / 2, 'cook'); if (!apt && rnd() < 0.6) K.person(px + 1.6, zw + 2.1, rnd() * 6, 'phone'); }
    I.hint = I.people.length ? '' : "Nobody's home. Take your time"; K.bake(); return I;
  }
  function office(door, rnd) {
    const W = 20, D = 15, H = 3.1, acc = pick(['#2f6db5', '#2f7d6d', '#b5532f', '#5b4a8a'], rnd), K = kit(W, D, H, { floor: T.carpet(pick(['#4a4f58', '#55524c', '#3e4a5a'], rnd)), fuv: 1, frough: 0.98, wall: '#e9ebec', back: acc, trim: '#33373c', ceil: '#f4f5f3', ceilGlow: 0.42, exitSign: true, steelDoor: true }, rnd), { I, at, M } = K, B = D / 2, F = -D / 2, L = -W / 2, me = M('#b9bec5', { metalness: 0.75, roughness: 0.3 }), wh = M('#f1f0ec', { roughness: 0.4 }), dk = M('#1b1d21', { roughness: 0.45 });
    // the ceiling: a tile grid with light panels
    { const q = at(), g = M('#cfd2d3', { roughness: 0.9 }); for (let x = L + 1.25; x < W / 2; x += 1.25) q.b(0.03, 0.012, D, x, H - 0.012, 0, g, null, 0.002); for (let z = F + 1.25; z < B; z += 1.25) q.b(W, 0.012, 0.03, 0, H - 0.012, z, g, null, 0.002); const lp = K.glow('#f3f8ff', 1.05); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) q.b(1.18, 0.014, 0.56, L + 1.9 + i * 3.26, H - 0.02, F + 1.9 + j * 3.75, lp, null, 0.004); }
    // reception
    { const q = at(0, F + 3.1); q.b(3.4, 1.02, 0.62, 0, 0, 0, dk); const w = K.wood('#a97c50'); for (let i = 0; i < 22; i++) q.b(0.1, 0.92, 0.03, -1.58 + i * 0.15, 0.05, -0.32, w, null, 0.006); q.b(3.56, 0.045, 0.78, 0, 1.02, 0, wh, null, 0.012); q.b(3.4, 0.03, 0.02, 0, 0.06, -0.345, K.glow(acc, 1.4)); q.b(0.5, 0.31, 0.03, -0.7, 1.12, 0.12, dk); q.b(0.05, 0.08, 0.05, -0.7, 1.06, 0.12, dk); q.c(0.06, 0.05, 0.9, 1.065, -0.12, me, 0.045); K.mug(q, 0.35, 1.065, 0.1, '#e8e2d6'); for (let i = 0; i < 3; i++) q.b(0.21, 0.014, 0.29, 1.3, 1.065 + i * 0.014, 0.05, wh, [0, i * 0.12, 0]); q.solid(3.5, 0.72, 1.1); }
    { const lt = Tex.label(door.label.toUpperCase(), { size: 64, color: '#ffffff', pad: 10 }), m = M('#ffffff', { map: lt, transparent: true, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 }); m.emissiveMap = lt; at(0, B, Math.PI).plane(Math.min(6, 0.62 * lt.aspect), Math.min(6, 0.62 * lt.aspect) / lt.aspect, 2.6, 2.25, 0.03, m); }
    // desks, back to back in four pods
    const part = K.fabric(pick(['#7d8894', '#8b949c', '#6f8a86'], rnd)), dw = K.wood('#d9c3a0');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = -7.4 + i * 3.35, z = -0.7 + j * 3.5;
      for (const s of [-1, 1]) {
        const q = at(x, z + s * 0.42, s > 0 ? 0 : Math.PI), sid = (rnd() * 4) | 0, who = rnd() < 0.62;
        q.b(1.62, 0.035, 0.78, 0, 0.71, 0, dw, null, 0.01); for (const a of [-1, 1]) q.b(0.04, 0.71, 0.7, a * 0.78, 0, 0, wh); q.b(0.4, 0.55, 0.5, 0.54, 0.08, 0.02, wh); for (let k = 0; k < 3; k++) { q.b(0.36, 0.16, 0.012, 0.54, 0.1 + k * 0.175, 0.275, wh, null, 0.004); q.b(0.1, 0.01, 0.016, 0.54, 0.22 + k * 0.175, 0.285, dk); }
        q.b(0.22, 0.012, 0.16, -0.1, 0.745, -0.16, dk); q.b(0.035, 0.14, 0.03, -0.1, 0.75, -0.18, dk); q.b(0.56, 0.34, 0.025, -0.1, 0.86, -0.16, dk, null, 0.006); q.plane(0.535, 0.315, -0.1, 1.03, -0.146, M('#000000', { map: T.screen(sid), emissive: new THREE.Color('#ffffff'), emissiveMap: T.screen(sid), emissiveIntensity: 0.8 })); q.b(0.4, 0.016, 0.13, -0.1, 0.745, 0.12, M('#2a2d32')); q.s(0.055, 0.028, 0.1, 0.18, 0.745, 0.13, M('#2a2d32'), null, 0.013); if (rnd() < 0.7) K.mug(q, 0.42, 0.745, 0, pick(['#c9543a', '#e8e2d6', '#3b4a63', '#6fae8a'], rnd)); if (rnd() < 0.7) { q.b(0.21, 0.008, 0.29, -0.55, 0.745, 0.06, wh, [0, 0.2, 0]); q.b(0.21, 0.008, 0.29, -0.53, 0.753, 0.05, M('#f7f1d8'), [0, -0.1, 0]); } if (rnd() < 0.35) q.b(0.14, 0.17, 0.012, 0.6, 0.745, -0.2, K.wood('#5b3d28'), [-0.2]);
        const [cx, cz] = q.world(-0.08, 0.72); K.deskChair(cx, cz, s > 0 ? Math.PI : 0, pick(['#25282d', '#3b4a63'], rnd)); I.terms.push({ x: cx, z: cz, busy: who }); if (who && !I.night) K.person(...q.world(-0.08, 0.66), s > 0 ? Math.PI : 0, 'type', 0.5, pick(['guest', 'party', 'staff', 'guest'], rnd));
      }
      const q = at(x, z); q.b(1.66, 0.5, 0.035, 0, 0.74, 0, part, null, 0.01); q.b(1.68, 0.02, 0.045, 0, 1.24, 0, me); q.solid(1.66, 1.62, 1.1);
    }
    // the boss's glass office
    { const gl = M('#cfe2ea', { transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, depthWrite: false }), x0 = W / 2 - 4.6, z0 = B - 4.4; I.glass = gl; for (const [a, b] of [[z0, z0 + 1.1], [z0 + 2.15, B]]) { K.R0.b(0.05, H - 0.1, b - a, x0, 0.05, (a + b) / 2, gl, null, 0.002); K.solid(x0 - 0.05, a, x0 + 0.05, b, H); } K.R0.b(4.6, H - 0.1, 0.05, W / 2 - 2.3, 0.05, z0, gl, null, 0.002); K.solid(x0, z0 - 0.05, W / 2, z0 + 0.05, H); for (const [w, h, d, x, y, z] of [[0.08, 0.06, 4.4, x0, 0, z0 + 2.2], [0.08, 0.06, 4.4, x0, H - 0.08, z0 + 2.2], [4.6, 0.06, 0.08, W / 2 - 2.3, 0, z0], [4.6, 0.06, 0.08, W / 2 - 2.3, H - 0.08, z0], [0.07, H, 0.07, x0, 0, z0], [0.06, H, 0.06, x0, 0, z0 + 1.1], [0.06, H, 0.06, x0, 0, z0 + 2.15], [0.05, H, 0.05, W / 2 - 2.3, 0, z0]]) K.R0.b(w, h, d, x, y, z, dk);
      at(W / 2 - 2.2, B - 1.9).b(3.2, 0.012, 2.4, 0, 0, 0, M('#ffffff', { map: T.rug(1), roughness: 1, uv: 0.4 }), null, 0.004); const q = at(W / 2 - 2.0, B - 1.75, Math.PI), w = K.wood('#5b3323'); q.b(1.9, 0.05, 0.9, 0, 0.72, 0, w, null, 0.014); q.b(1.7, 0.6, 0.04, 0, 0.12, 0.34, w); for (const s of [-1, 1]) q.b(0.45, 0.7, 0.78, s * 0.68, 0.02, 0, w); K.lamp(q, -0.72, 0.77, -0.1, '#2f5a4a'); q.b(0.62, 0.37, 0.025, 0.1, 0.9, 0.12, dk); q.b(0.2, 0.012, 0.16, 0.1, 0.77, 0.12, dk); q.b(0.035, 0.14, 0.03, 0.1, 0.78, 0.12, dk); q.solid(1.9, 0.9, 0.8); { const [cx, cz] = q.world(0, -0.75); K.deskChair(cx, cz, Math.PI, '#4a2f22'); if (!I.night && rnd() < 0.6) K.person(cx, cz - 0.02, Math.PI, 'type', 0.5, 'party'); }
      const sf = at(W / 2 - 0.5, B - 4.0 + 0.1, -Math.PI / 2); sf.b(0.62, 0.82, 0.56, 0, 0, 0, M('#3d4248', { metalness: 0.7, roughness: 0.4 }), null, 0.02); sf.b(0.52, 0.72, 0.03, 0, 0.05, 0.28, M('#4c5259', { metalness: 0.7, roughness: 0.35 }), null, 0.01); sf.c(0.075, 0.03, -0.06, 0.46, 0.3, me, null, 26, [Math.PI / 2]); for (let i = 0; i < 3; i++) sf.b(0.2, 0.018, 0.018, 0.14, 0.41, 0.33, me, [0, 0, i * TAU / 6]); sf.solid(0.64, 0.58, 0.85); const [lx, lz] = sf.world(0, 0.42); K.loot(lx, lz, 0.5, 'Crack the safe', 350 + rnd() * 900, 4.5); K.pic(W / 2, B - 1.9, -Math.PI / 2, 3, 1.3, 0.9, 1.65); K.plant(W / 2 - 4.1, B - 0.5, 1.2); }
    // a corner to wait in, the water cooler, the copier, the coffee, the whiteboard
    sofa(K, L + 0.62, F + 2.9, Math.PI / 2, 2.0, acc, '#d9d2c3'); { const q = at(L + 1.75, F + 2.9); q.c(0.34, 0.03, 0, 0.38, 0, wh, null, 28); q.c(0.03, 0.38, 0, 0, 0, me); q.c(0.2, 0.02, 0, 0, 0, me); q.b(0.2, 0.012, 0.27, 0.05, 0.41, 0.03, M('#c9543a'), [0, 0.5, 0]); q.solid(0.6, 0.6, 0.42); } K.plant(L + 0.55, F + 0.6, 1.3); K.plant(W / 2 - 0.6, F + 0.6, 1.3, '#33373c'); K.plant(L + 0.55, B - 0.6, 1.2, '#33373c');
    { const q = at(L + 0.3, 1.2, Math.PI / 2); q.b(0.34, 0.95, 0.34, 0, 0, 0, wh); q.c(0.135, 0.38, 0, 0.98, 0, M('#7fc4e8', { transparent: true, opacity: 0.6, roughness: 0.05 }), null, 22); q.b(0.2, 0.05, 0.05, 0, 0.72, 0.18, dk); q.b(0.03, 0.05, 0.04, -0.05, 0.78, 0.19, M('#c3272b')); q.b(0.03, 0.05, 0.04, 0.05, 0.78, 0.19, M('#2f6db5')); q.solid(0.36, 0.36, 1.3); }
    { const q = at(L + 0.45, 3.1, Math.PI / 2); q.b(0.72, 0.62, 0.6, 0, 0, 0, M('#d3d6d8', { roughness: 0.5 })); q.b(0.72, 0.28, 0.6, 0, 0.66, 0, M('#e9ebec', { roughness: 0.5 }), null, 0.03); q.b(0.2, 0.012, 0.12, 0.22, 0.95, 0.2, M('#1f6fd1', { emissive: new THREE.Color('#1f6fd1'), emissiveIntensity: 0.5 }), [0.4]); q.b(0.5, 0.02, 0.3, 0, 0.6, 0.36, wh); q.solid(0.74, 0.66, 1); }
    { const q = at(L + 3.2, B, Math.PI); q.b(2.5, 1.3, 0.03, 0, 0.85, 0.02, me); q.plane(2.42, 1.22, 0, 1.5, 0.04, M('#ffffff', { map: T.board(), roughness: 0.25 })); q.b(1.6, 0.03, 0.07, 0, 0.83, 0.06, me); for (let i = 0; i < 3; i++) q.b(0.1, 0.018, 0.018, -0.3 + i * 0.16, 0.86, 0.07, M(['#c3272b', '#2f6db5', '#1b1d21'][i])); }
    { const q = at(1.2, B - 0.34, Math.PI); q.b(2.3, 0.88, 0.58, 0, 0, 0, wh); q.b(2.36, 0.04, 0.62, 0, 0.88, 0, dk); for (let i = 0; i < 4; i++) { q.b(0.55, 0.76, 0.014, -0.86 + i * 0.573, 0.08, 0.292, wh, null, 0.005); q.b(0.12, 0.012, 0.02, -0.86 + i * 0.573, 0.76, 0.306, me); } q.b(0.26, 0.36, 0.3, -0.7, 0.92, -0.04, dk, null, 0.02); q.c(0.06, 0.14, -0.7, 0.94, 0.14, M('#4a2b18', { roughness: 0.1 }), 0.05); q.b(0.46, 0.27, 0.32, 0.1, 0.92, -0.04, me, null, 0.02); for (let i = 0; i < 4; i++) K.mug(q, 0.62 + i * 0.12, 0.92, 0.06, ['#e8e2d6', '#c9543a', '#3b4a63', '#6fae8a'][i]); q.solid(2.36, 0.62, 0.95); }
    K.win(L, -2.4, Math.PI / 2, 2.6, 1.6, 0.9, 'blind'); K.win(L, 5.4, Math.PI / 2, 2.6, 1.6, 0.9, 'blind'); K.win(W / 2, -2.6, -Math.PI / 2, 3.2, 1.6, 0.9, 'blind'); K.win(W / 2, 1.2, -Math.PI / 2, 2.6, 1.6, 0.9, 'blind'); K.pic(-6, F, 0, 1, 1.2, 0.85, 1.6); K.pic(5.5, F, 0, 3, 1.2, 0.85, 1.6);
    if (!I.night) K.person(0, F + 3.95, Math.PI, 'stand', 0, 'party');
    I.hint = I.night ? 'Everyone went home. The safe is in the glass office' : 'Use a computer to snoop around'; K.bake(); if (I.glass) I.glass.userData.keep = true; return I;
  }
  function warehouse(door, rnd) {
    const W = 26, D = 20, H = 7, K = kit(W, D, H, { floor: T.conc(), fuv: 0.25, frough: 0.6, wall: '#b9bcbe', block: true, ceil: '#7c8186', ceilGlow: 0.12, exitSign: true, steelDoor: true }, rnd), { I, at, M } = K, L = -W / 2, B = D / 2, F = -D / 2, blue = M('#2b62a3', { metalness: 0.5, roughness: 0.42 }), or = M('#dd6a1c', { metalness: 0.45, roughness: 0.45 }), cr = M('#ffffff', { map: T.crate(), roughness: 0.9 }), pl = K.wood('#b58a58'), dk = M('#1b1d21', { roughness: 0.6 }), me = M('#9aa0a6', { metalness: 0.7, roughness: 0.4 });
    // roof trusses, ribs and hanging lamps
    { const q = at(), t = M('#5a6067', { metalness: 0.5, roughness: 0.5 }); for (let i = 0; i < 5; i++) { const x = L + 2.6 + i * 5.2; q.b(0.16, 0.12, D, x, H - 0.3, 0, t); q.b(0.12, 0.1, D, x, H - 1.0, 0, t); for (let k = 0; k < 12; k++) q.b(0.07, 0.95, 0.07, x, H - 1.02, F + 0.85 + k * 1.66, t, [(k % 2 ? 1 : -1) * 0.85]); } for (let k = 0; k < 9; k++) q.b(W, 0.08, 0.1, 0, H - 0.1, F + 1.2 + k * 2.2, t); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const x = L + 3.6 + i * 6.2, z = F + 3.6 + k * 6.4; q.c(0.008, 1.2, x, H - 1.2, z, dk); q.add(new THREE.CylinderGeometry(0.09, 0.32, 0.26, 24, 1, true), M('#2a2d31', { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 }), x, H - 1.32, z); q.c(0.27, 0.02, x, H - 1.44, z, K.glow('#fff4dc', 1.7), null, 24); } }
    // painted walkway
    { const q = at(), y = M('#e8bd1e', { roughness: 0.8 }); q.b(0.1, 0.006, D - 1, -1.3, 0, 0.2, y, null, 0.001); q.b(0.1, 0.006, D - 1, 1.3, 0, 0.2, y, null, 0.001); for (const s of [-1, 1]) q.b(W / 2 - 1.4, 0.006, 0.1, s * (W / 4 + 0.6), 0, -5.2, y, null, 0.001); }
    // pallet racks, three levels, loaded
    const box = (q, x, y, z, w, h, d) => { const r = rnd(); if (r < 0.5) q.b(w, h, d, x, y, z, cr, null, 0.01); else { const c = M(pick(['#b48a5a', '#a97f50', '#c09a6a'], rnd), { roughness: 0.9 }); q.b(w, h, d, x, y, z, c, null, 0.012); q.b(w + 0.004, h * 0.98, 0.07, x, y + 0.006, z, M('#d9c08a', { roughness: 0.4 })); } };
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let b = 0; b < 3; b++) {
      const x = s * (3.4 + b * 3.1), z = -2.9 + r * 4.6, q = at(x, z); if (s > 0 && r === 2 && b === 2) continue;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { q.b(0.09, 4.9, 0.09, sx * 1.5, 0, sz * 0.5, blue, null, 0.006); q.b(0.18, 0.02, 0.18, sx * 1.5, 0, sz * 0.5, blue); } for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) q.b(0.04, 1.45, 0.04, sx * 1.5, 0.15 + k * 1.15, 0, blue, [(k % 2 ? 1 : -1) * 0.75]);
      for (let l = 0; l < 3; l++) { const y = l * 1.7; if (l) { for (const sz of [-1, 1]) q.b(2.96, 0.12, 0.05, 0, y, sz * 0.5, or, null, 0.006); q.b(2.92, 0.02, 0.98, 0, y + 0.1, 0, me); } for (let c = 0; c < 2; c++) { if (rnd() < 0.14) continue; const px = -0.73 + c * 1.46, py = l ? y + 0.12 : 0; for (let k = 0; k < 3; k++) q.b(1.12, 0.02, 0.24, px, py + 0.1, -0.36 + k * 0.36, pl); for (let k = -1; k <= 1; k++) q.b(0.08, 0.1, 0.96, px + k * 0.5, py, 0, pl); if (rnd() < 0.45) box(q, px, py + 0.12, 0, 1.08, 0.85 + rnd() * 0.25, 0.92); else for (let k = 0; k < 4; k++) if (rnd() < 0.9) box(q, px + (k % 2 ? 0.27 : -0.27), py + 0.12 + (k > 1 ? 0.5 : 0), (rnd() - 0.5) * 0.14, 0.51, 0.48, 0.78); } } q.solid(3.1, 1.1, 5);
    }
    // crates and drums on the floor
    for (const [x, z, n] of [[-10.6, -7.6, 2], [-8.8, -8.2, 1], [10.4, 6.9, 3], [9.0, 8.0, 1]]) for (let k = 0; k < n; k++) { const q = at(x + (k % 2) * 0.1, z, rnd() * 0.24 - 0.12, k * 1.0); q.b(1.1, 1.0, 1.1, 0, 0, 0, cr, null, 0.012); if (!k) q.solid(1.15, 1.15, n); }
    for (let i = 0; i < 6; i++) { const q = at(-11.6 + (i % 3) * 0.68, 8.4 + (i > 2 ? 0.66 : 0)), c = M(i % 3 === 1 ? '#c3272b' : '#2b5fa0', { metalness: 0.4, roughness: 0.4 }); q.c(0.29, 0.86, 0, 0, 0, c, null, 24); for (const y of [0.28, 0.57]) q.c(0.3, 0.025, 0, y, 0, c, null, 24); q.c(0.27, 0.012, 0, 0.86, 0, me, null, 24); q.solid(0.58, 0.58, 0.9); }
    // forklift
    { const q = at(5.6, -7.2, 0.5), y = M('#f0b21a', { roughness: 0.4, metalness: 0.2 }); q.b(1.15, 0.62, 1.7, 0, 0.3, -0.1, y, null, 0.05); q.b(1.12, 0.52, 0.55, 0, 0.72, -0.78, y, null, 0.06); q.s(0.52, 0.12, 0.5, 0, 0.92, -0.25, dk); q.s(0.5, 0.5, 0.1, 0, 1.0, -0.5, dk, [-0.12]); for (const sx of [-1, 1]) { for (const [z, h] of [[-0.82, 1.35], [0.5, 1.55]]) q.b(0.06, h, 0.06, sx * 0.5, 0.85, z, dk); q.b(0.09, 2.3, 0.1, sx * 0.3, 0.12, 0.92, dk); q.b(0.13, 0.05, 1.05, sx * 0.24, 0.1, 1.5, me); for (const [z, r] of [[0.55, 0.3], [-0.72, 0.25]]) q.c(r, 0.22, sx * 0.52, r - 0.11, z, dk, null, 22, [0, 0, Math.PI / 2]); } q.b(1.1, 0.05, 1.5, 0, 2.2, -0.15, dk); q.b(0.86, 0.5, 0.05, 0, 0.32, 0.99, dk); q.add(new THREE.TorusGeometry(0.15, 0.02, 8, 20), dk, 0, 1.24, 0.24, [-0.9]); q.b(0.03, 0.4, 0.03, 0, 0.9, 0.36, dk, [-0.5]); q.ball(0.06, 0.4, 2.3, -0.7, K.glow('#ffa21a', 1.4)); q.solid(1.6, 2.6, 2.2); }
    // roller door on the back wall, hazard edges, extinguisher, notice
    { const q = at(-6.6, B, Math.PI); q.b(4.6, 4.1, 0.05, 0, 0, 0.03, M('#c9ced2', { map: T.ribs(), uv: 5, metalness: 0.4, roughness: 0.45 }), null, 0.004); for (const s of [-1, 1]) q.b(0.22, 4.2, 0.14, s * 2.4, 0, 0.06, M('#ffffff', { map: T.hazard(), uv: 1.6, roughness: 0.6 })); q.b(5.1, 0.45, 0.4, 0, 4.1, 0.2, me); }
    { const lt = Tex.label('SAFETY FIRST', { size: 64, color: '#ffffff', bg: '#1b7f3a', pad: 22 }); at(6, B, Math.PI).plane(2.6, 2.6 / lt.aspect, 0, 3.4, 0.03, M('#ffffff', { map: lt })); const q = at(1.2, F + 0.12); q.c(0.07, 0.42, 0, 0.9, 0, M('#c3272b', { roughness: 0.3 }), 0.065); q.c(0.03, 0.07, 0, 1.32, 0, dk); }
    // the foreman's desk by the door
    { const q = at(-4.2, F + 1.1), m = M('#6f767d', { metalness: 0.4, roughness: 0.5 }); q.b(1.7, 0.04, 0.8, 0, 0.72, 0, m); for (const s of [-1, 1]) q.b(0.42, 0.72, 0.72, s * 0.6, 0, 0, m); q.b(0.5, 0.31, 0.025, -0.2, 0.86, -0.18, dk); q.b(0.035, 0.12, 0.03, -0.2, 0.76, -0.2, dk); q.plane(0.475, 0.285, -0.2, 1.015, -0.166, M('#000000', { map: T.screen(0), emissive: new THREE.Color('#ffffff'), emissiveMap: T.screen(0), emissiveIntensity: 0.8 })); q.b(0.24, 0.02, 0.33, 0.4, 0.76, 0.05, K.wood('#8a6040'), [0, 0.2, 0]); K.mug(q, 0.7, 0.76, 0.1, '#c9543a'); q.solid(1.7, 0.8, 0.8); const [cx, cz] = q.world(-0.15, 0.75); K.deskChair(cx, cz, Math.PI); I.terms.push({ x: cx, z: cz }); if (!I.night) K.person(-2.3, F + 2.1, 0.4, 'clip', 0, 'staff'); }
    if (!I.night && rnd() < 0.8) K.person(7.2, -5.8, -2.2, 'stand', 0, 'staff');
    K.loot(-10.6, -7.0, 0.9, 'Pry open the crate', 120 + rnd() * 420, 2.6); K.loot(10.4, 6.3, 0.9, 'Pry open the crate', 120 + rnd() * 420, 2.6); K.loot(-4.7, F + 1.55, 0.6, 'Go through the desk', 30 + rnd() * 120);
    I.hint = I.night ? 'Nobody on shift. See what they left' : 'Look around for anything worth taking'; K.bake(); return I;
  }
  function buildRoom(door) { const rnd = mulberry32(door.seed), I = door.kind === 'office' ? office(door, rnd) : door.kind === 'warehouse' ? warehouse(door, rnd) : home(door, rnd, door.kind === 'apartment'); I.type = door.kind; I.door = door; return I; }
  function dispose(I) { I.geos.forEach(g => g.dispose()); I.mats.forEach(m => m.dispose()); I.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); I.root.parent && I.root.parent.remove(I.root); }
  return { buildRoom, dispose, EMAILS, K: { kit, sofa, tv, shelf, fan, flush, pendant, kitchen, table, bed, nightstand, wardrobe, entry, T } };
})();
CRIMES.trespass = { heat: 14, name: 'Break-in', cool: 20 };
CRIMES.burglary = { heat: 14, name: 'Burglary', cool: 5 };

/* =========================================================
   Inside: a front door on every building that didn't have one.
   The rooms sit high above the city and only exist while you're
   in them; the people in them are the same people as outside.
   ========================================================= */
const Inside = {
  Y: 600, doors: [], cur: null, cache: new Map(), mesh: null, busy: false,
  /* one door per building, on the side facing the nearest street */
  plan(W) {
    this.doors = []; const taken = W.doors.map(d => [d.x || 0, d.z || 0]).concat((W.ints || []).map(i => [i.x, i.z])), inner = W.locs.filter(L => L.inside);
    const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
    const toRoad = (x, z) => { let b = 1e9; for (const r of W.map.roads) b = Math.min(b, seg(x, z, r[0], r[1], r[2], r[3])); return b; };
    const street = (x, z) => { let n = 'Kalihi St', b = 1e9; for (const e of W.net.edges) { if (!e.name) continue; const d = seg(x, z, e.a.x, e.a.z, e.b.x, e.b.z); if (d < b) { b = d; n = e.name; } } return n; };
    const blockKind = (x, z) => { for (const b of W.map.blocks) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return b[4]; return ''; };
    W.map.blds.forEach((r, i) => {
      const [x0, z0, x1, z1] = r, w = x1 - x0, d = z1 - z0, area = w * d; if (area < 40 || Math.min(w, d) < 5) return;
      if (inner.some(L => x0 < L.x1 && x1 > L.x0 && z0 < L.z1 && z1 > L.z0)) return;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bk = blockKind(cx, cz); if (/airport|naza/.test(bk) || x1 < -220) return;
      let best = null, bs = 1e9;
      for (const [nx, nz, hx, hz] of [[0, -1, cx, z0], [0, 1, cx, z1], [-1, 0, x0, cz], [1, 0, x1, cz]]) for (const off of [0, 0.28, -0.28]) {
        const px = hx + (nx ? 0 : off * w), pz = hz + (nz ? 0 : off * d), ox = px + nx * 0.9, oz = pz + nz * 0.9;
        if (FlyEnv.solid(ox, 1.2, oz) || FlyEnv.solid(px + nx * 1.7, 1.0, pz + nz * 1.7) || taken.some(([tx, tz]) => Math.hypot(tx - ox, tz - oz) < 2.6)) continue;
        const s = toRoad(ox, oz) + Math.abs(off) * 3; if (s < bs) { bs = s; best = { x: px, z: pz, nx, nz, ox: px + nx * 0.75, oz: pz + nz * 0.75 }; }
      }
      if (!best || bs > 45) return; taken.push([best.ox, best.oz]);
      const kind = bk === 'ind' ? 'warehouse' : bk === 'com' ? (area > 160 ? 'office' : 'apartment') : area > 170 && bk === 'mix' ? 'apartment' : 'house', seed = (Math.round(x0 * 31) ^ Math.round(z0 * 17)) >>> 0, rr = mulberry32(seed), st = street(best.ox, best.oz);
      const label = kind === 'office' ? pick(['Halcyon Tower', 'Pacific Trust', 'Kalihi Works', 'Bluewater Group', 'Lani & Sons', 'Harbor Realty'], rr) : kind === 'warehouse' ? pick(['Unit ', 'Bay ', 'Dock '], rr) + (1 + Math.floor(rr() * 40)) : (kind === 'apartment' ? 'Apt ' + (1 + Math.floor(rr() * 4)) + 'ABCD'[Math.floor(rr() * 4)] + ' · ' : '') + (100 + Math.floor(rr() * 1800)) + ' ' + st;
      this.doors.push(Object.assign(best, { i, kind, seed, label, y: FlyEnv.surf(best.ox, best.oz, 1.2).y }));
    });
    this.paintDoors(W);
  },
  paintDoors(W) {
    const parts = [], cols = ['#7a2f26', '#2f4a5e', '#3f5a44', '#5b3d28', '#1f2a33', '#b9854a'], num = [];
    for (const d of this.doors) {
      const ry = Math.atan2(d.nx, d.nz), B0 = (w, h, dd, lx, ly, lz, c) => parts.push({ geo: new THREE.BoxGeometry(w, h, dd), m: OC.mat([d.x + d.nx * lz + d.nz * lx, d.y + ly + h / 2, d.z + d.nz * lz - d.nx * lx], [0, ry, 0]), c });
      const c = cols[d.seed % cols.length], wh = d.kind === 'warehouse', of = d.kind === 'office', H = wh ? 2.4 : 2.1, w = wh ? 1.3 : of ? 1.5 : 0.98, fr = of || wh ? '#2a2d31' : '#f1ece0';
      B0(0.1, H + 0.1, 0.12, -w / 2 - 0.05, 0, 0.05, fr); B0(0.1, H + 0.1, 0.12, w / 2 + 0.05, 0, 0.05, fr); B0(w + 0.3, 0.12, 0.14, 0, H, 0.06, fr); B0(w, H, 0.07, 0, 0, 0.03, wh ? '#7b8088' : of ? '#1c2a33' : c);
      if (of) { for (const s of [-1, 1]) { B0(w / 2 - 0.1, H - 0.35, 0.02, s * w / 4, 0.16, 0.07, '#7fa3b5'); B0(0.03, 0.6, 0.05, s * 0.06, 0.8, 0.1, '#d5d9dc'); } B0(w + 0.9, 0.1, 1.1, 0, H + 0.14, 0.55, '#33383d'); }
      else if (wh) { B0(w - 0.2, 0.05, 0.03, 0, 1.0, 0.08, '#c8ccd2'); B0(w * 0.4, 0.4, 0.02, 0, 1.5, 0.07, '#22262a'); }
      else { for (const s of [-1, 1]) for (const [y, h] of [[0.18, 0.72], [1.08, 0.78]]) B0(0.35, h, 0.025, s * 0.22, y, 0.07, c); B0(0.06, 0.13, 0.03, w / 2 - 0.1, 0.98, 0.08, '#d6b45a'); B0(0.05, 0.05, 0.07, w / 2 - 0.1, 0.96, 0.11, '#d6b45a'); B0(0.9, 0.02, 0.5, 0, 0, 0.42, '#7a6a50'); }
      B0(0.13, 0.2, 0.12, w / 2 + 0.28, 1.75, 0.08, '#22262a'); B0(0.09, 0.13, 0.13, w / 2 + 0.28, 1.78, 0.085, '#ffe6b0');
    }
    if (!parts.length) return;
    this.mesh = new THREE.Mesh(OC.merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); this.mesh.receiveShadow = true; W.scene.add(this.mesh); if (W.sora && typeof SoCells !== 'undefined') SoCells.adopt(this.mesh, 48, SL_TOUCH ? 430 : 700);
  },
  nearDoor(p) { if (this.cur) return null; let best = null, bd = 1.7; for (const d of this.doors) { if (d.ox - p.x > 1.7 || p.x - d.ox > 1.7) continue; const k = Math.hypot(d.ox - p.x, d.oz - p.z); if (k < bd && Math.abs(p.y - d.y) < 1.2) { bd = k; best = d; } } return best; },
  hour() { return typeof Realism !== 'undefined' && Realism.s && Realism.s.dayNight ? Realism.hour : 13; },
  shut(d) { const h = this.hour(); return d.kind === 'house' || d.kind === 'apartment' || h < 7 || h >= 20; },
  room(d) {
    let I = this.cache.get(d.i); if (I) return I;
    I = OCRooms.buildRoom(d); I.root.position.set(d.ox, this.Y, d.oz);
    I.boxes = I.obst.map(([x0, z0, x1, z1, h]) => new THREE.Box3(V3(d.ox + x0, this.Y - 0.5, d.oz + z0), V3(d.ox + x1, this.Y + h, d.oz + z1)));
    I.boxes.push(new THREE.Box3(V3(d.ox - I.W / 2 - 1, this.Y - 1, d.oz - I.D / 2 - 1), V3(d.ox + I.W / 2 + 1, this.Y, d.oz + I.D / 2 + 1)), new THREE.Box3(V3(d.ox - I.W / 2 - 1, this.Y + I.H, d.oz - I.D / 2 - 1), V3(d.ox + I.W / 2 + 1, this.Y + I.H + 0.5, d.oz + I.D / 2 + 1)));
    this.cache.set(d.i, I);
    if (this.cache.size > 4) { const k = this.cache.keys().next().value; OCRooms.dispose(this.cache.get(k)); this.cache.delete(k); }
    return I;
  },
  async enter(d) {
    if (this.busy || this.cur) return; this.busy = true; const locked = this.shut(d), W = World.cur; Player.enabled = false; HUD.interact(null); await UI.fade(true, 240);
    let I; try { I = this.room(d); } catch (e) { console.error(e); this.busy = false; Player.enabled = Input.locked; UI.fade(false, 240); return; }
    if (Game.mode !== OpenWorld || World.cur !== W) { this.busy = false; return; }
    this.cur = I; W.scene.add(I.root); for (const b of I.boxes) { W.boxes.push(b); W.grid.add(b); }
    Player.pos.set(d.ox, this.Y + 0.01, d.oz - I.D / 2 + 1.15); Player.vel.set(0, 0, 0); Player.yaw = Math.PI; Player.pitch = -0.04; Player.onGround = true;
    this.loc = { name: d.label.toUpperCase(), sub: { office: 'Office', warehouse: 'Warehouse', house: 'Private home', apartment: 'Private home' }[d.kind], x0: d.ox - I.W / 2, x1: d.ox + I.W / 2, z0: d.oz - I.D / 2, z1: d.oz + I.D / 2, inside: true }; W.locs.unshift(this.loc);
    this._far = R.camera.far; R.camera.far = 70; R.camera.updateProjectionMatrix(); I.inT = 0; I.wantT = 0; I.raidN = 0; I.alarm = locked && !I.private ? 9 : 0; I.called = false; I.known = Wanted.stars > 0 && !Wanted.searching; I.warned = false; this.people(I); this.doorSound();
    await UI.fade(false, 280); Player.enabled = Input.locked; this.busy = false; Input.mouse.dx = Input.mouse.dy = 0;
    if (I.hint) UI.toast(d.label, I.hint, 4000);
  },
  async leave() {
    const I = this.cur; if (!I || this.busy) return; this.busy = true; Player.enabled = false; HUD.interact(null); await UI.fade(true, 240); if (this.cur !== I) { this.busy = false; return; } this.out(); this.doorSound();
    await UI.fade(false, 280); Player.enabled = Input.locked && !OpenWorld.downing; this.busy = false; Input.mouse.dx = Input.mouse.dy = 0;
  },
  doorSound() { Sfx.noise({ type: 'lowpass', freq: 420, gain: 0.25, dur: 0.16 }); Sfx.noise({ type: 'lowpass', freq: 190, gain: 0.35, dur: 0.12, delay: 0.14 }); },
  /* step back out on the pavement; cops who followed you in come out behind you */
  out() { const I = this.cur, d = I.door, n = this.drop(); Player.pos.set(d.ox + d.nx * 0.5, d.y + 0.05, d.oz + d.nz * 0.5); Player.vel.set(0, 0, 0); Player.yaw = Math.atan2(-d.nx, -d.nz); Player.onGround = true; if (n && Wanted.stars) OpenWorld.later(1.6, () => { if (!this.cur && Wanted.stars) for (let i = 0; i < n; i++) Enemies.add(new Cop(Wanted.stars >= 4 ? 'swatp' : 'cop', V3(d.ox + d.nz * (i - 0.5) * 0.9, d.y + 0.02, d.oz - d.nx * (i - 0.5) * 0.9), { yaw: Math.atan2(d.nx, d.nz), lethal: Wanted.stars >= 2, alert: true })); }); },
  /* take the room out of the world (it stays ready in the cache). Returns how many cops were inside */
  drop() {
    const I = this.cur; if (!I) return 0; this.cur = null; const W = World.cur; let n = 0;
    for (const e of Enemies.list.slice()) if (e._in || e._inCop) { if (e._inCop && !e.dead) n++; if (e._in && !e.dead && (e.ps === 'call' || e.pendingCall)) { const c = e.crime || e.pendingCall; if (c) OpenWorld.later(3, () => OpenWorld.callIn(null, c)); } Enemies.remove(e); }
    I.root.parent && I.root.parent.remove(I.root); if (this._far) { R.camera.far = this._far; R.camera.updateProjectionMatrix(); this._far = 0; }
    if (W && W.boxes) { for (const b of I.boxes) { const i = W.boxes.indexOf(b); if (i >= 0) W.boxes.splice(i, 1); W.grid.remove(b); } const i = W.locs.indexOf(this.loc); if (i >= 0) W.locs.splice(i, 1); if (W.shopLight) { W.shopLight.intensity = 0; W.shopLight.distance = 14; W.shopLight.position.set(0, -40, 0); } }
    return Math.min(n, 3);
  },
  /* the people in the room: real ones, so everything you can do to people outside works in here */
  people(I) {
    const d = I.door; I.peds = [];
    for (const p of I.people) {
      if (p.dead) continue; const mk = ETYPES.ped.make; let e; ETYPES.ped.make = s => makeCivilian(s, p.look); try { e = Enemies.add(new Ped(V3(d.ox + p.x, this.Y + 0.01, d.oz + p.z), { yaw: p.h, seed: p.seed })); } finally { ETYPES.ped.make = mk; }
      Object.assign(e, { _in: p, _act: p.act, ps: 'idle', idleFor: 1e9, lookYaw: p.h, homeYaw: p.h, _seenT: 0 }); e._venue = { V: { npcs: [], seats: null }, post: {}, idle: p.act === 'stand' ? pick(['cross', 'back', 'stand']) : 'none' };
      e.calm = function () { this.set('idle'); this.idleFor = 1e9; this.lookYaw = this.yaw; this._act = 'stand'; this._venue.idle = 'cross'; };
      const up = e.update; e.update = function (dt, t) { if ((this._act === 'sit' || this._act === 'type') && this.ps === 'idle' && !this.dead && !(this.stun > 0) && !this.kd) { owCommon(this, dt); this.stateT += dt; this.vel.set(0, 0, 0); this.anim(dt, 0); this.place(); return; } if (this._act !== 'stand' && this.ps !== 'idle') this._act = 'stand'; return up.call(this, dt, t); };
      const an = e.anim; e.anim = function (dt, sp) { an.call(this, dt, sp); if (this.ps === 'idle' && sp < 0.3 && !this.dead && !this.kd && this.state !== 4) Inside.pose(this); };
      I.peds.push(e);
    }
  },
  pose(e) {
    const hm = e.hum, t = OpenWorld.t + e.id * 1.7, a = e._act, look = Math.sin(t * 0.37) * Math.sin(t * 0.23) * 0.4;
    if (a === 'sit') { hm.set(VENUE_SIT); hm.j.hips.position.y = 0.57; hm.j.spine.rotation.x = -0.16; hm.j.shL.rotation.set(-0.35, 0, 0.34); hm.j.elL.rotation.set(-0.7, -0.5, 0); hm.j.shR.rotation.set(-0.62, 0, -0.14); hm.j.elR.rotation.set(-1.0, 0.45, 0); hm.j.head.rotation.set(0.12, look * 0.6, 0); }
    else if (a === 'type') { hm.set(VENUE_SIT); hm.j.hips.position.y = 0.6; hm.j.shL.rotation.set(-0.72, 0, 0.12); hm.j.elL.rotation.set(-0.95, -0.12, 0); hm.j.shR.rotation.set(-0.72, 0, -0.12); hm.j.elR.rotation.set(-0.95, 0.12, 0); hm.j.handL.rotation.x = Math.sin(t * 13) * 0.14 * (Math.sin(t * 0.7) > -0.3); hm.j.handR.rotation.x = Math.sin(t * 11 + 1) * 0.14 * (Math.sin(t * 0.7) > -0.3); hm.j.head.rotation.set(0.14, look, 0); }
    else if (a === 'cook') { hm.j.shR.rotation.set(-0.78, 0, -0.1 + Math.sin(t * 3) * 0.08); hm.j.elR.rotation.set(-0.75 + Math.cos(t * 3) * 0.1, 0, 0); hm.j.shL.rotation.set(-0.45, 0, 0.16); hm.j.elL.rotation.set(-1.05, 0, 0); hm.j.head.rotation.set(0.42, look * 0.4, 0); }
    else if (a === 'phone') { if (hm.phone) hm.phone.visible = true; hm.j.shR.rotation.set(-0.62, 0, -0.1); hm.j.elR.rotation.set(-1.7, 0, 0); hm.j.shL.rotation.set(0.1, 0, 0.12); hm.j.head.rotation.set(0.42, look * 0.3, 0); }
    else if (a === 'clip') { hm.j.shL.rotation.set(-0.5, 0, 0.14); hm.j.elL.rotation.set(-1.5, -0.4, 0); hm.j.shR.rotation.set(-0.62, 0, -0.14); hm.j.elR.rotation.set(-1.4 + Math.sin(t * 5) * 0.05, 0.3, 0); hm.j.head.rotation.set(0.36, look * 0.5, 0); }
  },
  /* what E does in here: leave, search, snoop */
  options() {
    const I = this.cur, d = I.door, P = Player.pos, lx = P.x - d.ox, lz = P.z - d.oz;
    if (Math.hypot(lx - I.exit.x, lz - I.exit.z) < 1.25) return { id: 'ocout', text: 'Go outside', fn: () => this.leave() };
    let best = null, bd = 1.5; for (const L of I.loot) { if (L.done) continue; const k = Math.hypot(L.x - lx, L.z - lz); if (k < bd) { bd = k; best = L; } }
    if (best) return { id: 'ocloot' + best.x + best.z, text: best.label, hold: best.hold, at: V3(d.ox + best.x, this.Y + best.y, d.oz + best.z), fn: () => this.take(best) };
    for (const t of I.terms) if (!t.used && Math.hypot(t.x - lx, t.z - lz) < 0.95) return { id: 'octerm' + t.x + t.z, text: 'Use the computer', fn: () => { t.used = true; Sfx.click(); const cash = Math.random() < 0.35 ? 40 + Math.floor(Math.random() * 160) : 0; if (cash) OpenWorld.pay(cash); UI.toast(I.private ? 'Their inbox is open' : 'Someone left their inbox open', pick(OCRooms.EMAILS) + (cash ? ` There's also a gift card: $${cash}.` : ''), 6000); } };
    return null;
  },
  take(L) { const I = this.cur; L.done = true; L.sp.visible = false; OpenWorld.pay(L.amt); Sfx.cash(); UI.toast(`You found $${L.amt}`, '', 2200); OpenWorld.crime('burglary'); if (L.amt > 350 && !I.private) I.alarm = Math.max(I.alarm, 6); },
  tick(dt) {
    const W = World.cur, I = this.cur; if (!W || !I) return; I.inT += dt; const P = Player.pos, d = I.door, wh = I.type === 'warehouse', of = I.type === 'office';
    // lit from inside: no sun through the ceiling, no rain, one lamp that keeps up with you
    if (W.sun) W.sun.intensity = 0; const nt = I.night && !of ? 0.72 : 1; if (W.hemi) { W.hemi.intensity = (wh ? 0.46 : of ? 0.5 : 0.4) * nt; W.hemi.color.set(of ? '#f3f6ff' : wh ? '#eef2f6' : '#fff1dc'); W.hemi.groundColor.set(of ? '#8f9296' : wh ? '#77736c' : '#b39a7c'); }
    if (W.shopLight) { const L = W.shopLight, x = clamp(P.x - d.ox, -I.W / 2 + 1.6, I.W / 2 - 1.6), z = clamp(P.z - d.oz, -I.D / 2 + 1.6, I.D / 2 - 1.6); L.position.set(d.ox + x, this.Y + (wh ? 5 : I.H - 0.35), d.oz + z); L.intensity = wh ? 0.8 : of ? 0.36 : 0.5; L.distance = wh ? 22 : 13; }
    if (typeof Realism !== 'undefined' && Realism.rain && Realism.rain.m) Realism.rain.m.visible = false;
    for (const g of I.spin) g.rotation.y += dt * 3.4;
    if (P.y < this.Y - 3 || Math.abs(P.x - d.ox) > I.W / 2 + 0.5 || Math.abs(P.z - d.oz) > I.D / 2 + 0.5) { P.set(d.ox, this.Y + 0.05, d.oz - I.D / 2 + 1.15); Player.vel.set(0, 0, 0); }
    // somebody who lives here notices you: they run, then they call it in. Stop them and nobody comes
    const head = OpenWorld.playerHead(), loud = Math.hypot(Player.vel.x, Player.vel.z) > 5;
    for (const e of I.peds) {
      if (e.dead) { e._in.dead = true; continue; } if (!I.private || e._alarmed || e.ps !== 'idle' || e.kd || e.stun > 0) continue; const k = e.pos.distanceTo(P);
      if (k < 9 && (e.sees(head, 9) || (k < 4.5 && loud))) e._seenT += dt; else e._seenT = Math.max(0, e._seenT - dt);
      if (e._seenT > 0.55) { e._alarmed = true; e._act = 'stand'; e.panic(P, { force: true }); if (!I.called) { I.called = true; e.pendingCall = { kind: 'trespass', C: CRIMES.trespass, heat: CRIMES.trespass.heat, pos: P.clone() }; UI.toast('They saw you!', 'Stop them before they get 911 on the phone.', 3600); } }
    }
    if (I.alarm > 0 && (I.alarm -= dt) <= 0) { I.known = true; UI.toast('Silent alarm tripped', 'HPD is on the way.', 3000); Wanted.add(CRIMES.burglary.heat + 6, 'Alarm · ' + d.label, { seen: false, pos: V3(d.ox, d.y, d.oz) }); }
    // stay too long with stars and they come in after you
    if (Wanted.stars && !OpenWorld.downing) { I.wantT += dt; if (I.called && !I.raidN) I.known = true; if (I.known && !I.raidN) Wanted.searchT = Math.min(Wanted.searchT, Math.max(0, Wanted.searchMax - 4)); if (I.known && !I.warned && I.wantT > 9) { I.warned = true; UI.toast('HPD is at the door', 'They are coming in.', 2600); for (let i = 0; i < 3; i++) Sfx.noise({ type: 'lowpass', freq: 240, gain: 0.5, dur: 0.1, delay: i * 0.22 }); } if (I.known && I.wantT > 12 && I.raidN < 2 + Math.min(4, Wanted.stars)) this.raid(I); } else { I.wantT = 0; I.warned = false; if (!Wanted.stars) for (const e of Enemies.list.slice()) if (e._inCop && !e.dead) { Enemies.remove(e); } }
  },
  raid(I) { const S = Wanted.stars, d = I.door, n = S >= 3 ? 3 : 2; I.wantT = 3; I.warned = true; I.raidN += n; this.doorSound(); for (let i = 0; i < n; i++) { const e = Enemies.add(new Cop(S >= 4 ? 'swatp' : S === 3 ? pick(['cop', 'dea']) : 'cop', V3(d.ox + (i - (n - 1) / 2) * 0.7, this.Y + 0.01, d.oz - I.D / 2 + 0.7), { yaw: 0, lethal: S >= 2, alert: true })); e._inCop = true; } },
  clear() { if (this.cur) this.drop(); for (const I of this.cache.values()) OCRooms.dispose(I); this.cache.clear(); if (this.mesh) { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } this.doors = []; this.busy = false; }
};
/* ---------- wire it in ---------- */
{
  const UP = p => p.y > 300;
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () {
    if (Inside.cur) return Inside.busy ? null : Inside.options();
    const o = fo.apply(this, arguments); if (o) return o; const d = !Inside.busy && Inside.nearDoor(Player.pos); if (!d) return null;
    const shut = Inside.shut(d); return { id: 'ocdoor' + d.i, text: (shut ? 'Break in · ' : 'Go inside · ') + d.label, hold: shut ? 1.1 : 0, at: V3(d.x + d.nx * 0.1, d.y + 1.5, d.z + d.nz * 0.1), fn: () => Inside.enter(d) };
  };
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.W) { try { if (Inside.W !== this.W) { Inside.clear(); Inside.W = this.W; Inside.plan(this.W); } Inside.tick(dt); } catch (e) { if (!Inside._w) { Inside._w = true; console.error(e); } } } return r; };
  const xt = OpenWorld.exit; OpenWorld.exit = function () { Inside.clear(); Inside.W = null; return xt.apply(this, arguments); };
  const dn = OpenWorld.down; OpenWorld.down = function (k) { const I = Inside.cur; if (I) { const w = Player.pos.clone(); const r = dn.apply(this, arguments); wait(2600 + 650).then(() => { if (Inside.cur === I) Inside.drop(); }); void w; return r; } return dn.apply(this, arguments); };
  // the street can't see, hit or arrest somebody who is inside, and the other way round
  const lc = losClear; losClear = function (a, b) { return Math.abs(a.y - b.y) > 200 && Inside.cur ? false : lc.apply(this, arguments); };
  for (const C of [Car, Craft]) { const ct = C.prototype.contains; C.prototype.contains = function (p) { return UP(p) && !UP(this.pos) ? false : ct.apply(this, arguments); }; }
  const pt = Enemy.prototype.pickTarget; Enemy.prototype.pickTarget = function (t) { return pt.call(this, Inside.cur ? t.filter(q => UP(q.pos) === UP(this.pos)) : t); };
  const cu = Cop.prototype.update; Cop.prototype.update = function (dt, t) {
    const I = Inside.cur; if (!I || UP(this.pos) || this.dead || this.stun > 0 || this.kd || !Wanted.stars) return cu.call(this, dt, t);
    // hold the front door
    owCommon(this, dt); this.sees = false; const d = I.door, a = (this.id % 5 - 2) * 0.55, gx = d.ox + d.nx * 2.6 + d.nz * a * 2.4, gz = d.oz + d.nz * 2.6 - d.nx * a * 2.4, dx = gx - this.pos.x, dz = gz - this.pos.z, L = Math.hypot(dx, dz) || 1, s = owSteer(this, dx / L, dz / L, L > 1 ? 3.4 : 0, dt, L > 1 ? null : Math.atan2(-d.nx, -d.nz)); this.state = L > 1 ? 1 : 3; this.anim(dt, s); this.place();
  };
  const at = OpenWorld.arrestTick; OpenWorld.arrestTick = function (dt) { return at.call(this, dt); };
  const fu = floorUnder; floorUnder = function (p) { return Inside.cur && p.y > 300 ? Inside.Y + 0.01 : fu(p); };
}
