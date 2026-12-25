// Sample data and small SVG chart helpers shared by the three mockups.
// Today in the mockups: Sunday 20 December 2026.

const C = {
  sea: "#06D6A0", seaText: "#047857", mari: "#FFC145", mariText: "#8A5A00",
  coral: "#F78C6B", cer: "#118AB2", rasp: "#EF476F", ink: "#073B4C",
  mist: "#CDD8DB", bg: "#F0F4F5",
};

const DATA = {
  me: { name: "Laura", initials: "LG", color: C.mari },
  members: [
    { name: "Marc", initials: "MM", color: C.sea },
    { name: "Laura", initials: "LG", color: C.mari },
    { name: "Pau", initials: "PM", color: C.coral },
    { name: "Nina", initials: "NM", color: C.cer },
  ],
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  costFinished: [0, 0, 420, 0, 2120, 0, 0, 3200, 640, 0, 12130, 380],
  projectsFinished: [0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1],
  kpis: {
    openCount: 14, openBudget: 41950,
    underWaySpent: 18320, underWayBudget: 21600,
    overCount: 3, overBy: 1240,
    overdueChores: 4, overdueFollowUps: 3,
  },
  stages: [
    { name: "Idea", color: C.sea, text: C.ink, count: 4, budget: 6300, actual: 0 },
    { name: "Quoted", color: C.mari, text: C.ink, count: 3, budget: 9850, actual: 0 },
    { name: "Planned", color: C.coral, text: C.ink, count: 3, budget: 4200, actual: 660 },
    { name: "In progress", color: C.cer, text: "#fff", count: 4, budget: 21600, actual: 18320 },
    { name: "Done", color: C.ink, text: "#fff", count: 6, budget: 18490, actual: 18890 },
    { name: "Dropped", color: C.mist, text: C.ink, count: 2, budget: 15500, actual: 0 },
  ],
  cards: {
    "Idea": [
      { name: "Garden shed", provider: "", owner: 0, budget: 2500, actual: 0, date: "Apr 2027" },
      { name: "Loft insulation", provider: "Costa Building", owner: 0, budget: 1800, actual: 0, date: "Mar 2027" },
      { name: "Kids' room shelves", provider: "", owner: 2, budget: 1400, actual: 0, date: "Feb 2027" },
      { name: "Repaint hallway", provider: "", owner: 1, budget: 600, actual: 0, date: "" },
    ],
    "Quoted": [
      { name: "New boiler", provider: "Heating Pro", owner: 0, budget: 4200, actual: 0, date: "15 Jan" },
      { name: "Bathroom tiles", provider: "Costa Building", owner: 1, budget: 4500, actual: 0, date: "28 Feb" },
      { name: "Fence repair", provider: "GreenLeaf Gardens", owner: 0, budget: 1150, actual: 0, date: "20 Jan" },
    ],
    "Planned": [
      { name: "Gutter cleaning", provider: "Roofs & Co", owner: 0, budget: 250, actual: 660, date: "10 Dec", late: true, over: true },
      { name: "Replace kitchen tap", provider: "Aigua Plumbing", owner: 1, budget: 180, actual: 0, date: "8 Jan" },
      { name: "Window seals", provider: "", owner: 1, budget: 3770, actual: 0, date: "12 Mar" },
    ],
    "In progress": [
      { name: "Kitchen renovation", provider: "Costa Building", owner: 1, budget: 15000, actual: 11240, date: "30 Jan" },
      { name: "Rewire upstairs", provider: "Volt Electric", owner: 0, budget: 4200, actual: 4650, date: "14 Dec", late: true, over: true },
      { name: "Garden irrigation", provider: "GreenLeaf Gardens", owner: 3, budget: 1600, actual: 1980, date: "10 Jan", over: true },
      { name: "Living room paint", provider: "", owner: 2, budget: 800, actual: 450, date: "3 Jan" },
    ],
    "Done": [
      { name: "Bike shed", provider: "", owner: 2, budget: 400, actual: 380, date: "12 Dec" },
      { name: "Bathroom leak", provider: "Aigua Plumbing", owner: 0, budget: 11500, actual: 12130, date: "21 Nov", over: true },
      { name: "Bedroom carpet", provider: "", owner: 1, budget: 700, actual: 640, date: "18 Sep" },
    ],
    "Dropped": [
      { name: "Hot tub", provider: "", owner: 0, budget: 6000, actual: 0, date: "" },
      { name: "Solar panels", provider: "SunHome", owner: 1, budget: 9500, actual: 0, date: "" },
    ],
  },
  chores: [ // this week, per member: on time, late, overdue
    { member: 0, onTime: 9, late: 2, overdue: 1 },
    { member: 1, onTime: 11, late: 1, overdue: 0 },
    { member: 2, onTime: 6, late: 3, overdue: 2 },
    { member: 3, onTime: 7, late: 1, overdue: 1 },
  ],
  followUps: [
    { text: "Book the gutter clean", about: "Gutter cleaning", who: 0, when: "6 days overdue", overdue: true },
    { text: "Call Heating Pro about the boiler quote", about: "New boiler", who: 0, when: "3 days overdue", overdue: true },
    { text: "Chase tile samples", about: "Joana Costa", who: 1, when: "1 day overdue", overdue: true },
    { text: "Confirm electrician for Tuesday", about: "Rewire upstairs", who: 1, when: "Tomorrow" },
    { text: "Pick paint colours", about: "Living room paint", who: 3, when: "In 2 days" },
    { text: "Send deposit for tap", about: "Aigua Plumbing", who: 1, when: "In 4 days" },
  ],
  overBudget: [
    { name: "Rewire upstairs", by: 450 },
    { name: "Gutter cleaning", by: 410 },
    { name: "Garden irrigation", by: 380 },
  ],
  activity: [
    { who: 1, text: "Moved Kitchen renovation from Planned to In progress", when: "2 h ago", kind: "stage" },
    { who: 2, text: "Ticked Take the bins out", when: "3 h ago", kind: "chore" },
    { who: 0, text: "Called Volt Electric about the extra sockets", when: "Yesterday", kind: "call" },
    { who: 3, text: "Ticked Feed the cat", when: "Yesterday", kind: "chore" },
    { who: 1, text: "Emailed Costa Building the tile choice", when: "Yesterday", kind: "email" },
    { who: 0, text: "Noted the boiler quote is €4,200 fitted", when: "2 days ago", kind: "note" },
  ],
};

