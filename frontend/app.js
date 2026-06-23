/* ============================================================
   MBTI 小镇前端 — 宫崎骏手绘风 + 斯坦福小镇式走动
   ============================================================ */

const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

// ---- 配色：每个 MBTI 一个暖色调 ----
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

const CHARACTER_PROFILES = {
  INTJ: { prop: "♟️", hair: "short", mouth: "neutral", pantColor: "#3a4a5a" },
  INTP: { prop: "🔭", hair: "curly", mouth: "neutral", pantColor: "#3a4a5a" },
  ENTJ: { prop: "👑", hair: "short", mouth: "smirk",  pantColor: "#4a3a3a" },
  ENTP: { prop: "💡", hair: "short", mouth: "smirk",  pantColor: "#4a3a3a" },
  INFJ: { prop: "🌙", hair: "long",  mouth: "smile",  pantColor: "#3a3a4a" },
  INFP: { prop: "🌸", hair: "long",  mouth: "smile",  pantColor: "#3a3a4a" },
  ENFJ: { prop: "🤝", hair: "short", mouth: "smile",  pantColor: "#5a4a3a" },
  ENFP: { prop: "🎈", hair: "bun",   mouth: "open",   pantColor: "#5a4a3a" },
  ISTJ: { prop: "📋", hair: "short", mouth: "neutral", pantColor: "#4a4a4a" },
  ISFJ: { prop: "🧶", hair: "bun",   mouth: "smile",  pantColor: "#4a4a5a" },
  ESTJ: { prop: "📢", hair: "cap",   mouth: "neutral", pantColor: "#4a3a3a" },
  ESFJ: { prop: "🍰", hair: "bun",   mouth: "smile",  pantColor: "#5a3a4a" },
  ISTP: { prop: "🔧", hair: "cap",   mouth: "smirk",  pantColor: "#3a4a4a" },
  ISFP: { prop: "🎨", hair: "long",  mouth: "smile",  pantColor: "#4a4a3a" },
  ESTP: { prop: "⚡", hair: "cap",   mouth: "smirk",  pantColor: "#4a3a3a" },
  ESFP: { prop: "🎉", hair: "bun",   mouth: "open",   pantColor: "#5a3a4a" },
};

const SKIN = "#f5d5b8";
const INK = "#2a1f14";

// ---- 画俯视小人物（QQ 堂式） ----
// 返回 { group, charG, armL, armR }。
//  - group：外层，负责 translate + 旋转朝向（走路时），不受 walkBob 影响
//  - charG：内层，负责 walkBob 浮动 + 摆臂 CSS 动画
// 俯视下没有手/脚，armL/armR 只是占位让 CSS 不报错。
function buildCharacter(mbti) {
  const group = document.createElementNS(NS, "g");
  group.setAttribute("class", "agent-group");

  const charG = document.createElementNS(NS, "g");
  charG.setAttribute("class", "agent-char-g");
  group.appendChild(charG);

  // 阴影（在最底下）
  const shadow = document.createElementNS(NS, "ellipse");
  shadow.setAttribute("cx", "0");
  shadow.setAttribute("cy", "6");
  shadow.setAttribute("rx", "10");
  shadow.setAttribute("ry", "3");
  shadow.setAttribute("class", "char-shadow");
  charG.appendChild(shadow);

  const color = MBTI_COLORS[mbti] || "#888";

  // 身体（俯视下是一个圆盘，主体颜色）
  const body = document.createElementNS(NS, "circle");
  body.setAttribute("cx", "0");
  body.setAttribute("cy", "0");
  body.setAttribute("r", "9");
  body.setAttribute("fill", color);
  body.setAttribute("stroke", INK);
  body.setAttribute("stroke-width", "1.2");
  body.setAttribute("class", "char-body");
  charG.appendChild(body);

  // 头（俯视下也是圆，比身体小一点）
  const head = document.createElementNS(NS, "circle");
  head.setAttribute("cx", "0");
  head.setAttribute("cy", "0");
  head.setAttribute("r", "5.5");
  head.setAttribute("fill", SKIN);
  head.setAttribute("stroke", INK);
  head.setAttribute("stroke-width", "1");
  charG.appendChild(head);

  // 头顶 MBTI 颜色光环（俯视特征）
  const halo = document.createElementNS(NS, "circle");
  halo.setAttribute("cx", "0");
  halo.setAttribute("cy", "0");
  halo.setAttribute("r", "11");
  halo.setAttribute("fill", "none");
  halo.setAttribute("stroke", color);
  halo.setAttribute("stroke-width", "1.5");
  halo.setAttribute("stroke-dasharray", "3 2");
  halo.setAttribute("opacity", "0.7");
  halo.setAttribute("class", "char-halo");
  charG.appendChild(halo);

  // 头顶 emoji
  const profile = CHARACTER_PROFILES[mbti] || {};
  if (profile.prop) {
    const prop = document.createElementNS(NS, "text");
    prop.setAttribute("x", "0");
    prop.setAttribute("y", "3");
    prop.setAttribute("class", "agent-prop");
    prop.setAttribute("text-anchor", "middle");
    prop.textContent = profile.prop;
    charG.appendChild(prop);
  }

  // 走路摆臂的占位（俯视下画两条小弧线表示"在动"，但其实被 CSS 动画驱动 —— 我们让它们隐身）
  const armL = document.createElementNS(NS, "line");
  armL.setAttribute("x1", "-9"); armL.setAttribute("y1", "0");
  armL.setAttribute("x2", "-9"); armL.setAttribute("y2", "0");
  armL.setAttribute("class", "char-arm-L");
  charG.appendChild(armL);
  const armR = document.createElementNS(NS, "line");
  armR.setAttribute("x1", "9"); armR.setAttribute("y1", "0");
  armR.setAttribute("x2", "9"); armR.setAttribute("y2", "0");
  armR.setAttribute("class", "char-arm-R");
  charG.appendChild(armR);

  return { group, charG, armL, armR };
}

