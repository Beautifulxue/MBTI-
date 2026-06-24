/* ============================================================
   MBTI 小镇前端（地图层 SVG）
   —— 16 个小人、走路动画、头顶气泡由 phaser-town.js（Phaser）渲染
   —— 本文件只画：远景 / 装饰 / 道路 / 地点建筑 / 关系连线 /
                  时间灯光 / 右侧详情面板 / 事件流 / 跟后端拉数据
   ============================================================ */

const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

// ---- 配色：每个 MBTI 一个暖色调（事件流头像 / 关系线用） ----
const MBTI_COLORS = {
  INTJ: "#7a8aa8", INTP: "#5b8aaf", ENTJ: "#8a6aaf", ENTP: "#a06a9f",
  INFJ: "#7a9e5e", INFP: "#6fa590", ENFJ: "#c79236", ENFP: "#d68a3c",
  ISTJ: "#8a7a5a", ISFJ: "#7a96a8", ESTJ: "#b8785a", ESFJ: "#c4788a",
  ISTP: "#6a8e5a", ISFP: "#c2a85a", ESTP: "#c87535", ESFP: "#d76a8a",
};

const MBTI_EMOJI = {
  INTJ: "♟️", INTP: "🔭", ENTJ: "👑", ENTP: "💡",
  INFJ: "🌙", INFP: "🌸", ENFJ: "🤝", ENFP: "🎈",
  ISTJ: "📋", ISFJ: "🧶", ESTJ: "📢", ESFJ: "🍰",
  ISTP: "🔧", ISFP: "🎨", ESTP: "⚡", ESFP: "🎉",
};

const SKIN = "#f5d5b8";
const INK = "#2a1f14";

const LOC_THEME = {
  cafe:    { roof: "#c75a3a", wall: "#e8c98a", door: "#6b3a1f" },
  plaza:   { roof: "#c4a978", wall: "#d4be8e", door: "#8a6a3a" },
  library: { roof: "#5b7a8a", wall: "#a8b8c4", door: "#3a4a5a" },
  park:    { roof: "#6b8e4e", wall: "#9bb87b", door: "#5a3a1f" },
  gym:     { roof: "#d68a3a", wall: "#e8c098", door: "#6b3a1f" },
  home:    { roof: "#8a5a3a", wall: "#d4a878", door: "#5a2a1a" },
};

// 全局状态
let locations = [];
let agents = [];

// ============================================================
//  远山 / 太阳 / 云
// ============================================================
function drawSkyline() {
  const g = $("skyline");
  g.innerHTML = "";
  // 远山 3（最远、最淡）
  const m3 = document.createElementNS(NS, "path");
  m3.setAttribute("class", "skyline-mountains-3");
  m3.setAttribute("d", "M0,250 L100,200 L200,235 L320,180 L420,225 L540,170 L660,215 L780,180 L900,220 L1000,190 L1000,300 Z");
  g.appendChild(m3);
  // 远山 2
  const m2 = document.createElementNS(NS, "path");
  m2.setAttribute("class", "skyline-mountain-2");
  m2.setAttribute("d", "M0,260 L120,180 L220,220 L320,160 L440,210 L560,150 L680,200 L800,170 L900,210 L1000,180 L1000,260 Z");
  g.appendChild(m2);
  // 远山 1
  const m1 = document.createElementNS(NS, "path");
  m1.setAttribute("class", "skyline-mountains");
  m1.setAttribute("d", "M0,300 L80,240 L180,280 L280,220 L400,270 L520,210 L640,260 L760,220 L880,270 L1000,230 L1000,300 Z");
  g.appendChild(m1);
  // 太阳
  const sun = document.createElementNS(NS, "circle");
  sun.setAttribute("cx", "820"); sun.setAttribute("cy", "120"); sun.setAttribute("r", "38");
  sun.setAttribute("class", "skyline-sun");
  g.appendChild(sun);
  // 4 朵云
  const clouds = [
    { x: 150, y: 90,  scale: 1.0, dur: 60 },
    { x: 420, y: 60,  scale: 0.7, dur: 80 },
    { x: 650, y: 110, scale: 1.2, dur: 50 },
    { x: 300, y: 130, scale: 0.6, dur: 70 },
  ];
  for (const c of clouds) {
    const cloud = document.createElementNS(NS, "g");
    cloud.setAttribute("class", "skyline-cloud");
    cloud.setAttribute("transform", `translate(${c.x},${c.y}) scale(${c.scale})`);
    cloud.innerHTML = `
      <ellipse cx="0" cy="0" rx="28" ry="11"/>
      <ellipse cx="-18" cy="2" rx="20" ry="9"/>
      <ellipse cx="20" cy="3" rx="22" ry="10"/>
    `;
    const anim = document.createElementNS(NS, "animateTransform");
    anim.setAttribute("attributeName", "transform");
    anim.setAttribute("type", "translate");
    anim.setAttribute("from", `${c.x} ${c.y}`);
    anim.setAttribute("to", `${c.x + 1200} ${c.y}`);
    anim.setAttribute("dur", `${c.dur}s`);
    anim.setAttribute("repeatCount", "indefinite");
    cloud.appendChild(anim);
    g.appendChild(cloud);
  }
}