const eur = (n) => "€" + Math.round(n).toLocaleString("en-IE");
const eurK = (n) => n >= 1000 ? "€" + (n / 1000).toFixed(n % 1000 ? 1 : 0) + "k" : "€" + n;

function avatar(i, size = 28) {
  const m = DATA.members[i];
  const fg = m.color === C.cer ? "#fff" : C.ink;
  return `<span class="av" style="width:${size}px;height:${size}px;background:${m.color};color:${fg};font-size:${Math.round(size * 0.38)}px">${m.initials}</span>`;
}

function axis(max, steps = 4) {
  const raw = max / steps;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const nice = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((v) => v >= raw);
  return Array.from({ length: steps + 1 }, (_, i) => i * nice);
}

// Line chart with soft fill. opts: {w,h,color,money,grid}
function lineChart(values, labels, o) {
  const { w, h, color } = o;
  const pl = 52, pr = 16, pt = 20, pb = 28;
  const ticks = axis(Math.max(...values));
  const top = ticks[ticks.length - 1];
  const x = (i) => pl + (i * (w - pl - pr)) / (values.length - 1);
  const y = (v) => pt + (1 - v / top) * (h - pt - pb);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = line + ` L ${x(values.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  const id = "g" + Math.random().toString(36).slice(2, 7);
  const maxI = values.indexOf(Math.max(...values));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map((t) => `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="${o.grid || "#E3EAEC"}"/><text x="${pl - 8}" y="${y(t) + 4}" text-anchor="end" class="tick">${eurK(t)}</text>`).join("")}
    ${labels.map((l, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="tick">${l}</text>`).join("")}
    <path d="${area}" fill="url(#${id})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === maxI ? 5 : 3}" fill="#fff" stroke="${color}" stroke-width="2"/>`).join("")}
    <text x="${pts[maxI][0] - 10}" y="${pts[maxI][1] - 4}" text-anchor="end" class="dl">${eur(values[maxI])}</text>
  </svg>`;
}

// Vertical bar chart. opts: {w,h,color}
function barChart(values, labels, o) {
  const { w, h, color } = o;
  const pl = 28, pr = 8, pt = 18, pb = 28;
  const top = Math.max(2, Math.max(...values));
  const bw = (w - pl - pr) / values.length;
  const y = (v) => pt + (1 - v / top) * (h - pt - pb);
  const ticks = Array.from({ length: top + 1 }, (_, i) => i);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${ticks.map((t) => `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="${o.grid || "#E3EAEC"}"/><text x="${pl - 8}" y="${y(t) + 4}" text-anchor="end" class="tick">${t}</text>`).join("")}
    ${values.map((v, i) => {
      const bx = pl + i * bw + bw * 0.22, bwid = bw * 0.56;
      return (v ? `<rect x="${bx}" y="${y(v)}" width="${bwid}" height="${y(0) - y(v)}" rx="5" fill="${color}"/><text x="${bx + bwid / 2}" y="${y(v) - 5}" text-anchor="middle" class="dl">${v}</text>` : "") +
        `<text x="${bx + bwid / 2}" y="${h - 8}" text-anchor="middle" class="tick">${labels[i]}</text>`;
    }).join("")}
  </svg>`;
}

// Stacked horizontal bars for chores this week.
function choreBars(o = {}) {
  const max = Math.max(...DATA.chores.map((c) => c.onTime + c.late + c.overdue));
  const seg = (n, col, fg) => n ? `<span style="flex:${n};background:${col};color:${fg}">${n}</span>` : "";
  return `<div class="chorebars">${DATA.chores.map((c) => {
    const t = c.onTime + c.late + c.overdue;
    return `<div class="cb-row">${avatar(c.member, 26)}<span class="cb-name">${DATA.members[c.member].name}</span>
      <div class="cb-track"><div class="cb-bar" style="width:${(t / max) * 100}%">${seg(c.onTime, C.sea, C.ink)}${seg(c.late, C.mari, C.ink)}${seg(c.overdue, C.rasp, "#fff")}</div></div></div>`;
  }).join("")}
  <div class="legend"><i style="background:${C.sea}"></i>On time <i style="background:${C.mari}"></i>Late <i style="background:${C.rasp}"></i>Still overdue</div></div>`;
}

const ICON = {
  note: '<path d="M5 4h10l4 4v12H5z M14 4v5h5" />',
  call: '<path d="M6 4h3l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 6a2 2 0 0 1 2-2z" />',
  email: '<path d="M4 6h16v12H4z M4 7l8 6 8-6" />',
  stage: '<path d="M5 12h12 M13 7l5 5-5 5" />',
  chore: '<path d="M5 12l4 4 10-10" />',
};
const icon = (k, col = "currentColor") => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

const NAV = [
  ["My day", '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/><circle cx="12" cy="12" r="4"/>'],
  ["Dashboard", '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'],
  ["Chores", '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>'],
  ["Projects", '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
  ["Pipeline", '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>'],
  ["Providers", '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/>'],
  ["People", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>'],
];
const navIcon = (i) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${NAV[i][1]}</svg>`;