// ============================================================
//  全局状态
// ============================================================
let locations = [];
let agents = [];
let agentEls = {};        // id -> { group, charG, armL, armR, nameText }
let agentTrails = {};
const TRAIL_MAX_AGE = 6;

// ---- 走路状态机 ----
// walkStates[id] = { from:{x,y}, to:{x,y}, path:[[x,y]...], startedAt: ms, duration: ms, locId }
// 当 walkState 存在时，agent 实际位置按 path 推进；否则停在静态位置（地点的固定坐标 + 同地点多人圆弧分布）。
const walkStates = {};

// ---- 气泡 ----
// bubbles[id] = { el, name, text, createdAt, fadeStart, duration }
// 同一 agent 5s 内再说话时替换气泡内容。
const bubbles = {};
const BUBBLE_DURATION = 6500;   // 显示 6.5s
const BUBBLE_FADE = 600;        // 淡出 0.6s
const BUBBLE_REPLACE = 5000;    // 5s 内替换

// 跨 tick 比较前后位置以判断 move：movementByName[name] = {fromLoc, toLoc}
const movementByName = {};

// ============================================================
//  静态坐标
// ============================================================
//  [P5] agent 位置 + 走路（A* 路径 + 房间中心）
// ============================================================

// 每个地点静态位置 = 房间中心格子的屏幕坐标。
const STAND = {};
for (const id in ROOM_CENTERS) {
  STAND[id] = gridToScreen(...ROOM_CENTERS[id]);
}

// 沿 A* 路径（屏幕坐标点串）取 t∈[0,1] 处的位置。
function pointOnScreenPath(path, t) {
  if (path.length === 0) return [0, 0];
  if (path.length === 1) return path[0];
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1][0] - path[i][0];
    const dy = path[i + 1][1] - path[i][1];
    const len = Math.hypot(dx, dy);
    segs.push({ len, cum: total + len });
    total += len;
  }
  if (total === 0) return path[0];
  const target = t * total;
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i].cum || i === segs.length - 1) {
      const segLen = segs[i].len;
      const local = segLen > 0 ? (target - acc) / segLen : 0;
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * local;
      const y = path[i][1] + (path[i + 1][1] - path[i][1]) * local;
      return [x, y];
    }
    acc = segs[i].cum;
  }
  return path[path.length - 1];
}

// 求 agent 当前实际位置 + 朝向
function getAgentPosition(agent, agentsAtSameLoc) {
  const w = walkStates[agent.id];
  if (w) {
    const elapsed = performance.now() - w.startedAt;
    const frac = Math.min(1, Math.max(0, elapsed / w.duration));
    const [x, y] = pointOnScreenPath(w.path, frac);
    return { x, y, walking: frac < 1, facing: computeFacing(w.path, frac), w };
  }
  // 静态：房间中心 + 同房间圆弧
  const stand = STAND[agent.location] || STAND.plaza;
  const n = Math.max(1, agentsAtSameLoc.length);
  const idx = agentsAtSameLoc.indexOf(agent);
  if (n === 1) return { x: stand[0], y: stand[1], walking: false, facing: 0 };
  const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
  const radius = 12;
  return {
    x: stand[0] + Math.cos(angle) * radius,
    y: stand[1] + Math.sin(angle) * radius,
    walking: false,
    facing: 0,
  };
}