// ============================================================
//  角落装饰：灌木、池塘、风车
// ============================================================
function drawDecor() {
  const g = $("decor");
  g.innerHTML = "";
  // 左下灌木丛
  for (const [x, y, r, cls] of [
    [40, 540, 22, "loc-bush"],
    [70, 555, 18, "loc-bush dark"],
    [95, 530, 16, "loc-bush light"],
    [25, 510, 14, "loc-bush"],
  ]) {
    const b = document.createElementNS(NS, "circle");
    b.setAttribute("cx", String(x));
    b.setAttribute("cy", String(y));
    b.setAttribute("r", String(r));
    b.setAttribute("class", cls);
    g.appendChild(b);
  }
  // 右下灌木 + 小花
  for (const [x, y, r, cls] of [
    [920, 530, 20, "loc-bush dark"],
    [950, 555, 16, "loc-bush light"],
    [975, 525, 14, "loc-bush"],
    [900, 555, 12, "loc-bush"],
  ]) {
    const b = document.createElementNS(NS, "circle");
    b.setAttribute("cx", String(x));
    b.setAttribute("cy", String(y));
    b.setAttribute("r", String(r));
    b.setAttribute("class", cls);
    g.appendChild(b);
  }
  for (const [fx, fy] of [[935, 545], [960, 540], [945, 560]]) {
    const stem = document.createElementNS(NS, "line");
    stem.setAttribute("x1", String(fx)); stem.setAttribute("y1", String(fy + 8));
    stem.setAttribute("x2", String(fx)); stem.setAttribute("y2", String(fy));
    stem.setAttribute("class", "loc-flower-stem");
    g.appendChild(stem);
    const f = document.createElementNS(NS, "circle");
    f.setAttribute("cx", String(fx)); f.setAttribute("cy", String(fy));
    f.setAttribute("r", "2.5"); f.setAttribute("fill", "#d77a61");
    f.setAttribute("stroke", INK); f.setAttribute("stroke-width", "0.6");
    g.appendChild(f);
  }
  // 左上池塘
  const water = document.createElementNS(NS, "ellipse");
  water.setAttribute("cx", "60"); water.setAttribute("cy", "380");
  water.setAttribute("rx", "38"); water.setAttribute("ry", "22");
  water.setAttribute("class", "decor-water");
  g.appendChild(water);
  for (const [rx, ry] of [[28, 14], [22, 10]]) {
    const r = document.createElementNS(NS, "ellipse");
    r.setAttribute("cx", "60"); r.setAttribute("cy", "380");
    r.setAttribute("rx", String(rx)); r.setAttribute("ry", String(ry));
    r.setAttribute("class", "decor-ripple");
    g.appendChild(r);
  }
  for (const [sx, sy, sr] of [[32, 372, 3], [40, 395, 2.5], [78, 360, 3], [85, 392, 2.5]]) {
    const s = document.createElementNS(NS, "ellipse");
    s.setAttribute("cx", String(sx)); s.setAttribute("cy", String(sy));
    s.setAttribute("rx", String(sr)); s.setAttribute("ry", String(sr * 0.7));
    s.setAttribute("class", "decor-stone");
    g.appendChild(s);
  }
  // 右上风车
  const tower = document.createElementNS(NS, "path");
  tower.setAttribute("d", "M970,380 L978,320 L990,320 L998,380 Z");
  tower.setAttribute("fill", "#c4a978"); tower.setAttribute("stroke", INK); tower.setAttribute("stroke-width", "1");
  g.appendChild(tower);
  const blades = document.createElementNS(NS, "g");
  blades.setAttribute("transform", "translate(984,318)");
  const anim = document.createElementNS(NS, "animateTransform");
  anim.setAttribute("attributeName", "transform");
  anim.setAttribute("type", "rotate");
  anim.setAttribute("from", "0");
  anim.setAttribute("to", "360");
  anim.setAttribute("dur", "8s");
  anim.setAttribute("repeatCount", "indefinite");
  blades.appendChild(anim);
  for (let i = 0; i < 4; i++) {
    const blade = document.createElementNS(NS, "path");
    blade.setAttribute("d", "M0,0 L0,-20 L3,-2 Z");
    blade.setAttribute("fill", "#fff8e3");
    blade.setAttribute("stroke", INK);
    blade.setAttribute("stroke-width", "0.8");
    blade.setAttribute("transform", `rotate(${i * 90})`);
    blades.appendChild(blade);
  }
  g.appendChild(blades);
  const center = document.createElementNS(NS, "circle");
  center.setAttribute("cx", "984"); center.setAttribute("cy", "318");
  center.setAttribute("r", "2.5"); center.setAttribute("fill", INK);
  g.appendChild(center);
}

