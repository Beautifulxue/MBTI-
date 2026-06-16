// MBTI 小镇前端：拉取后端状态，渲染地图、agent、事件流和详情面板。
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

// 每个 MBTI 对应一个颜色
const MBTI_COLORS = {
  INTJ: "#6c8cff", INTP: "#5ec8ff", ENTJ: "#9a7bff", ENTP: "#c77bff",
  INFJ: "#4ade80", INFP: "#2dd4bf", ENFJ: "#f6c453", ENFP: "#f59e0b",
  ISTJ: "#94a3b8", ISFJ: "#7dd3fc", ESTJ: "#fb7185", ESFJ: "#f472b6",
  ISTP: "#34d399", ISFP: "#fbbf24", ESTP: "#f97316", ESFP: "#ec4899",
};

let locations = [];
let agents = [];       // 最新一轮 agent 数据
let agentEls = {};     // agentId -> svg group 元素

// ---------- 初始化地图底图（地点 + 道路） ----------
function drawMap(state) {
  locations = state.locations;

  // 道路：广场与所有地点相连
  const roads = $("roads");
  roads.innerHTML = "";
  const plaza = locations.find((l) => l.id === "plaza");
  for (const loc of locations) {
    if (loc.id === "plaza") continue;
    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", plaza.x);
    line.setAttribute("y1", plaza.y);
    line.setAttribute("x2", loc.x);
    line.setAttribute("y2", loc.y);
    line.setAttribute("stroke", "#2c3160");
    line.setAttribute("stroke-width", "3");
    line.setAttribute("stroke-dasharray", "6 6");
    roads.appendChild(line);
  }

  // 地点
  const locG = $("locations");
  locG.innerHTML = "";
  for (const loc of locations) {
    const g = document.createElementNS(NS, "g");
    const circle = document.createElementNS(NS, "circle");
    circle.setAttribute("cx", loc.x);
    circle.setAttribute("cy", loc.y);
    circle.setAttribute("r", "34");
    circle.setAttribute("class", "loc-bg");
    g.appendChild(circle);

    const icon = document.createElementNS(NS, "text");
    icon.setAttribute("x", loc.x);
    icon.setAttribute("y", loc.y - 2);
    icon.setAttribute("class", "loc-icon");
    icon.textContent = loc.emoji;
    g.appendChild(icon);

    const label = document.createElementNS(NS, "text");
    label.setAttribute("x", loc.x);
    label.setAttribute("y", loc.y + 46);
    label.setAttribute("class", "loc-label");
    label.textContent = loc.name;
    g.appendChild(label);
    locG.appendChild(g);
  }
}

// ---------- 渲染 agents ----------
function renderAgents(state) {
  agents = state.agents;
  const g = $("agents");
  // 把同地点的 agent 围绕地点中心略微错开，避免重叠
  const byLoc = {};
  for (const a of agents) byLoc[a.location] = (byLoc[a.location] || []);
  for (const a of agents) byLoc[a.location].push(a);

  for (const a of agents) {
    const loc = locations.find((l) => l.id === a.location) || { x: 500, y: 300 };
    const sameLoc = byLoc[a.location];
    const idx = sameLoc.indexOf(a);
    const n = sameLoc.length;
    const angle = (idx / Math.max(n, 1)) * Math.PI * 2;
    const radius = n > 1 ? 22 : 0;
    const x = loc.x + Math.cos(angle) * radius;
    const y = loc.y + Math.sin(angle) * radius - 12;

    let grp = agentEls[a.id];
    if (!grp) {
      grp = document.createElementNS(NS, "g");
      grp.setAttribute("class", "agent-group");
      grp.onclick = () => showDetail(a.id);

      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("class", "agent-dot");
      dot.setAttribute("fill", MBTI_COLORS[a.mbti] || "#fff");
      grp.appendChild(dot);

      const mbti = document.createElementNS(NS, "text");
      mbti.setAttribute("class", "agent-mbti");
      mbti.setAttribute("dy", "3");
      mbti.textContent = a.mbti.slice(0, 2);
      grp.appendChild(mbti);

      const name = document.createElementNS(NS, "text");
      name.setAttribute("class", "agent-name");
      name.setAttribute("dy", "22");
      grp.appendChild(name);

      g.appendChild(grp);
      agentEls[a.id] = grp;
    }
    const dot = grp.querySelector(".agent-dot");
    const mbti = grp.querySelector(".agent-mbti");
    const name = grp.querySelector(".agent-name");
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
    mbti.setAttribute("x", x);
    mbti.setAttribute("y", y);
    name.setAttribute("x", x);
    name.setAttribute("y", y);
    name.textContent = a.name;
  }
}

// ---------- 详情面板 ----------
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
  const mem = $("dMemory");
  mem.innerHTML = "";
  const items = [...a.memory].reverse();
  for (const m of items) {
    const li = document.createElement("li");
    li.textContent = `[t=${m.time}] ${m.kind}：${m.content}`;
    mem.appendChild(li);
  }
}
function closeDetail() {
  $("detailPanel").classList.add("hidden");
}
window.closeDetail = closeDetail;

// ---------- 事件流 ----------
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
    let inner = `<span class="t">t=${ev.time}</span>`;
    if (ev.kind === "system") {
      inner += `<span class="ev-system">${ev.content}</span>`;
    } else if (ev.kind === "move") {
      inner += `<span class="who">${ev.agent}</span> <span class="ev-move">${ev.content}</span>`;
    } else if (ev.kind === "speak") {
      inner += `<span class="who">${ev.agent}</span> <span class="to">→${ev.to}</span>: <span class="ev-speak">"${ev.content}"</span>`;
    } else {
      inner += `<span class="who">${ev.agent}</span> <span class="ev-do">${ev.content}</span>`;
    }
    li.innerHTML = inner;
    ul.appendChild(li);
  }
  if (added) {
    // 限制 DOM 节点数量
    while (ul.children.length > 200) ul.removeChild(ul.firstChild);
    ul.scrollTop = ul.scrollHeight;
  }
}

// ---------- 轮询 ----------
async function refresh() {
  try {
    const [st, ev] = await Promise.all([
      fetch("/api/state").then((r) => r.json()),
      fetch("/api/events?n=50").then((r) => r.json()),
    ]);
    if (locations.length === 0) drawMap(st);
    renderAgents(st);
    renderEvents(ev);
    $("tickInfo").textContent = `时间：t=${st.time}`;
    $("statusDot").style.background = "#4ade80";
  } catch (e) {
    console.error(e);
    $("statusDot").style.background = "#f87171";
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
setInterval(refresh, 2500);