function computeFacing(path, frac) {
  const eps = 0.02;
  const a = pointOnScreenPath(path, Math.max(0, frac - eps));
  const b = pointOnScreenPath(path, Math.min(1, frac + eps));
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

// 启动走路：A* 路径，每段 0.18s
function startWalk(agentName, fromLoc, toLoc) {
  const a = agents.find(x => x.name === agentName);
  if (!a) return;
  const path = getGridPath(fromLoc, toLoc);
  // 总时长：每段 0.18s（每段 36 像素）
  const segments = Math.max(1, path.length - 1);
  const duration = segments * 180;
  walkStates[a.id] = {
    from: fromLoc,
    to: toLoc,
    path,
    startedAt: performance.now(),
    duration,
  };
}

// ============================================================
//  拖尾轨迹
// ============================================================
function pushTrail(id, x, y) {
  if (!agentTrails[id]) agentTrails[id] = [];
  const trail = agentTrails[id];
  if (trail.length && trail[trail.length - 1].x === x && trail[trail.length - 1].y === y) return;
  trail.push({ x, y, age: 0 });
  for (const t of trail) t.age++;
  while (trail.length > 1 && trail[0].age > TRAIL_MAX_AGE) trail.shift();
}

function drawTrails(positions) {
  const g = $("trails");
  g.innerHTML = "";
  for (const a of agents) {
    const trail = agentTrails[a.id];
    if (!trail || trail.length < 2) continue;
    const color = MBTI_COLORS[a.mbti] || "#888";
    for (let i = 0; i < trail.length - 1; i++) {
      const t = trail[i];
      const k = 1 - t.age / TRAIL_MAX_AGE;
      if (k <= 0) continue;
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", String(t.x));
      dot.setAttribute("cy", String(t.y));
      dot.setAttribute("r", String(2 + k * 3));
      dot.setAttribute("class", "trail-dot");
      dot.setAttribute("fill", color);
      dot.setAttribute("opacity", String(k * 0.45));
      g.appendChild(dot);
    }
  }
}

// ============================================================
//  关系连线
// ============================================================
const REL_FRIEND = 30;
const REL_DISLIKE = -20;
function drawRelLinks(positions) {
  const layer = $("relLinks");
  layer.innerHTML = "";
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
        const p1 = positions[a.id], p2 = positions[b.id];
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

// ============================================================
//  渲染 agents：按 walkState 决定位置
// ============================================================
function renderAgents(state) {
  agents = state.agents;
  const g = $("agents");
  const byLoc = {};
  for (const a of agents) byLoc[a.location] = (byLoc[a.location] || []);
  for (const a of agents) byLoc[a.location].push(a);

  const positions = {};

  for (const a of agents) {
    const sameLoc = byLoc[a.location];
    const pos = getAgentPosition(a, sameLoc);
    positions[a.id] = pos;
    pushTrail(a.id, pos.x, pos.y);

    let entry = agentEls[a.id];
    if (!entry) {
      const { group, charG, armL, armR } = buildCharacter(a.mbti);
      charG.classList.add("char-" + a.mbti);
      group.setAttribute("data-id", String(a.id));
      group.onclick = () => showDetail(a.id);
      // 名字
      const name = document.createElementNS(NS, "text");
      name.setAttribute("class", "agent-name");
      name.setAttribute("dy", "18");
      name.textContent = a.name;
      group.appendChild(name);
      g.appendChild(group);
      entry = { group, charG, armL, armR, nameText: name };
      agentEls[a.id] = entry;
    }
    // 定位（外层 group 同时负责 translate + 旋转）
    //   walking 时：translate + rotate（朝向）
    //   静态时：只有 translate
    if (pos.walking) {
      // facing 是 Math.atan2(dy, dx) 结果（atan2 给 0 = 朝右）
      // 但小人默认朝向"下"（圆盘没有明显朝向差异，光环让它有方向感）
      // 我们把 atan2 角转成"朝向下为 0"：减 π/2
      const deg = (pos.facing * 180) / Math.PI + 90;
      entry.group.setAttribute(
        "transform",
        `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)}) rotate(${deg.toFixed(1)})`
      );
      entry.charG.classList.add("walking");
    } else {
      entry.group.setAttribute("transform", `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)})`);
      entry.charG.classList.remove("walking");
    }
  }

  drawTrails(positions);
  drawRelLinks(positions);
}

// ============================================================
//  雷达 / 详情面板（保留原逻辑）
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
  const dataDots = [];
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N - Math.PI / 2;
    const r = R * dims[i].value;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    dataPts += `${x},${y} `;
    dataDots.push({ x, y });
  }
  const shape = document.createElementNS(NS, "polygon");
  shape.setAttribute("points", dataPts.trim());
  shape.setAttribute("class", "radar-shape");
  svg.appendChild(shape);
  for (const d of dataDots) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", d.x); dot.setAttribute("cy", d.y);
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "radar-dot");
    svg.appendChild(dot);
  }
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N - Math.PI / 2;
    const lx = cx + (R + 18) * Math.cos(a);
    const ly = cy + (R + 18) * Math.sin(a) + 4;
    const label = document.createElementNS(NS, "text");
    label.setAttribute("x", lx);
    label.setAttribute("y", ly);
    label.setAttribute("class", "radar-label");
    label.textContent = dims[i].name;
    svg.appendChild(label);
  }
}

function showDetail(agentId) {
  const a = agents.find((x) => x.id === agentId);
  if (!a) return;
  $("detailPanel").classList.remove("hidden");
  $("dName").textContent = `${a.name}`;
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

// ============================================================
//  对话气泡
// ============================================================
function spawnBubble(agentId, name, text) {
  const layer = $("speechBubbles");
  const existing = bubbles[agentId];
  const now = performance.now();
  if (existing && (now - existing.createdAt) < BUBBLE_REPLACE) {
    // 替换内容
    existing.text.textContent = text.length > 30 ? text.slice(0, 30) + "…" : text;
    existing.createdAt = now;
    existing.fadeStart = now + BUBBLE_DURATION;
    existing.el.classList.remove("fading");
    return;
  }
  if (existing) {
    // 移除旧的
    existing.el.remove();
    delete bubbles[agentId];
  }
  // 截断
  const display = text.length > 30 ? text.slice(0, 30) + "…" : text;
  // 估算宽度（中文每字约 14px，英文按字符估）
  const charW = 13;
  const padding = 20;
  const w = Math.max(80, display.length * charW + padding * 2);
  const h = 38;
  const tailH = 8;
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "bubble-group");
  // 矩形
  const rect = document.createElementNS(NS, "rect");
  rect.setAttribute("x", String(-w / 2));
  rect.setAttribute("y", String(-h - tailH - 28));
  rect.setAttribute("width", String(w));
  rect.setAttribute("height", String(h));
  rect.setAttribute("rx", "10");
  rect.setAttribute("class", "bubble-bg");
  g.appendChild(rect);
  // 三角尾巴
  const tail = document.createElementNS(NS, "path");
  tail.setAttribute("d", `M-6,${-tailH - 28} L0,${-28} L6,${-tailH - 28} Z`);
  tail.setAttribute("class", "bubble-tail");
  g.appendChild(tail);
  // 名字
  const nameText = document.createElementNS(NS, "text");
  nameText.setAttribute("x", "0");
  nameText.setAttribute("y", String(-h - tailH - 28 + 12));
  nameText.setAttribute("class", "bubble-name");
  nameText.textContent = name;
  g.appendChild(nameText);
  // 内容
  const t = document.createElementNS(NS, "text");
  t.setAttribute("x", "0");
  t.setAttribute("y", String(-h - tailH - 28 + 28));
  t.setAttribute("class", "bubble-text");
  t.textContent = display;
  g.appendChild(t);
  layer.appendChild(g);

  bubbles[agentId] = { el: g, name, text: t, createdAt: now, fadeStart: now + BUBBLE_DURATION };
}