// ============================================================
//  道路（广场 → 每个其他地点，6 条主路）
// ============================================================
function drawRoads() {
  const roads = $("roads");
  roads.innerHTML = "";
  const plaza = locations.find((l) => l.id === "plaza");
  if (!plaza) return;
  for (const loc of locations) {
    if (loc.id === "plaza") continue;
    const dx = loc.x - plaza.x, dy = loc.y - plaza.y;
    const midX = (plaza.x + loc.x) / 2;
    const midY = (plaza.y + loc.y) / 2;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len, ny = dx / len;
    const off = 25 * ((loc.id.charCodeAt(0) % 2) ? 1 : -1);
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M${plaza.x},${plaza.y} Q${midX + nx * off},${midY + ny * off} ${loc.x},${loc.y}`);
    path.setAttribute("class", "road road-anim");
    roads.appendChild(path);
  }
}

// ============================================================
//  地点建筑（简化版：复用 buildCharacter 的美术风格不必要，
//  这里只画地点主体 + 名称）
// ============================================================
function buildLocation(loc) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "loc-group");
  g.setAttribute("transform", `translate(${loc.x},${loc.y})`);
  const theme = LOC_THEME[loc.id] || LOC_THEME.plaza;

  if (loc.id === "plaza") {
    const ground = document.createElementNS(NS, "ellipse");
    ground.setAttribute("cx", "0"); ground.setAttribute("cy", "5");
    ground.setAttribute("rx", "55"); ground.setAttribute("ry", "32");
    ground.setAttribute("class", "plaza-ground");
    g.appendChild(ground);
    const fb = document.createElementNS(NS, "ellipse");
    fb.setAttribute("cx", "0"); fb.setAttribute("cy", "5");
    fb.setAttribute("rx", "20"); fb.setAttribute("ry", "11");
    fb.setAttribute("fill", "#8aafc4");
    fb.setAttribute("stroke", "#5a7a8a");
    fb.setAttribute("stroke-width", "1.5");
    g.appendChild(fb);
  } else if (loc.id === "park") {
    const trunk = document.createElementNS(NS, "rect");
    trunk.setAttribute("x", "-4"); trunk.setAttribute("y", "8");
    trunk.setAttribute("width", "8"); trunk.setAttribute("height", "14");
    trunk.setAttribute("class", "loc-tree-trunk");
    g.appendChild(trunk);
    const leaves = document.createElementNS(NS, "ellipse");
    leaves.setAttribute("cx", "0"); leaves.setAttribute("cy", "-8");
    leaves.setAttribute("rx", "26"); leaves.setAttribute("ry", "22");
    leaves.setAttribute("fill", theme.wall);
    leaves.setAttribute("class", "loc-tree-leaves");
    g.appendChild(leaves);
  } else if (loc.id === "library") {
    const book = document.createElementNS(NS, "rect");
    book.setAttribute("x", "-22"); book.setAttribute("y", "-12");
    book.setAttribute("width", "44"); book.setAttribute("height", "32");
    book.setAttribute("fill", theme.wall);
    book.setAttribute("class", "loc-wall");
    g.appendChild(book);
    const spine = document.createElementNS(NS, "line");
    spine.setAttribute("x1", "-8"); spine.setAttribute("y1", "-12");
    spine.setAttribute("x2", "-8"); spine.setAttribute("y2", "20");
    spine.setAttribute("stroke", "#3a4a5a");
    spine.setAttribute("stroke-width", "1.5");
    g.appendChild(spine);
  } else if (loc.id === "gym") {
    const bar = document.createElementNS(NS, "rect");
    bar.setAttribute("x", "-26"); bar.setAttribute("y", "-2");
    bar.setAttribute("width", "52"); bar.setAttribute("height", "4");
    bar.setAttribute("fill", "#5a5a5a");
    bar.setAttribute("stroke", "#2a2a2a");
    bar.setAttribute("stroke-width", "1");
    g.appendChild(bar);
    for (const sx of [-26, 22]) {
      const w = document.createElementNS(NS, "circle");
      w.setAttribute("cx", String(sx)); w.setAttribute("cy", "0");
      w.setAttribute("r", "10");
      w.setAttribute("fill", theme.wall);
      w.setAttribute("stroke", "#2a2a2a");
      w.setAttribute("stroke-width", "1.5");
      g.appendChild(w);
    }
  } else {
    // 默认小屋（cafe / home）
    const wall = document.createElementNS(NS, "rect");
    wall.setAttribute("x", "-22"); wall.setAttribute("y", "0");
    wall.setAttribute("width", "44"); wall.setAttribute("height", "26");
    wall.setAttribute("fill", theme.wall);
    wall.setAttribute("class", "loc-wall");
    g.appendChild(wall);
    const roof = document.createElementNS(NS, "path");
    roof.setAttribute("d", "M-26,0 L0,-22 L26,0 Z");
    roof.setAttribute("fill", theme.roof);
    roof.setAttribute("class", "loc-roof");
    g.appendChild(roof);
    const door = document.createElementNS(NS, "rect");
    door.setAttribute("x", "-5"); door.setAttribute("y", "12");
    door.setAttribute("width", "10"); door.setAttribute("height", "14");
    door.setAttribute("fill", theme.door);
    door.setAttribute("class", "loc-door");
    g.appendChild(door);
  }

  const label = document.createElementNS(NS, "text");
  label.setAttribute("x", "0"); label.setAttribute("y", "48");
  label.setAttribute("class", "loc-name");
  label.textContent = loc.name;
  g.appendChild(label);
  return g;
}

function drawLocations() {
  const locG = $("locations");
  locG.innerHTML = "";
  for (const loc of locations) locG.appendChild(buildLocation(loc));
}

// ============================================================
//  关系连线（贝塞尔曲线；位置从 Phaser 取）
// ============================================================
const REL_FRIEND = 30;
const REL_DISLIKE = -20;
function drawRelLinks() {
  const layer = $("relLinks");
  layer.innerHTML = "";
  // 同地点两人以上才画
  const byLoc = {};
  for (const a of agents) byLoc[a.location] = (byLoc[a.location] || []);
  for (const a of agents) byLoc[a.location].push(a);

  for (const locId in byLoc) {
    const group = byLoc[locId];
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b = group[j];
        const score = a.relationships.find((r) => r.id === b.id)?.score || 0;
        if (Math.abs(score) < 1) continue;
        // 优先从 Phaser 容器位置取；否则用 room center
        const p1 = getPhaserPos(a.id) || screenStandFor(a.location);
        const p2 = getPhaserPos(b.id) || screenStandFor(b.location);
        if (!p1 || !p2) continue;
        let cls = "neutral";
        if (score >= REL_FRIEND) cls = "friend";
        else if (score <= REL_DISLIKE) cls = "dislike";
        if (cls === "neutral") continue;
        const midX = (p1.x + p2.x) / 2 + (p2.y - p1.y) * 0.1;
        const midY = (p1.y + p2.y) / 2 - (p2.x - p1.x) * 0.1;
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", `M${p1.x},${p1.y} Q${midX},${midY} ${p2.x},${p2.y}`);
        path.setAttribute("class", `rel-line ${cls}`);
        layer.appendChild(path);
      }
    }
  }
}

function getPhaserPos(agentId) {
  if (!window.PhaserTown) return null;
  const scene = window.phaserGame && window.phaserGame.scene && window.phaserGame.scene.keys["TownScene"];
  const c = scene && scene.characters && scene.characters[agentId];
  if (!c) return null;
  const p = c.container;
  return { x: p.x, y: p.y };
}

function screenStandFor(locId) {
  if (typeof window.ROOM_CENTERS === "undefined") return null;
  const stand = window.ROOM_CENTERS[locId];
  if (!stand || typeof window.gridToScreen !== "function") return null;
  const [x, y] = window.gridToScreen(stand[0], stand[1]);
  return { x, y };
}

// ============================================================
//  详情面板（雷达图 + 关系 + 记忆）
// ============================================================
function renderRadar(mbti) {
  const svg = $("dRadar");
  svg.innerHTML = "";
  if (!mbti || mbti.length !== 4) return;
  const dims = [
    { name: "外向", value: mbti[0] === "E" ? 1 : 0 },
    { name: "直觉", value: mbti[1] === "N" ? 1 : 0 },
    { name: "思考", value: mbti[2] === "T" ? 1 : 0 },
    { name: "判断", value: mbti[3] === "J" ? 1 : 0 },
    { name: "表达", value: (mbti[0] === "E" || mbti[1] === "F" || mbti === "ENFP" || mbti === "ESFP") ? 0.85 : 0.3 },
  ];
  const cx = 100, cy = 100, R = 60;
  const N = dims.length;
  for (let ring = 1; ring <= 3; ring++) {
    const r = (R * ring) / 3;
    let pts = "";
    for (let i = 0; i < N; i++) {
      const a = (Math.PI * 2 * i) / N - Math.PI / 2;
      pts += `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} `;
    }
    const poly = document.createElementNS(NS, "polygon");
    poly.setAttribute("points", pts.trim());
    poly.setAttribute("class", "radar-grid");
    svg.appendChild(poly);
  }
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N - Math.PI / 2;
    const x2 = cx + R * Math.cos(a);
    const y2 = cy + R * Math.sin(a);
    const axis = document.createElementNS(NS, "line");
    axis.setAttribute("x1", cx); axis.setAttribute("y1", cy);
    axis.setAttribute("x2", x2); axis.setAttribute("y2", y2);
    axis.setAttribute("class", "radar-axis");
    svg.appendChild(axis);
  }
  let dataPts = "";
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N - Math.PI / 2;
    const r = R * dims[i].value;
    dataPts += `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} `;
  }
  const shape = document.createElementNS(NS, "polygon");
  shape.setAttribute("points", dataPts.trim());
  shape.setAttribute("class", "radar-shape");
  svg.appendChild(shape);
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N - Math.PI / 2;
    const lx = cx + (R + 18) * Math.cos(a);
    const ly = cy + (R + 18) * Math.sin(a) + 4;
    const label = document.createElementNS(NS, "text");
    label.setAttribute("x", lx); label.setAttribute("y", ly);
    label.setAttribute("class", "radar-label");
    label.textContent = dims[i].name;
    svg.appendChild(label);
  }
}

function showDetail(agentId) {
  const a = agents.find((x) => x.id === agentId);
  if (!a) return;
  $("detailPanel").classList.remove("hidden");
  $("dName").textContent = a.name;
  $("dMbti").textContent = a.mbti;
  $("dLabel").textContent = a.label;
  $("dStatus").textContent = a.status;
  const loc = locations.find((l) => l.id === a.location);
  $("dLoc").textContent = loc ? loc.name : a.location;
  $("dTraits").textContent = a.traits;
  $("dStyle").textContent = a.speaking_style;
  renderRadar(a.mbti);

  const relUl = $("dRelations");
  relUl.innerHTML = "";
  if (!a.relationships || a.relationships.length === 0) {
    const li = document.createElement("li");
    li.className = "r-empty";
    li.textContent = "（还没有发生过互动）";
    relUl.appendChild(li);
  } else {
    for (const r of a.relationships.slice(0, 8)) {
      const li = document.createElement("li");
      const cls = r.score >= 30 ? "r-friend" : r.score <= -20 ? "r-dislike" : "r-neutral";
      li.className = cls;
      const left = document.createElement("span");
      left.className = "r-name";
      left.innerHTML = `${r.name}<span class="r-mbti">${r.mbti}</span>`;
      const right = document.createElement("span");
      right.className = "r-score";
      right.textContent = (r.score > 0 ? "+" : "") + r.score;
      li.appendChild(left);
      li.appendChild(right);
      relUl.appendChild(li);
    }
  }
  const mem = $("dMemory");
  mem.innerHTML = "";
  const items = [...a.memory].reverse().slice(0, 8);
  for (const m of items) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="m-time">t=${m.time}</span> ${m.content}`;
    mem.appendChild(li);
  }
}
function closeDetail() {
  $("detailPanel").classList.add("hidden");
}
window.closeDetail = closeDetail;
window.showDetail = showDetail;  // 给 Phaser 容器调用

