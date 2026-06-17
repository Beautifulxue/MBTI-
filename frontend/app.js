/* ============================================================
   MBTI 小镇前端 — 宫崎骏手绘风
   拉取后端状态，渲染地图、agent、事件流、详情面板。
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

// 每个 MBTI 一个 emoji，作为"小人头像"
const MBTI_EMOJI = {
  INTJ: "♟️", INTP: "🔭", ENTJ: "👑", ENTP: "💡",
  INFJ: "🌙", INFP: "🌸", ENFJ: "🤝", ENFP: "🎈",
  ISTJ: "📋", ISFJ: "🧶", ESTJ: "📢", ESFJ: "🍰",
  ISTP: "🔧", ISFP: "🎨", ESTP: "⚡", ESFP: "🎉",
};

// 16 个 MBTI 的小人物参数（统一骨架 + 差异化）
// hair: short / long / bun / curly / cap
// mouth: smile / neutral / smirk / open
// pantColor: 裤子颜色（深色系，整体协调）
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

// 公共常量
const SKIN = "#f5d5b8";     // 统一肤色（暖米）
const HAIR = "#3a2a1a";     // 默认发色
const CAP_COLOR = "#6b3a1f"; // 帽子色（深棕）
const INK = "#2a1f14";       // 描边色（深棕）
const PANT = "#5a4030";      // 默认裤子色（深棕）

// ---- 发型 SVG path（在头部坐标系内，头部中心 (0,-22)，半径 7） ----
function hairPath(style) {
  switch (style) {
    case "long":  // 长发垂到肩
      return "M-9,-26 Q-12,-19 -10,-12 L-7,-12 Q-8,-19 -7,-26 Z " +
             "M9,-26 Q12,-19 10,-12 L7,-12 Q8,-19 7,-26 Z " +
             "M-9,-27 Q0,-32 9,-27 Q9,-29 0,-30 Q-9,-29 -9,-27 Z";
    case "bun":   // 头顶发髻
      return "M-8,-27 Q0,-32 8,-27 Q8,-29 0,-30 Q-8,-29 -8,-27 Z " +
             "M0,-32 Q-3,-35 0,-36 Q3,-35 0,-32 Z";
    case "curly": // 卷发（小球堆）
      return "M-8,-26 Q-9,-30 -5,-30 Q-3,-32 0,-30 Q3,-32 5,-30 Q9,-30 8,-26 " +
             "M-6,-30 Q-7,-32 -5,-30 M5,-30 Q7,-32 6,-30";
    case "cap":   // 帽子（鸭舌帽）
      return "M-9,-24 L9,-24 L9,-22 L-9,-22 Z " +  // 帽檐
             "M-7,-29 Q-7,-26 0,-26 Q7,-26 7,-29 Z"; // 帽顶
    case "short": // 短发
    default:
      return "M-8,-27 Q0,-31 8,-27 Q8,-29 0,-30 Q-8,-29 -8,-27 Z";
  }
}

// ---- 嘴 path ----
function mouthPath(style) {
  switch (style) {
    case "smile":   return "M-2,-16 Q0,-14 2,-16";
    case "smirk":   return "M-2,-16 Q1,-15 2,-17";
    case "open":    return "M-1.5,-16 Q0,-13.5 1.5,-16 Z";
    case "neutral":
    default:        return "M-2,-15.5 L2,-15.5";
  }
}

// ---- 画一个手绘小人物，返回一个 <g class="agent-char-g"> ----
function buildCharacter(mbti) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "agent-char-g");

  // 脚下阴影（椭圆）
  const shadow = document.createElementNS(NS, "ellipse");
  shadow.setAttribute("cx", "0");
  shadow.setAttribute("cy", "2");
  shadow.setAttribute("rx", "12");
  shadow.setAttribute("ry", "3");
  shadow.setAttribute("class", "char-shadow");
  g.appendChild(shadow);

  // 身体（衣服 rect）
  const clothColor = MBTI_COLORS[mbti] || "#888";
  const body = document.createElementNS(NS, "path");
  body.setAttribute("d", "M-7,-10 L-7,-3 L-9,-1 L-9,1 L9,1 L9,-1 L7,-3 L7,-10 Z");
  body.setAttribute("fill", clothColor);
  body.setAttribute("stroke", INK);
  body.setAttribute("stroke-width", "1.2");
  body.setAttribute("stroke-linejoin", "round");
  body.setAttribute("class", "char-body");
  g.appendChild(body);

  // 裤子
  const profile = CHARACTER_PROFILES[mbti] || {};
  const pant = document.createElementNS(NS, "path");
  pant.setAttribute("d", "M-9,1 L-3.5,1 L-3.5,2 L-9,2 Z M3.5,1 L9,1 L9,2 L3.5,2 Z");
  pant.setAttribute("fill", profile.pantColor || PANT);
  pant.setAttribute("stroke", INK);
  pant.setAttribute("stroke-width", "1");
  g.appendChild(pant);

  // 左臂（垂下）
  const armL = document.createElementNS(NS, "line");
  armL.setAttribute("x1", "-7"); armL.setAttribute("y1", "-9");
  armL.setAttribute("x2", "-9"); armL.setAttribute("y2", "-3");
  armL.setAttribute("stroke", clothColor);
  armL.setAttribute("stroke-width", "3.5");
  armL.setAttribute("stroke-linecap", "round");
  g.appendChild(armL);

  // 右臂（抬起握道具，伸到头部右上方）
  const armR = document.createElementNS(NS, "line");
  armR.setAttribute("x1", "7"); armR.setAttribute("y1", "-9");
  armR.setAttribute("x2", "13"); armR.setAttribute("y2", "-19");
  armR.setAttribute("stroke", clothColor);
  armR.setAttribute("stroke-width", "3.5");
  armR.setAttribute("stroke-linecap", "round");
  g.appendChild(armR);

  // 手（右）
  const handR = document.createElementNS(NS, "circle");
  handR.setAttribute("cx", "13");
  handR.setAttribute("cy", "-19");
  handR.setAttribute("r", "2");
  handR.setAttribute("fill", SKIN);
  handR.setAttribute("stroke", INK);
  handR.setAttribute("stroke-width", "0.8");
  g.appendChild(handR);

  // 头
  const head = document.createElementNS(NS, "circle");
  head.setAttribute("cx", "0");
  head.setAttribute("cy", "-22");
  head.setAttribute("r", "8");
  head.setAttribute("fill", SKIN);
  head.setAttribute("stroke", INK);
  head.setAttribute("stroke-width", "1.2");
  g.appendChild(head);

  // 头发 / 帽子（在头上）
  const hair = document.createElementNS(NS, "path");
  hair.setAttribute("d", hairPath(profile.hair));
  hair.setAttribute("fill", profile.hair === "cap" ? CAP_COLOR : HAIR);
  hair.setAttribute("stroke", INK);
  hair.setAttribute("stroke-width", "0.8");
  hair.setAttribute("stroke-linejoin", "round");
  g.appendChild(hair);

  // 眼睛
  for (const ex of [-2.5, 2.5]) {
    const eye = document.createElementNS(NS, "circle");
    eye.setAttribute("cx", String(ex));
    eye.setAttribute("cy", "-22");
    eye.setAttribute("r", "0.9");
    eye.setAttribute("fill", INK);
    g.appendChild(eye);
  }

  // 嘴
  const mouth = document.createElementNS(NS, "path");
  mouth.setAttribute("d", mouthPath(profile.mouth));
  mouth.setAttribute("fill", profile.mouth === "open" ? "#5a2a2a" : "none");
  mouth.setAttribute("stroke", INK);
  mouth.setAttribute("stroke-width", "0.8");
  mouth.setAttribute("stroke-linecap", "round");
  g.appendChild(mouth);

  // 道具（emoji 在右手位置）
  if (profile.prop) {
    const prop = document.createElementNS(NS, "text");
    prop.setAttribute("x", "15");
    prop.setAttribute("y", "-23");
    prop.setAttribute("class", "agent-prop");
    prop.setAttribute("text-anchor", "middle");
    prop.textContent = profile.prop;
    g.appendChild(prop);
  }

  return g;
}

// 地点建筑物配色（顶/墙/门）
const LOC_THEME = {
  cafe:    { roof: "#c75a3a", wall: "#e8c98a", door: "#6b3a1f" },
  plaza:   { roof: "#c4a978", wall: "#d4be8e", door: "#8a6a3a" },
  library: { roof: "#5b7a8a", wall: "#a8b8c4", door: "#3a4a5a" },
  park:    { roof: "#6b8e4e", wall: "#9bb87b", door: "#5a3a1f" },
  gym:     { roof: "#d68a3a", wall: "#e8c098", door: "#6b3a1f" },
  home:    { roof: "#8a5a3a", wall: "#d4a878", door: "#5a2a1a" },
};

let locations = [];
let agents = [];
let agentEls = {};
let agentTrails = {};      // {id: [{x,y,age}, ...]}
const TRAIL_MAX_AGE = 6;    // 拖尾保留多少帧
const selectedAgentId = null;

// ============================================================
//  远山、太阳、云
// ============================================================
function drawSkyline() {
  const g = $("skyline");
  g.innerHTML = "";

  // 远山 1（靠后、更淡）
  const m2 = document.createElementNS(NS, "path");
  m2.setAttribute("class", "skyline-mountain-2");
  m2.setAttribute("d", "M0,260 L120,180 L220,220 L320,160 L440,210 L560,150 L680,200 L800,170 L900,210 L1000,180 L1000,260 Z");
  g.appendChild(m2);

  // 远山 2（靠前、更深）
  const m1 = document.createElementNS(NS, "path");
  m1.setAttribute("class", "skyline-mountains");
  m1.setAttribute("d", "M0,300 L80,240 L180,280 L280,220 L400,270 L520,210 L640,260 L760,220 L880,270 L1000,230 L1000,300 Z");
  g.appendChild(m1);

  // 太阳
  const sun = document.createElementNS(NS, "circle");
  sun.setAttribute("cx", "820");
  sun.setAttribute("cy", "120");
  sun.setAttribute("r", "38");
  sun.setAttribute("class", "skyline-sun");
  g.appendChild(sun);

  // 3 朵云（带 SMIL 飘动动画）
  const clouds = [
    { x: 150, y: 90, scale: 1.0, dur: 60 },
    { x: 420, y: 60, scale: 0.7, dur: 80 },
    { x: 650, y: 110, scale: 1.2, dur: 50 },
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
//  地点小房子（按 type 画不同图形）
// ============================================================
function buildLocation(loc) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "loc-group");
  g.setAttribute("transform", `translate(${loc.x},${loc.y})`);

  const theme = LOC_THEME[loc.id] || LOC_THEME.plaza;

  // 广场是"地面"不是建筑
  if (loc.id === "plaza") {
    const ground = document.createElementNS(NS, "ellipse");
    ground.setAttribute("cx", "0");
    ground.setAttribute("cy", "5");
    ground.setAttribute("rx", "55");
    ground.setAttribute("ry", "32");
    ground.setAttribute("class", "plaza-ground");
    g.appendChild(ground);
    // 中心加喷泉小圆
    const fountain = document.createElementNS(NS, "circle");
    fountain.setAttribute("cx", "0");
    fountain.setAttribute("cy", "5");
    fountain.setAttribute("r", "12");
    fountain.setAttribute("fill", "#8aafc4");
    fountain.setAttribute("stroke", "#5a7a8a");
    fountain.setAttribute("stroke-width", "1.5");
    g.appendChild(fountain);
  } else if (loc.id === "park") {
    // 大树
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
    // 小红花
    for (const [fx, fy] of [[-14, -16], [12, -18], [-4, 4]]) {
      const f = document.createElementNS(NS, "circle");
      f.setAttribute("cx", String(fx)); f.setAttribute("cy", String(fy));
      f.setAttribute("r", "3");
      f.setAttribute("fill", "#d77a61");
      f.setAttribute("class", "loc-flower");
      g.appendChild(f);
    }
  } else if (loc.id === "library") {
    // 大本书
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
    // 三条横线像书页
    for (let i = 0; i < 3; i++) {
      const line = document.createElementNS(NS, "line");
      line.setAttribute("x1", "2"); line.setAttribute("y1", String(-6 + i * 7));
      line.setAttribute("x2", "16"); line.setAttribute("y2", String(-6 + i * 7));
      line.setAttribute("stroke", "#3a4a5a");
      line.setAttribute("stroke-width", "1");
      g.appendChild(line);
    }
  } else if (loc.id === "gym") {
    // 杠铃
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
    // 默认小屋：咖啡馆 / 家
    // 墙体
    const wall = document.createElementNS(NS, "rect");
    wall.setAttribute("x", "-22"); wall.setAttribute("y", "0");
    wall.setAttribute("width", "44"); wall.setAttribute("height", "26");
    wall.setAttribute("fill", theme.wall);
    wall.setAttribute("class", "loc-wall");
    g.appendChild(wall);
    // 屋顶（三角形 path）
    const roof = document.createElementNS(NS, "path");
    roof.setAttribute("d", "M-26,0 L0,-22 L26,0 Z");
    roof.setAttribute("fill", theme.roof);
    roof.setAttribute("class", "loc-roof");
    g.appendChild(roof);
    // 门
    const door = document.createElementNS(NS, "rect");
    door.setAttribute("x", "-5"); door.setAttribute("y", "12");
    door.setAttribute("width", "10"); door.setAttribute("height", "14");
    door.setAttribute("fill", theme.door);
    door.setAttribute("class", "loc-door");
    g.appendChild(door);
    // 窗
    for (const wx of [-15, 8]) {
      const wnd = document.createElementNS(NS, "rect");
      wnd.setAttribute("x", String(wx)); wnd.setAttribute("y", "5");
      wnd.setAttribute("width", "7"); wnd.setAttribute("height", "7");
      wnd.setAttribute("class", "loc-window");
      g.appendChild(wnd);
    }
    // 烟囱
    if (loc.id === "home") {
      const chim = document.createElementNS(NS, "rect");
      chim.setAttribute("x", "10"); chim.setAttribute("y", "-18");
      chim.setAttribute("width", "6"); chim.setAttribute("height", "8");
      chim.setAttribute("class", "loc-chimney");
      g.appendChild(chim);
      // 烟
      const smoke = document.createElementNS(NS, "circle");
      smoke.setAttribute("cx", "13"); smoke.setAttribute("cy", "-24");
      smoke.setAttribute("r", "4");
      smoke.setAttribute("fill", "rgba(255,255,255,0.7)");
      g.appendChild(smoke);
    }
  }

  // 名称
  const label = document.createElementNS(NS, "text");
  label.setAttribute("x", "0");
  label.setAttribute("y", "48");
  label.setAttribute("class", "loc-name");
  label.textContent = loc.name;
  g.appendChild(label);

  return g;
}

function drawMap(state) {
  locations = state.locations;
  drawSkyline();

  // 道路：从广场出发到每个其他地点，用 Q 曲线让路有点弯曲
  const roads = $("roads");
  roads.innerHTML = "";
  const plaza = locations.find((l) => l.id === "plaza");
  for (const loc of locations) {
    if (loc.id === "plaza") continue;
    const midX = (plaza.x + loc.x) / 2 + (Math.random() - 0.5) * 30;
    const midY = (plaza.y + loc.y) / 2 + (Math.random() - 0.5) * 30;
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M${plaza.x},${plaza.y} Q${midX},${midY} ${loc.x},${loc.y}`);
    path.setAttribute("class", "road road-anim");
    roads.appendChild(path);
  }

  // 地点
  const locG = $("locations");
  locG.innerHTML = "";
  for (const loc of locations) {
    locG.appendChild(buildLocation(loc));
  }
}

// ============================================================
//  道路一次性绘制（无随机抖动）
// ============================================================
const _roadSeeds = [
  { mx: 0,   my: -20 },
  { mx: 15,  my: 10  },
  { mx: -10, my: 18  },
  { mx: 20,  my: -15 },
  { mx: -15, my: -8  },
];
function drawMapFinal(state) {
  locations = state.locations;
  drawSkyline();

  const roads = $("roads");
  roads.innerHTML = "";
  const plaza = locations.find((l) => l.id === "plaza");
  let si = 0;
  for (const loc of locations) {
    if (loc.id === "plaza") continue;
    const s = _roadSeeds[si % _roadSeeds.length];
    si++;
    const midX = (plaza.x + loc.x) / 2 + s.mx;
    const midY = (plaza.y + loc.y) / 2 + s.my;
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M${plaza.x},${plaza.y} Q${midX},${midY} ${loc.x},${loc.y}`);
    path.setAttribute("class", "road road-anim");
    roads.appendChild(path);
  }

  const locG = $("locations");
  locG.innerHTML = "";
  for (const loc of locations) {
    locG.appendChild(buildLocation(loc));
  }
}

// 替换原 drawMap 使用稳定版
window.drawMap = drawMapFinal;

// ============================================================
//  拖尾轨迹
// ============================================================
function pushTrail(id, x, y) {
  if (!agentTrails[id]) agentTrails[id] = [];
  const trail = agentTrails[id];
  // 如果位置没变就不 push
  if (trail.length && trail[trail.length - 1].x === x && trail[trail.length - 1].y === y) return;
  trail.push({ x, y, age: 0 });
  // 老位置 age++，超龄淘汰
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
      const k = 1 - t.age / TRAIL_MAX_AGE;  // 越老越透明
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
//  渲染 agents
// ============================================================
function renderAgents(state) {
  agents = state.agents;
  const g = $("agents");
  // 同地点错开（小人比圆点大，增大半径）
  const byLoc = {};
  for (const a of agents) byLoc[a.location] = (byLoc[a.location] || []);
  for (const a of agents) byLoc[a.location].push(a);

  const positions = {};

  for (const a of agents) {
    const loc = locations.find((l) => l.id === a.location) || { x: 500, y: 300 };
    const sameLoc = byLoc[a.location];
    const idx = sameLoc.indexOf(a);
    const n = sameLoc.length;
    const angle = (idx / Math.max(n, 1)) * Math.PI * 2;
    const radius = n > 1 ? 34 : 0;
    const x = loc.x + Math.cos(angle) * radius;
    const y = loc.y + Math.sin(angle) * radius - 8;
    positions[a.id] = { x, y };
    pushTrail(a.id, x, y);

    let grp = agentEls[a.id];
    if (!grp) {
      // 外层 group：负责点击 + transform 定位
      grp = document.createElementNS(NS, "g");
      grp.setAttribute("class", "agent-group");
      grp.setAttribute("data-id", String(a.id));
      grp.onclick = () => showDetail(a.id);

      // 内层：小人物骨架
      const charG = buildCharacter(a.mbti);
      charG.setAttribute("class", "agent-char-g char-" + a.mbti);
      grp.appendChild(charG);

      // 名字（在脚下下方）
      const name = document.createElementNS(NS, "text");
      name.setAttribute("class", "agent-name");
      name.setAttribute("dy", "18");
      name.textContent = a.name;
      grp.appendChild(name);

      g.appendChild(grp);
      agentEls[a.id] = grp;
    }
    // 移动：整个 group 用 transform 定位
    grp.setAttribute("transform", `translate(${x},${y})`);
  }

  drawTrails(positions);
  drawRelLinks(positions);
}

// ============================================================
//  关系连线：贝塞尔曲线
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
        // 贝塞尔：两端中点偏移，形成微弧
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
//  详情面板：MBTI 雷达图
// ============================================================
function renderRadar(mbti) {
  const svg = $("dRadar");
  svg.innerHTML = "";
  if (!mbti || mbti.length !== 4) return;
  // 5 维：外向性、直觉性、思考性、判断性、表达性
  const dims = [
    { name: "外向", value: mbti[0] === "E" ? 1 : 0 },
    { name: "直觉", value: mbti[1] === "N" ? 1 : 0 },
    { name: "思考", value: mbti[2] === "T" ? 1 : 0 },
    { name: "判断", value: mbti[3] === "J" ? 1 : 0 },
    { name: "表达", value: (mbti[0] === "E" || mbti[1] === "F" || mbti === "ENFP" || mbti === "ESFP") ? 0.85 : 0.3 },
  ];
  const cx = 100, cy = 100, R = 60;
  const N = dims.length;
  // 网格（3 圈）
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
  // 轴线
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
  // 数据多边形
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
  // 圆点
  for (const d of dataDots) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", d.x); dot.setAttribute("cy", d.y);
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "radar-dot");
    svg.appendChild(dot);
  }
  // 标签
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

  // 关系列表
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
  // 记忆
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
//  事件流：气泡化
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
  // do
  return `<div class="line-row">${t}<span class="line-icon">✿</span><span class="who">${ev.agent}</span> <span class="line-text do">${ev.content}</span></div>`;
}

// ============================================================
//  轮询
// ============================================================
async function refresh() {
  try {
    const [st, ev] = await Promise.all([
      fetch("/api/state").then((r) => r.json()),
      fetch("/api/events?n=50").then((r) => r.json()),
    ]);
    if (locations.length === 0) drawMap(st);
    renderAgents(st);
    renderEvents(ev);
    $("tickInfo").textContent = `t=${st.time}`;
    $("statusDot").style.background = "var(--green)";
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

loadMeta();
refresh();
setInterval(refresh, 2000);