function renderSpeechBubbles() {
  const now = performance.now();
  for (const id in bubbles) {
    const b = bubbles[id];
    // 找到 agent 的位置
    const a = agents.find(x => x.id === Number(id));
    if (!a) continue;
    const byLoc = {};
    for (const x of agents) byLoc[x.location] = (byLoc[x.location] || []);
    for (const x of agents) byLoc[x.location].push(x);
    const pos = getAgentPosition(a, byLoc[a.location] || []);
    // 放到头顶
    b.el.setAttribute("transform", `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)})`);
    // 淡出
    if (now >= b.fadeStart && !b.el.classList.contains("fading")) {
      b.el.classList.add("fading");
      setTimeout(() => {
        b.el.remove();
        delete bubbles[id];
      }, BUBBLE_FADE + 50);
    }
  }
}

function highlightTarget(agentName) {
  const a = agents.find(x => x.name === agentName);
  if (!a) return;
  const entry = agentEls[a.id];
  if (!entry) return;
  entry.charG.classList.add("highlight-target");
  setTimeout(() => entry.charG.classList.remove("highlight-target"), 2000);
}

// ============================================================
//  事件流（保留 + 触发气泡/走路）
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

    // 触发走路 / 气泡
    if (ev.kind === "move" && ev.agent) {
      const prev = movementByName[ev.agent];
      if (prev && prev.fromLoc && prev.toLoc && prev.fromLoc !== prev.toLoc) {
        startWalk(ev.agent, prev.fromLoc, prev.toLoc);
      }
    } else if (ev.kind === "speak" && ev.agent) {
      // 找 agent id
      const a = agents.find(x => x.name === ev.agent);
      if (a) spawnBubble(a.id, ev.agent, ev.content);
      if (ev.to) highlightTarget(ev.to);
    }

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
//  时间灯光（按 town.time 切色温）
// ============================================================
function updateLighting(t) {
  const svg = $("map");
  const overlay = $("timeOverlay");
  if (!overlay) return;
  // 0-30 = 白天草地；30-60 = 黄昏暖橙；>60 = 夜晚蓝灰
  let overlayColor = "";
  let overlayOpacity = 0;
  let brightness = 1;
  if (t < 30) {
    overlayOpacity = 0;
  } else if (t < 60) {
    // 黄昏：暖橙叠加
    const k = (t - 30) / 30;
    overlayColor = "#f4a878";
    overlayOpacity = k * 0.18;
    brightness = 1 - k * 0.05;
  } else {
    // 夜晚：蓝灰 + 压暗
    overlayColor = "#3a4a5a";
    overlayOpacity = 0.32;
    brightness = 0.78;
  }
  svg.style.filter = `brightness(${brightness})`;
  overlay.setAttribute("fill", overlayColor);
  overlay.setAttribute("opacity", String(overlayOpacity));
  // overlay 是一个覆盖全画布的 rect
  if (!overlay.firstChild) {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", "0"); r.setAttribute("y", "0");
    r.setAttribute("width", "1000"); r.setAttribute("height", "600");
    overlay.appendChild(r);
  }
}