// ============================================================
//  事件流
// ============================================================
const seenEvents = new Set();
function renderEvents(events) {
  const ul = $("events");
  let added = false;
  for (const ev of events) {
    const key = `${ev.time}-${ev.kind}-${ev.agent}-${ev.content}`;
    if (seenEvents.has(key)) continue;
    seenEvents.add(key);
    added = true;
    const li = document.createElement("li");
    li.innerHTML = renderEventItem(ev);
    ul.appendChild(li);
  }
  if (added) {
    while (ul.children.length > 80) ul.removeChild(ul.firstChild);
    ul.scrollTop = ul.scrollHeight;
  }
}

function renderEventItem(ev) {
  const t = `<span class="t">t=${ev.time}</span>`;
  if (ev.kind === "system") {
    return `<div class="line-row">${t}<span class="line-text system">❀ ${ev.content}</span></div>`;
  }
  if (ev.kind === "speak") {
    const whoAgent = agents.find((a) => a.name === ev.agent);
    const emoji = whoAgent ? (MBTI_EMOJI[whoAgent.mbti] || "🙂") : "🙂";
    const color = whoAgent ? (MBTI_COLORS[whoAgent.mbti] || "#fff") : "#fff";
    let delta = "";
    if (ev.rel_delta != null && ev.rel_delta !== 0) {
      const sign = ev.rel_delta > 0 ? "+" : "";
      const cls = ev.rel_delta > 0 ? "delta-pos" : "delta-neg";
      delta = ` <span class="${cls}">好感 ${sign}${ev.rel_delta}</span>`;
    }
    return `
      <div class="bubble-row">
        <div class="bubble-avatar" style="background:${color}">${emoji}</div>
        <div class="bubble">
          <div><span class="who">${ev.agent}</span> <span class="to-tag">→ ${ev.to}</span>${delta}</div>
          <div>"${ev.content}"</div>
        </div>
      </div>
    `;
  }
  if (ev.kind === "move") {
    return `<div class="line-row">${t}<span class="line-icon">🍃</span><span class="who">${ev.agent}</span> <span class="line-text move">${ev.content}</span></div>`;
  }
  return `<div class="line-row">${t}<span class="line-icon">✿</span><span class="who">${ev.agent}</span> <span class="line-text do">${ev.content}</span></div>`;
}