// ============================================================
//  主 rAF 循环
// ============================================================
function tick(now) {
  // 清理已完成的 walkState
  for (const id in walkStates) {
    const w = walkStates[id];
    if (now - w.startedAt >= w.duration) {
      delete walkStates[id];
    }
  }
  // 重新定位 + 气泡跟随
  if (agents.length > 0) {
    renderAgents({ agents });
    renderSpeechBubbles();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ============================================================
//  轮询（拉取后端状态）
// ============================================================
async function refresh() {
  try {
    const [st, ev] = await Promise.all([
      fetch("/api/state").then((r) => r.json()),
      fetch("/api/events?n=50").then((r) => r.json()),
    ]);
    // 首次：画地图
    if (locations.length === 0) {
      locations = st.locations;
      drawGridBaseMap();
    }
    // 记录每个 agent 跨 tick 的位置变化：上一帧 location → 当前 location
    // 但因为前端在走路时已经实时同步到 walkState 的目标 location，
    // 我们用"上一帧 agents 列表"做对比，找到 move 事件对应的 from→to
    for (const a of st.agents) {
      const prev = agents.find(x => x.id === a.id);
      if (prev && prev.location !== a.location) {
        movementByName[a.name] = { fromLoc: prev.location, toLoc: a.location };
      } else if (!prev) {
        movementByName[a.name] = { fromLoc: a.location, toLoc: a.location };
      }
    }
    // 渲染（同时也会启动 walkState：见 renderEvents）
    renderAgents(st);
    renderEvents(ev);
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

// ============================================================
//  [P3] 房间：围墙 + 门 + 房间内容 + plaza
// ============================================================

// 沿房间外圈画围墙小方块。缺门位置（doorSide 中点）跳过。
// 围墙用小方块（褐色木栅栏）模拟，厚 4px。
function drawRoomWalls(parent, def, cell) {
  const { col0, row0, col1, row1, doorSide } = def;
  const cols = col1 - col0 + 1;
  const rows = row1 - row0 + 1;
  const W = cols * cell;
  const H = rows * cell;
  const TH = 4; // 墙厚
  const midC = Math.floor(cols / 2);
  const midR = Math.floor(rows / 2);
  const doorHalf = 1; // 门洞占几格（中央 1 格）

  // 上边
  for (let i = 0; i < cols; i++) {
    if (doorSide === "top" && i === midC) continue;
    const w = document.createElementNS(NS, "rect");
    w.setAttribute("x", String(i * cell));
    w.setAttribute("y", String(-TH / 2));
    w.setAttribute("width", String(cell));
    w.setAttribute("height", String(TH));
    w.setAttribute("class", "wall");
    parent.appendChild(w);
  }
  // 下边
  for (let i = 0; i < cols; i++) {
    if (doorSide === "bottom" && i === midC) continue;
    const w = document.createElementNS(NS, "rect");
    w.setAttribute("x", String(i * cell));
    w.setAttribute("y", String(H - TH / 2));
    w.setAttribute("width", String(cell));
    w.setAttribute("height", String(TH));
    w.setAttribute("class", "wall");
    parent.appendChild(w);
  }
  // 左边
  for (let j = 0; j < rows; j++) {
    if (doorSide === "left" && j === midR) continue;
    const w = document.createElementNS(NS, "rect");
    w.setAttribute("x", String(-TH / 2));
    w.setAttribute("y", String(j * cell));
    w.setAttribute("width", String(TH));
    w.setAttribute("height", String(cell));
    w.setAttribute("class", "wall");
    parent.appendChild(w);
  }
  // 右边
  for (let j = 0; j < rows; j++) {
    if (doorSide === "right" && j === midR) continue;
    const w = document.createElementNS(NS, "rect");
    w.setAttribute("x", String(W - TH / 2));
    w.setAttribute("y", String(j * cell));
    w.setAttribute("width", String(TH));
    w.setAttribute("height", String(cell));
    w.setAttribute("class", "wall");
    parent.appendChild(w);
  }

  // 门柱 + 门楣（缺口位置）
  let px, py, doorW, doorH;
  if (doorSide === "top") {
    px = midC * cell; py = -TH / 2; doorW = cell; doorH = TH;
  } else if (doorSide === "bottom") {
    px = midC * cell; py = H - TH / 2; doorW = cell; doorH = TH;
  } else if (doorSide === "left") {
    px = -TH / 2; py = midR * cell; doorW = TH; doorH = cell;
  } else {
    px = W - TH / 2; py = midR * cell; doorW = TH; doorH = cell;
  }
  // 门柱：缺口两侧的小竖条
  for (const sign of [-1, 1]) {
    const post = document.createElementNS(NS, "rect");
    if (doorSide === "top" || doorSide === "bottom") {
      post.setAttribute("x", String(px + (sign < 0 ? 0 : cell - 2)));
      post.setAttribute("y", String(py - 4));
      post.setAttribute("width", "2");
      post.setAttribute("height", String(TH + 8));
    } else {
      post.setAttribute("x", String(px - 4));
      post.setAttribute("y", String(py + (sign < 0 ? 0 : cell - 2)));
      post.setAttribute("width", String(TH + 8));
      post.setAttribute("height", "2");
    }
    post.setAttribute("class", "door-post");
    parent.appendChild(post);
  }
  // 门楣：缺口上方一条横木
  const lintel = document.createElementNS(NS, "rect");
  if (doorSide === "top" || doorSide === "bottom") {
    lintel.setAttribute("x", String(px - 1));
    lintel.setAttribute("y", String(py - (doorSide === "top" ? 4 : -1)));
    lintel.setAttribute("width", String(doorW + 2));
    lintel.setAttribute("height", "3");
  } else {
    lintel.setAttribute("x", String(px - (doorSide === "left" ? 4 : -1)));
    lintel.setAttribute("y", String(py - 1));
    lintel.setAttribute("width", "3");
    lintel.setAttribute("height", String(doorH + 2));
  }
  lintel.setAttribute("class", "door-lintel");
  parent.appendChild(lintel);
}

// 房间内容（按 id 简单画一个标志性元素 + 一张桌子/柜台等小件）
function drawRoomContents(parent, locId, W, H, cell) {
  const cx = W / 2, cy = H / 2;
  const group = document.createElementNS(NS, "g");
  group.setAttribute("class", "room-decor");

  if (locId === "cafe") {
    // 屋顶三角 + 一张小桌
    const roof = document.createElementNS(NS, "path");
    roof.setAttribute("d", `M${cx - 28},${cy - 18} L${cx},${cy - 38} L${cx + 28},${cy - 18} Z`);
    roof.setAttribute("class", "cafe-roof");
    group.appendChild(roof);
    // 屋身
    const wall = document.createElementNS(NS, "rect");
    wall.setAttribute("x", String(cx - 22));
    wall.setAttribute("y", String(cy - 18));
    wall.setAttribute("width", "44");
    wall.setAttribute("height", "24");
    wall.setAttribute("class", "cafe-wall");
    group.appendChild(wall);
    // 窗
    const win = document.createElementNS(NS, "rect");
    win.setAttribute("x", String(cx - 8));
    win.setAttribute("y", String(cy - 10));
    win.setAttribute("width", "16");
    win.setAttribute("height", "8");
    win.setAttribute("class", "cafe-window");
    group.appendChild(win);
    // 桌上一杯
    const cup = document.createElementNS(NS, "rect");
    cup.setAttribute("x", String(cx - 3));
    cup.setAttribute("y", String(cy + 12));
    cup.setAttribute("width", "6");
    cup.setAttribute("height", "5");
    cup.setAttribute("class", "cafe-cup");
    group.appendChild(cup);
    // ☕ 标识
    const sign = document.createElementNS(NS, "text");
    sign.setAttribute("x", String(cx));
    sign.setAttribute("y", String(cy - 42));
    sign.setAttribute("class", "cafe-sign");
    sign.textContent = "☕";
    group.appendChild(sign);
  } else if (locId === "library") {
    // 横置大本书
    const book = document.createElementNS(NS, "rect");
    book.setAttribute("x", String(cx - 36));
    book.setAttribute("y", String(cy - 22));
    book.setAttribute("width", "72");
    book.setAttribute("height", "44");
    book.setAttribute("class", "lib-book");
    group.appendChild(book);
    // 书脊分隔
    const spine = document.createElementNS(NS, "line");
    spine.setAttribute("x1", String(cx - 12));
    spine.setAttribute("y1", String(cy - 22));
    spine.setAttribute("x2", String(cx - 12));
    spine.setAttribute("y2", String(cy + 22));
    spine.setAttribute("class", "lib-spine");
    group.appendChild(spine);
    // 书页线条
    for (let i = 0; i < 4; i++) {
      const ln = document.createElementNS(NS, "line");
      ln.setAttribute("x1", String(cx - 32));
      ln.setAttribute("y1", String(cy - 10 + i * 7));
      ln.setAttribute("x2", String(cx - 16));
      ln.setAttribute("y2", String(cy - 10 + i * 7));
      ln.setAttribute("class", "lib-page");
      group.appendChild(ln);
    }
    // 📚 标
    const sign = document.createElementNS(NS, "text");
    sign.setAttribute("x", String(cx));
    sign.setAttribute("y", String(cy - 30));
    sign.setAttribute("class", "cafe-sign");
    sign.textContent = "📚";
    group.appendChild(sign);
  } else if (locId === "park") {
    // 大树
    const trunk = document.createElementNS(NS, "rect");
    trunk.setAttribute("x", String(cx - 4));
    trunk.setAttribute("y", String(cy - 2));
    trunk.setAttribute("width", "8");
    trunk.setAttribute("height", "14");
    trunk.setAttribute("class", "park-trunk");
    group.appendChild(trunk);
    const leaves = document.createElementNS(NS, "circle");
    leaves.setAttribute("cx", String(cx));
    leaves.setAttribute("cy", String(cy - 12));
    leaves.setAttribute("r", "22");
    leaves.setAttribute("class", "park-leaves");
    group.appendChild(leaves);
    // 几朵小花
    for (const [fx, fy] of [[cx - 28, cy + 18], [cx + 30, cy + 16], [cx + 22, cy + 22]]) {
      const f = document.createElementNS(NS, "circle");
      f.setAttribute("cx", String(fx));
      f.setAttribute("cy", String(fy));
      f.setAttribute("r", "3");
      f.setAttribute("class", "park-flower");
      group.appendChild(f);
    }
    // 🌳 标
    const sign = document.createElementNS(NS, "text");
    sign.setAttribute("x", String(cx));
    sign.setAttribute("y", String(cy - 36));
    sign.setAttribute("class", "cafe-sign");
    sign.textContent = "🌳";
    group.appendChild(sign);
  } else if (locId === "gym") {
    // 杠铃
    const bar = document.createElementNS(NS, "rect");
    bar.setAttribute("x", String(cx - 36));
    bar.setAttribute("y", String(cy - 2));
    bar.setAttribute("width", "72");
    bar.setAttribute("height", "4");
    bar.setAttribute("class", "gym-bar");
    group.appendChild(bar);
    for (const sx of [cx - 38, cx + 38]) {
      const w = document.createElementNS(NS, "circle");
      w.setAttribute("cx", String(sx));
      w.setAttribute("cy", String(cy));
      w.setAttribute("r", "10");
      w.setAttribute("class", "gym-weight");
      group.appendChild(w);
    }
    // 哑铃
    for (const sx of [cx - 24, cx + 24]) {
      const dumb = document.createElementNS(NS, "rect");
      dumb.setAttribute("x", String(sx - 5));
      dumb.setAttribute("y", String(cy + 14));
      dumb.setAttribute("width", "10");
      dumb.setAttribute("height", "6");
      dumb.setAttribute("class", "gym-bar");
      group.appendChild(dumb);
    }
    // 🏃 标
    const sign = document.createElementNS(NS, "text");
    sign.setAttribute("x", String(cx));
    sign.setAttribute("y", String(cy - 24));
    sign.setAttribute("class", "cafe-sign");
    sign.textContent = "🏃";
    group.appendChild(sign);
  } else if (locId === "home") {
    // 房子
    const wall = document.createElementNS(NS, "rect");
    wall.setAttribute("x", String(cx - 26));
    wall.setAttribute("y", String(cy - 8));
    wall.setAttribute("width", "52");
    wall.setAttribute("height", "26");
    wall.setAttribute("class", "home-wall");
    group.appendChild(wall);
    // 屋顶
    const roof = document.createElementNS(NS, "path");
    roof.setAttribute("d", `M${cx - 30},${cy - 8} L${cx},${cy - 32} L${cx + 30},${cy - 8} Z`);
    roof.setAttribute("class", "home-roof");
    group.appendChild(roof);
    // 烟囱
    const chim = document.createElementNS(NS, "rect");
    chim.setAttribute("x", String(cx + 10));
    chim.setAttribute("y", String(cy - 28));
    chim.setAttribute("width", "6");
    chim.setAttribute("height", "10");
    chim.setAttribute("class", "home-chimney");
    group.appendChild(chim);
    // 烟
    const smoke = document.createElementNS(NS, "circle");
    smoke.setAttribute("cx", String(cx + 13));
    smoke.setAttribute("cy", String(cy - 36));
    smoke.setAttribute("r", "4");
    smoke.setAttribute("class", "home-smoke");
    group.appendChild(smoke);
    // 门
    const door = document.createElementNS(NS, "rect");
    door.setAttribute("x", String(cx - 4));
    door.setAttribute("y", String(cy + 4));
    door.setAttribute("width", "8");
    door.setAttribute("height", "14");
    door.setAttribute("class", "home-door");
    group.appendChild(door);
    // 🏠 标
    const sign = document.createElementNS(NS, "text");
    sign.setAttribute("x", String(cx));
    sign.setAttribute("y", String(cy - 38));
    sign.setAttribute("class", "cafe-sign");
    sign.textContent = "🏠";
    group.appendChild(sign);
  }

  parent.appendChild(group);
}

function drawPlazaDecor(parent, cell) {
  const cx = cell / 2, cy = cell / 2;
  // 喷泉底盘
  const base = document.createElementNS(NS, "ellipse");
  base.setAttribute("cx", String(cx));
  base.setAttribute("cy", String(cy + 2));
  base.setAttribute("rx", "10");
  base.setAttribute("ry", "5");
  base.setAttribute("class", "plaza-base");
  parent.appendChild(base);
  // 水柱
  const jet = document.createElementNS(NS, "ellipse");
  jet.setAttribute("cx", String(cx));
  jet.setAttribute("cy", String(cy - 2));
  jet.setAttribute("rx", "2.5");
  jet.setAttribute("ry", "6");
  jet.setAttribute("class", "plaza-jet");
  parent.appendChild(jet);
  // 顶上一颗水珠
  const drop = document.createElementNS(NS, "circle");
  drop.setAttribute("cx", String(cx));
  drop.setAttribute("cy", String(cy - 8));
  drop.setAttribute("r", "1.6");
  drop.setAttribute("class", "plaza-drop");
  parent.appendChild(drop);
}

// ============================================================
//  [P2/P3] 栅格地图：草地 + 道路 + 网格 + 6 房间（围墙/门/内容）+ plaza + 外圈灌木
// ============================================================
function drawGridBaseMap() {
  const { cols, rows, cell, ox, oy } = GRID;
  const W = cols * cell;
  const H = rows * cell;

  // 1. 草地背景
  const ground = $("locations");
  ground.innerHTML = "";
  const baseRect = document.createElementNS(NS, "rect");
  baseRect.setAttribute("x", String(ox));
  baseRect.setAttribute("y", String(oy));
  baseRect.setAttribute("width", String(W));
  baseRect.setAttribute("height", String(H));
  baseRect.setAttribute("class", "grid-bg-base");
  ground.appendChild(baseRect);

  // 2. ROAD 高亮（按 GRID_MAP 画一个格子一个格子）
  const roadG = $("roads");
  roadG.innerHTML = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = GRID_MAP[r][c];
      if (v === 1 /* ROAD */ || v === 3 /* DOOR */) {
        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("x", String(ox + c * cell));
        rect.setAttribute("y", String(oy + r * cell));
        rect.setAttribute("width", String(cell));
        rect.setAttribute("height", String(cell));
        rect.setAttribute("class", v === 3 ? "grid-road grid-door" : "grid-road");
        roadG.appendChild(rect);
      }
    }
  }

  // 3. 网格线
  const grid = document.createElementNS(NS, "g");
  grid.setAttribute("class", "grid-lines");
  for (let c = 0; c <= cols; c++) {
    const x = ox + c * cell;
    const ln = document.createElementNS(NS, "line");
    ln.setAttribute("x1", String(x));
    ln.setAttribute("y1", String(oy));
    ln.setAttribute("x2", String(x));
    ln.setAttribute("y2", String(oy + H));
    grid.appendChild(ln);
  }
  for (let r = 0; r <= rows; r++) {
    const y = oy + r * cell;
    const ln = document.createElementNS(NS, "line");
    ln.setAttribute("x1", String(ox));
    ln.setAttribute("y1", String(y));
    ln.setAttribute("x2", String(ox + W));
    ln.setAttribute("y2", String(y));
    grid.appendChild(ln);
  }
  ground.appendChild(grid);

  // 4. 6 个房间：围墙 + 门 + 房间内容 + 名字
  for (const loc of locations) {
    const def = ROOMS_DEF[loc.id];
    if (!def) continue;
    const x0 = ox + def.col0 * cell;
    const y0 = oy + def.row0 * cell;
    const w = (def.col1 - def.col0 + 1) * cell;
    const h = (def.row1 - def.row0 + 1) * cell;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "room-cell");
    g.setAttribute("transform", `translate(${x0},${y0})`);
    // 房间地（颜色比主草地深一点）
    const floor = document.createElementNS(NS, "rect");
    floor.setAttribute("x", "0");
    floor.setAttribute("y", "0");
    floor.setAttribute("width", String(w));
    floor.setAttribute("height", String(h));
    floor.setAttribute("class", "room-floor");
    g.appendChild(floor);
    // 围墙 + 门（沿矩形外圈的小方块，缺门位置）
    drawRoomWalls(g, def, cell);
    // 房间内容（按 loc.id）
    drawRoomContents(g, loc.id, w, h, cell);
    // 房间名字
    const label = document.createElementNS(NS, "text");
    label.setAttribute("x", String(w / 2));
    label.setAttribute("y", String(h - 8));
    label.setAttribute("class", "room-name");
    label.textContent = loc.name;
    g.appendChild(label);
    ground.appendChild(g);
  }

  // 4b. plaza（中央空地，简单喷泉）
  const plazaG = document.createElementNS(NS, "g");
  plazaG.setAttribute("class", "room-cell plaza");
  const [px, py] = gridToScreen(...PLAZA_CENTER);
  plazaG.setAttribute("transform", `translate(${px - cell / 2},${py - cell / 2})`);
  // 中央圆形地砖
  const pFloor = document.createElementNS(NS, "ellipse");
  pFloor.setAttribute("cx", String(cell / 2));
  pFloor.setAttribute("cy", String(cell / 2));
  pFloor.setAttribute("rx", String(cell / 2 - 4));
  pFloor.setAttribute("ry", String(cell / 2 - 4));
  pFloor.setAttribute("class", "plaza-floor");
  plazaG.appendChild(pFloor);
  drawPlazaDecor(plazaG, cell);
  // plaza 名字
  const plazaLabel = document.createElementNS(NS, "text");
  plazaLabel.setAttribute("x", String(cell / 2));
  plazaLabel.setAttribute("y", String(cell + 14));
  plazaLabel.setAttribute("class", "room-name");
  plazaLabel.textContent = "中央广场";
  plazaG.appendChild(plazaLabel);
  ground.appendChild(plazaG);

  // 5. 外圈灌木 + 木栅栏（绕地图外圈一圈）
  const decor = $("decor");
  decor.innerHTML = "";
  // 灌木外圈（栅格外）
  for (let c = -1; c <= cols; c++) {
    // 上下两排
    for (const r of [-1, rows]) {
      const [x, y] = gridToScreen(c, r);
      const bush = document.createElementNS(NS, "circle");
      bush.setAttribute("cx", String(x));
      bush.setAttribute("cy", String(y));
      bush.setAttribute("r", "14");
      bush.setAttribute("class", "outer-bush");
      decor.appendChild(bush);
    }
  }
  for (let r = 0; r < rows; r++) {
    // 左右两列
    for (const c of [-1, cols]) {
      const [x, y] = gridToScreen(c, r);
      const bush = document.createElementNS(NS, "circle");
      bush.setAttribute("cx", String(x));
      bush.setAttribute("cy", String(y));
      bush.setAttribute("r", "14");
      bush.setAttribute("class", "outer-bush");
      decor.appendChild(bush);
    }
  }
  // 角落填几个稍大的灌木
  for (const [c, r] of [[-1, -1], [cols, -1], [-1, rows], [cols, rows]]) {
    const [x, y] = gridToScreen(c, r);
    const big = document.createElementNS(NS, "circle");
    big.setAttribute("cx", String(x));
    big.setAttribute("cy", String(y));
    big.setAttribute("r", "20");
    big.setAttribute("class", "outer-bush big");
    decor.appendChild(big);
  }

  // 木栅栏边框
  const fence = document.createElementNS(NS, "rect");
  fence.setAttribute("x", String(ox - 4));
  fence.setAttribute("y", String(oy - 4));
  fence.setAttribute("width", String(W + 8));
  fence.setAttribute("height", String(H + 8));
  fence.setAttribute("class", "outer-fence");
  fence.setAttribute("fill", "none");
  decor.appendChild(fence);
}

loadMeta();
refresh();
setInterval(refresh, 2000);