// ============================================================
//  时间灯光（按 tick 切色温）
// ============================================================
function updateLighting(t) {
  const svg = $("map");
  const overlay = $("timeOverlay");
  if (!overlay) return;
  let filter = "";
  let overlayColor = "";
  let overlayOpacity = 0;
  if (t < 30) {
    filter = "none";
    overlayOpacity = 0;
  } else if (t < 60) {
    const k = (t - 30) / 30;
    filter = `sepia(${(k * 0.4).toFixed(2)}) saturate(${1 + k * 0.2})`;
    overlayColor = "#f4c97a";
    overlayOpacity = k * 0.12;
  } else {
    filter = `sepia(0.45) saturate(1.1) brightness(0.95)`;
    overlayColor = "#c75a3a";
    overlayOpacity = 0.18;
  }
  svg.style.filter = filter;
  overlay.setAttribute("fill", overlayColor);
  overlay.setAttribute("opacity", String(overlayOpacity));
  if (!overlay.firstChild) {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", "0"); r.setAttribute("y", "0");
    r.setAttribute("width", "1000"); r.setAttribute("height", "600");
    overlay.appendChild(r);
  }
}

// ============================================================
//  轮询：拉后端 state + events
// ============================================================
async function refresh() {
  try {
    const [st, ev] = await Promise.all([
      fetch("/api/state").then((r) => r.json()),
      fetch("/api/events?n=50").then((r) => r.json()),
    ]);
    agents = st.agents;
    // 首次画地图
    if (locations.length === 0) {
      drawSkyline();
      drawDecor();
      drawRoads();
      drawLocations();
    }
    // 关系连线：依赖 Phaser 的当前人物位置；每 tick 重画
    drawRelLinks();
    // 事件流
    renderEvents(ev);
    // 交给 Phaser 更新人物 + 触发走路
    if (window.PhaserTown) window.PhaserTown.updateAgents(agents);
    $("tickInfo").textContent = `t=${st.time}`;
    $("statusDot").style.background = "var(--green)";
    updateLighting(st.time);
  } catch (e) {
    console.error(e);
    $("statusDot").style.background = "var(--accent)";
  }
}

async function loadMeta() {
  try {
    const m = await fetch("/api/meta").then((r) => r.json());
    $("modelInfo").textContent = `${m.provider} / ${m.model}`;
  } catch (e) { /* ignore */ }
}

// 启动
loadMeta();
refresh();
setInterval(refresh, 2000);
