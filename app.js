// Dinachari: one app for the whole day. Learn -> Build -> Showcase, plus job hunting.
// All progress is stored in localStorage on this device. Use Settings -> Export to back up.

const KEY = "dinachari-v1";
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- dates ----------
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (key, n) => { const d = new Date(key + "T00:00:00"); d.setDate(d.getDate() + n); return dayKey(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
const isWeekend = (key) => [0, 6].includes(new Date(key + "T00:00:00").getDay());
const niceDate = (key) => new Date(key + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

// ---------- state ----------
function blankState() {
  return { settings: structuredClone(DEFAULT_SETTINGS), days: {}, modules: {}, projects: {}, jobs: [], naukriUpdated: null };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.settings) return { ...blankState(), ...s, settings: { ...DEFAULT_SETTINGS, ...s.settings } };
  } catch (e) { /* storage unavailable or corrupt: start fresh */ }
  return blankState();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Could not save on this device"); } }

const TODAY = () => dayKey();
function day(key = TODAY()) {
  if (!S.days[key]) S.days[key] = { sleep: "", wake: "", energy: 0, plan: null, habits: {}, focus: 0, review: { learned: "", built: "", stuck: "" } };
  return S.days[key];
}

// ---------- modules and reviews ----------
const MOD_ID = (trackId, i) => `${trackId}-${i}`;
function allModules() {
  return TRACKS.flatMap((t) => t.modules.map(([name, mins], i) => ({ id: MOD_ID(t.id, i), track: t, name, mins })));
}
const modState = (id) => S.modules[id] || (S.modules[id] = { status: "todo", doneOn: null, reviews: 0, notes: "" });
function nextReviewDate(m) {
  if (m.status !== "done" || !m.doneOn || m.reviews >= REVIEW_DAYS.length) return null;
  return addDays(m.doneOn, REVIEW_DAYS[m.reviews]);
}
function reviewsDue(key = TODAY()) {
  return allModules().filter((mod) => { const d = nextReviewDate(modState(mod.id)); return d && d <= key; });
}
function trackProgress(t) {
  const done = t.modules.filter((_, i) => modState(MOD_ID(t.id, i)).status === "done").length;
  return { done, total: t.modules.length, pct: Math.round((done / t.modules.length) * 100) };
}
function nextModule(t) {
  const i = t.modules.findIndex((_, i) => modState(MOD_ID(t.id, i)).status !== "done");
  return i < 0 ? null : { id: MOD_ID(t.id, i), track: t, name: t.modules[i][0], mins: t.modules[i][1] };
}

// ---------- daily plan: fills your available hours, never more ----------
function buildPlan(key = TODAY()) {
  const budget = Math.round((isWeekend(key) ? S.settings.hours.weekend : S.settings.hours.weekday) * 60);
  const items = [];
  let used = 0;
  const add = (it) => { if (used + it.mins <= budget || items.length === 0) { items.push({ done: false, ...it }); used += it.mins; return true; } return false; };

  reviewsDue(key).slice(0, 2).forEach((m) => add({ id: "rev-" + m.id, kind: "review", ref: m.id, track: m.track.id, title: "Review: " + m.name, mins: 15 }));

  // rotate track order by date so every track gets turns across the week
  const n = TRACKS.length, start = daysBetween("2026-01-01", key) % n;
  const order = TRACKS.map((_, i) => TRACKS[(start + i) % n]);
  const upcoming = order.map(nextModule).filter(Boolean);
  const addModule = (m) => add({ id: "mod-" + m.id, kind: "module", ref: m.id, track: m.track.id, title: m.name, mins: m.mins });

  // few topics per day keeps it focused: 1 on weekdays, 3 on weekends, then build and job hunt
  const firstPass = isWeekend(key) ? 3 : 1;
  upcoming.slice(0, firstPass).forEach(addModule);
  const proj = PROJECTS.find((p) => p.steps.some((_, i) => !(S.projects[p.id] || {})["s" + i]));
  if (proj) {
    const i = proj.steps.findIndex((_, i) => !(S.projects[proj.id] || {})["s" + i]);
    add({ id: `prj-${proj.id}-${i}`, kind: "project", ref: `${proj.id}:${i}`, track: proj.track, title: `${proj.name}: ${proj.steps[i]}`, mins: 30 });
  }
  if (!isWeekend(key)) add({ id: "job-apps", kind: "job", track: "job", title: "Apply to 2 jobs (log them in Jobs)", mins: 20 });
  upcoming.slice(firstPass, isWeekend(key) ? 3 : 2).forEach(addModule);   // one more on weekdays, only if time is left
  return { budget, items };
}
function planFor(key = TODAY()) {
  const d = day(key);
  if (!d.plan) { d.plan = buildPlan(key); save(); }
  return d.plan;
}
const trackOf = (id) => TRACKS.find((t) => t.id === id) || { name: id === "job" ? "Jobs" : "Task", color: "#64748b" };

function completeItem(it, done) {
  it.done = done;
  if (!done) return;
  if (it.kind === "module") { const m = modState(it.ref); if (m.status === "todo") m.status = "doing"; }
  if (it.kind === "review") { const m = modState(it.ref); m.reviews += 1; }
  if (it.kind === "project") { const [p, i] = it.ref.split(":"); (S.projects[p] ||= {})["s" + i] = true; }
}

// ---------- streak ----------
function dayCounts(key) {
  const d = S.days[key];
  return !!d && ((d.plan && d.plan.items.some((i) => i.done)) || d.focus >= 25);
}
function streak() {
  let n = 0, k = TODAY();
  if (!dayCounts(k)) k = addDays(k, -1);
  while (dayCounts(k)) { n++; k = addDays(k, -1); }
  return n;
}

// ---------- focus timer ----------
const timer = { left: 0, total: 0, running: false, handle: null, task: "" };
function timerReset() { timer.total = timer.left = S.settings.focusMinutes * 60; timer.running = false; clearInterval(timer.handle); }
function fmt(sec) { return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
function timerTick() {
  timer.left -= 1;
  const el = $("#timer"); if (el) el.textContent = fmt(Math.max(0, timer.left));
  if (timer.left <= 0) {
    clearInterval(timer.handle); timer.running = false;
    day().focus += Math.round(timer.total / 60); save();
    chime(); toast(`Focus block done: ${Math.round(timer.total / 60)} min logged`);
    timerReset(); render();
  }
}
function chime() {
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 660; g.gain.value = 0.15; o.start(); o.stop(a.currentTime + 0.6);
  } catch (e) {}
}
timerReset();

// ---------- UI helpers ----------
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
const tagHtml = (trackId) => { const t = trackOf(trackId); return `<span class="tag" style="background:${t.color}">${esc(t.icon || "•")} ${esc(t.name.split(" ·")[0])}</span>`; };
let TAB = "today";
let FOCUS = false;

// ---------- views ----------
function viewToday() {
  const key = TODAY(), d = day(key), plan = planFor(key);
  const doneMins = plan.items.filter((i) => i.done).reduce((a, i) => a + i.mins, 0);
  const planMins = plan.items.reduce((a, i) => a + i.mins, 0);
  const current = plan.items.find((i) => !i.done);
  timer.task = current ? current.title : "Free study";
  const quote = QUOTES[daysBetween("2026-01-01", key) % QUOTES.length];
  const due = reviewsDue(key).length;
  const naukriOld = !S.naukriUpdated || daysBetween(S.naukriUpdated, key) >= 7;

  return `
  <section class="card">
    <h2>🎯 Now <span class="muted">${S.settings.focusMinutes}-min block</span></h2>
    <div class="big-task">${esc(timer.task)}</div>
    <div class="timer" id="timer">${fmt(timer.left)}</div>
    <div class="row" style="justify-content:center">
      <button class="btn" data-act="timer-toggle">${timer.running ? "Pause" : "Start"}</button>
      <button class="btn ghost" data-act="timer-reset">Reset</button>
      ${current ? `<button class="btn ghost" data-act="done-current">Mark done ✓</button>` : ""}
    </div>
    <p class="center muted">Focus today: <b>${d.focus} min</b></p>
  </section>

  <section class="card hide-in-focus">
    <h2>📝 Today's plan <span class="muted">${doneMins}/${planMins} min · budget ${plan.budget} min</span></h2>
    <p class="quote">“${esc(quote)}”</p>
    ${due ? `<p class="muted">🔁 ${due} review${due > 1 ? "s" : ""} due (spaced on days 1, 3, 7, 14, 30).</p>` : ""}
    ${plan.items.map((it, i) => `
      <label class="check ${it.done ? "done" : ""}">
        <input type="checkbox" data-act="plan-toggle" data-i="${i}" ${it.done ? "checked" : ""}>
        <span class="t">${tagHtml(it.track)}<span>${esc(it.title)}</span><small>${it.mins} min</small></span>
      </label>`).join("")}
    <div class="row" style="margin-top:10px">
      <input type="text" id="extra-task" placeholder="Add a task for today" style="flex:1">
      <input type="number" id="extra-mins" value="30" min="5" step="5" style="width:72px" aria-label="minutes">
      <button class="btn small" data-act="add-task">Add</button>
      <button class="btn small ghost" data-act="rebuild">Rebuild plan</button>
    </div>
  </section>

  <section class="card hide-in-focus">
    <h2>🌙 Sleep and energy</h2>
    <div class="row">
      <label>Slept at <input type="time" data-bind="sleep" value="${esc(d.sleep)}"></label>
      <label>Woke at <input type="time" data-bind="wake" value="${esc(d.wake)}"></label>
      <label>Energy
        <select data-bind="energy">${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${+d.energy === n ? "selected" : ""}>${n ? "★".repeat(n) : "—"}</option>`).join("")}</select>
      </label>
    </div>
    <p class="muted">${sleepHours(d) ? `Sleep: <b>${sleepHours(d)} h</b>` : "Log when you slept and woke to see your sleep pattern in Stats."}</p>
  </section>

  <section class="card hide-in-focus">
    <h2>✅ Habits</h2>
    ${S.settings.habits.map((h) => `
      <label class="check ${d.habits[h.id] ? "done" : ""}">
        <input type="checkbox" data-act="habit" data-id="${esc(h.id)}" ${d.habits[h.id] ? "checked" : ""}>
        <span class="t"><span>${esc(h.label)}</span></span>
      </label>`).join("")}
    <p class="muted">Edit habits in Settings.</p>
  </section>

  ${naukriOld ? `<section class="card hide-in-focus"><div class="notice">💼 Refresh your Naukri profile this week: recruiters see recently updated profiles first.
     <button class="btn small" data-act="naukri-done" style="margin-left:6px">Done today</button></div></section>` : ""}

  <section class="card hide-in-focus">
    <h2>🌅 End-of-day review</h2>
    <label class="muted">What I learned</label><textarea data-review="learned">${esc(d.review.learned)}</textarea>
    <label class="muted">What I built or committed</label><textarea data-review="built">${esc(d.review.built)}</textarea>
    <label class="muted">Where I got stuck (ask about it tomorrow)</label><textarea data-review="stuck">${esc(d.review.stuck)}</textarea>
  </section>`;
}
function sleepHours(d) {
  if (!d.sleep || !d.wake) return 0;
  const [sh, sm] = d.sleep.split(":").map(Number), [wh, wm] = d.wake.split(":").map(Number);
  let mins = wh * 60 + wm - (sh * 60 + sm); if (mins <= 0) mins += 1440;
  return Math.round((mins / 60) * 10) / 10;
}

function viewLearn() {
  const due = reviewsDue();
  return `
  ${due.length ? `<section class="card"><h2>🔁 Reviews due</h2>${due.map((m) => `
     <div class="mod"><span>${tagHtml(m.track.id)}</span><span class="name">${esc(m.name)}</span>
     <button class="btn small" data-act="review-done" data-id="${m.id}">Reviewed</button></div>`).join("")}</section>` : ""}
  ${TRACKS.map((t) => {
    const p = trackProgress(t);
    return `<section class="card">
      <details ${p.done < p.total ? "open" : ""}>
        <summary>
          <div class="track-head"><h2 style="margin:0">${t.icon} ${esc(t.name)}</h2><b>${p.done}/${p.total}</b></div>
          <p class="muted" style="margin:4px 0 8px">${esc(t.goal)}</p>
          <div class="bar"><i style="width:${p.pct}%;background:${t.color}"></i></div>
        </summary>
        ${t.modules.map(([name, mins], i) => {
          const id = MOD_ID(t.id, i), m = modState(id), nr = nextReviewDate(m);
          return `<div class="mod ${m.status === "done" ? "done" : ""}">
            <select data-act="mod-status" data-id="${id}" aria-label="status">
              ${["todo", "doing", "done"].map((s) => `<option ${m.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <span class="name">${esc(name)} <small class="muted">· ${mins} min${nr ? ` · review ${nr}` : ""}</small></span>
            <span></span>
          </div>`;
        }).join("")}
      </details>
    </section>`;
  }).join("")}`;
}

function viewBuild() {
  return `
  <section class="card">
    <h2>🧭 Learn → Build → Showcase</h2>
    <p class="muted">Each project lives in your GitHub repo <b>applied-ml-genai-lab</b>. Only after the showcase steps does it go on your resume and Naukri.</p>
  </section>
  ${PROJECTS.map((p) => {
    const st = S.projects[p.id] || {};
    const steps = p.steps.map((s, i) => ({ k: "s" + i, s })).concat(SHOWCASE_STEPS.map((s, i) => ({ k: "x" + i, s, show: true })));
    const done = steps.filter((x) => st[x.k]).length;
    return `<section class="card">
      <h2>${esc(p.name)} <span class="muted">${done}/${steps.length}</span></h2>
      <div class="bar"><i style="width:${Math.round((done / steps.length) * 100)}%;background:${trackOf(p.track).color}"></i></div>
      ${steps.map((x) => `<label class="check ${st[x.k] ? "done" : ""}">
        <input type="checkbox" data-act="proj-step" data-p="${p.id}" data-k="${x.k}" ${st[x.k] ? "checked" : ""}>
        <span class="t"><span>${x.show ? "🌟 " : ""}${esc(x.s)}</span></span></label>`).join("")}
    </section>`;
  }).join("")}`;
}

function viewJobs() {
  const key = TODAY(), weekAgo = addDays(key, -6);
  const thisWeek = S.jobs.filter((j) => j.date >= weekAgo && j.status !== "Saved").length;
  const counts = JOB_STATUSES.map((s) => [s, S.jobs.filter((j) => j.status === s).length]);
  const upcoming = S.jobs.filter((j) => j.next && j.next >= key && !["Offer", "Rejected"].includes(j.status)).sort((a, b) => a.next.localeCompare(b.next));
  return `
  <section class="card">
    <h2>💼 Job hunt <span class="muted">${thisWeek} applied in the last 7 days</span></h2>
    <div class="row">${counts.map(([s, n]) => `<span class="pill">${s}: ${n}</span>`).join("")}</div>
    <h3>Add an application</h3>
    <div class="row">
      <input type="text" id="j-company" placeholder="Company" style="flex:1 1 140px">
      <input type="text" id="j-role" placeholder="Role" style="flex:1 1 140px">
      <select id="j-variant">${RESUME_VARIANTS.map((v) => `<option>${esc(v)}</option>`).join("")}</select>
      <select id="j-status">${JOB_STATUSES.map((s) => `<option ${s === "Applied" ? "selected" : ""}>${s}</option>`).join("")}</select>
      <button class="btn" data-act="job-add">Add</button>
    </div>
    <p class="muted">Pick the resume version you sent, so you know what each company has seen.</p>
  </section>
  ${upcoming.length ? `<section class="card"><h2>📅 Next steps</h2>${upcoming.map((j) => `<p><b>${esc(j.next)}</b> · ${esc(j.company)} (${esc(j.status)})</p>`).join("")}</section>` : ""}
  <section class="card">
    <h2>Applications</h2>
    ${S.jobs.length ? `<div style="overflow-x:auto"><table class="jobs">
      <tr><th>Company / role</th><th>Resume</th><th>Status</th><th>Next step</th><th></th></tr>
      ${S.jobs.slice().sort((a, b) => b.date.localeCompare(a.date)).map((j) => `<tr>
        <td><b>${esc(j.company)}</b><br><span class="muted">${esc(j.role)} · ${esc(j.date)}</span></td>
        <td class="muted">${esc(j.variant)}</td>
        <td><select data-act="job-status" data-id="${j.id}">${JOB_STATUSES.map((s) => `<option ${j.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td>
        <td><input type="date" data-act="job-next" data-id="${j.id}" value="${esc(j.next || "")}"></td>
        <td><button class="btn small ghost" data-act="job-del" data-id="${j.id}" title="Remove">✕</button></td>
      </tr>`).join("")}</table></div>` : `<p class="muted">No applications logged yet.</p>`}
  </section>
  <section class="card">
    <h2>🎤 Interview prep checklist</h2>
    ${["Explain HAL → AIDL → Binder → framework service in 2 minutes", "One story each: a hard bug, a deadline, a conflict",
       "Your career story: each move and why, in under a minute", "C++: classes, pointers vs references, smart pointers, STL complexity",
       "ML: train/test split, overfitting, precision vs recall", "Your projects: what, why, result, what you'd improve"]
      .map((q, i) => { const k = "iv" + i, st = S.projects.interview || {}; return `<label class="check ${st[k] ? "done" : ""}">
        <input type="checkbox" data-act="proj-step" data-p="interview" data-k="${k}" ${st[k] ? "checked" : ""}><span class="t"><span>${esc(q)}</span></span></label>`; }).join("")}
  </section>`;
}

function viewStats() {
  const key = TODAY(), last7 = Array.from({ length: 7 }, (_, i) => addDays(key, i - 6));
  const focus = last7.map((k) => (S.days[k] ? S.days[k].focus : 0));
  const sleep = last7.map((k) => (S.days[k] ? sleepHours(S.days[k]) : 0));
  const maxF = Math.max(60, ...focus), maxS = Math.max(9, ...sleep);
  const lbl = (k) => new Date(k + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
  const totalDone = Object.values(S.modules).filter((m) => m.status === "done").length;
  return `
  <section class="card"><h2>🔥 Streak <span>${streak()} day${streak() === 1 ? "" : "s"}</span></h2>
    <p class="muted">A day counts when you finish at least one plan item or one focus block.</p>
    <div class="row">${TRACKS.map((t) => { const p = trackProgress(t); return `<span class="pill" style="background:${t.color}22;color:${t.color}">${t.icon} ${p.done}/${p.total}</span>`; }).join("")}
    <span class="pill">Modules done: ${totalDone}</span></div>
  </section>
  <section class="card"><h2>⏱️ Focus minutes, last 7 days</h2>
    <div class="chart">${last7.map((k, i) => `<div class="col"><em>${focus[i] || ""}</em><i style="height:${(focus[i] / maxF) * 100}%"></i><b>${lbl(k)}</b></div>`).join("")}</div>
  </section>
  <section class="card"><h2>🌙 Sleep hours, last 7 days</h2>
    <div class="chart">${last7.map((k, i) => `<div class="col"><em>${sleep[i] || ""}</em><i style="height:${(sleep[i] / maxS) * 100}%;background:#6366f1"></i><b>${lbl(k)}</b></div>`).join("")}</div>
  </section>
  <section class="card"><h2>📓 Recent reviews</h2>
    ${Object.keys(S.days).sort().reverse().slice(0, 7).filter((k) => { const r = S.days[k].review; return r && (r.learned || r.built || r.stuck); })
      .map((k) => { const r = S.days[k].review; return `<p><b>${esc(niceDate(k))}</b><br>
        ${r.learned ? `📘 ${esc(r.learned)}<br>` : ""}${r.built ? `🛠️ ${esc(r.built)}<br>` : ""}${r.stuck ? `🧩 ${esc(r.stuck)}` : ""}</p>`; }).join("") || `<p class="muted">Your end-of-day reviews will show here.</p>`}
  </section>`;
}

function viewSettings() {
  const st = S.settings;
  return `
  <section class="card"><h2>⚙️ Settings</h2>
    <div class="row">
      <label>Your name <input type="text" data-set="name" value="${esc(st.name)}"></label>
      <label>Study hours on weekdays <input type="number" min="0.5" step="0.5" data-set="hours.weekday" value="${st.hours.weekday}"></label>
      <label>Study hours on weekends <input type="number" min="0.5" step="0.5" data-set="hours.weekend" value="${st.hours.weekend}"></label>
      <label>Focus block (min) <input type="number" min="5" step="5" data-set="focusMinutes" value="${st.focusMinutes}"></label>
    </div>
    <p class="muted">The daily plan never goes over these hours. Changes apply from the next rebuilt plan.</p>
  </section>
  <section class="card"><h2>✅ Habits</h2>
    ${st.habits.map((h, i) => `<div class="row" style="margin-bottom:6px">
      <input type="text" data-habit="${i}" value="${esc(h.label)}" style="flex:1">
      <button class="btn small ghost" data-act="habit-del" data-i="${i}">✕</button></div>`).join("")}
    <button class="btn small" data-act="habit-add">Add habit</button>
  </section>
  <section class="card"><h2>💾 Backup</h2>
    <p class="muted">Progress lives only on this device. Export a backup now and then, and import it on your phone or laptop to move it.</p>
    <div class="row">
      <button class="btn" data-act="export">Export backup</button>
      <label class="btn ghost" style="cursor:pointer">Import backup<input type="file" id="import" accept="application/json" hidden></label>
      <button class="btn danger" data-act="reset">Reset everything</button>
    </div>
  </section>
  <section class="card"><p class="muted">Dinachari · built for ${esc(st.name)} · progress saved in this browser only.</p></section>`;
}

const VIEWS = { today: viewToday, learn: viewLearn, build: viewBuild, jobs: viewJobs, stats: viewStats, settings: viewSettings };

function render() {
  const key = TODAY();
  $("#today-label").textContent = `${S.settings.name} · ${niceDate(key)}`;
  const s = streak(); $("#streak").textContent = s ? `🔥 ${s}` : "";
  const v = $("#view");
  v.className = TAB === "today" && !FOCUS ? "grid2" : "";
  v.innerHTML = VIEWS[TAB]();
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === TAB));
  $("#focus-toggle").classList.toggle("on", FOCUS);
  document.body.classList.toggle("focus", FOCUS);
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const tab = e.target.closest("#tabs button");
  if (tab) { TAB = tab.dataset.tab; render(); window.scrollTo(0, 0); return; }
  if (e.target.closest("#focus-toggle")) { FOCUS = !FOCUS; if (FOCUS) TAB = "today"; render(); return; }
  const el = e.target.closest("[data-act]"); if (!el) return;
  const act = el.dataset.act, key = TODAY(), d = day(key);
  switch (act) {
    case "timer-toggle":
      if (timer.running) { clearInterval(timer.handle); timer.running = false; }
      else { timer.running = true; timer.handle = setInterval(timerTick, 1000); }
      render(); break;
    case "timer-reset": timerReset(); render(); break;
    case "done-current": { const it = planFor().items.find((i) => !i.done); if (it) { completeItem(it, true); save(); toast("Nice! Next one up."); timerReset(); render(); } break; }
    case "add-task": {
      const title = $("#extra-task").value.trim(), mins = Math.max(5, +$("#extra-mins").value || 30);
      if (!title) return;
      planFor().items.push({ id: "own-" + Date.now(), kind: "own", track: "own", title, mins, done: false }); save(); render(); break;
    }
    case "rebuild": {
      const kept = planFor().items.filter((i) => i.done);
      const fresh = buildPlan(key); fresh.items = kept.concat(fresh.items.filter((i) => !kept.some((k) => k.id === i.id)));
      d.plan = fresh; save(); render(); break;
    }
    case "naukri-done": S.naukriUpdated = key; save(); render(); break;
    case "review-done": modState(el.dataset.id).reviews += 1; save(); render(); break;
    case "job-add": {
      const company = $("#j-company").value.trim(); if (!company) { toast("Add the company name"); return; }
      S.jobs.push({ id: "j" + Date.now(), company, role: $("#j-role").value.trim(), variant: $("#j-variant").value, status: $("#j-status").value, date: key, next: "" });
      save(); render(); break;
    }
    case "job-del": if (confirm("Remove this application?")) { S.jobs = S.jobs.filter((j) => j.id !== el.dataset.id); save(); render(); } break;
    case "habit-add": S.settings.habits.push({ id: "h" + Date.now(), label: "New habit" }); save(); render(); break;
    case "habit-del": S.settings.habits.splice(+el.dataset.i, 1); save(); render(); break;
    case "export": {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `dinachari-backup-${key}.json`; a.click();
      break;
    }
    case "reset": if (confirm("Delete all Dinachari progress on this device?")) { S = blankState(); save(); render(); } break;
  }
});

document.addEventListener("change", (e) => {
  const el = e.target, key = TODAY(), d = day(key);
  if (el.dataset.act === "plan-toggle") { completeItem(planFor().items[+el.dataset.i], el.checked); save(); render(); return; }
  if (el.dataset.act === "habit") { d.habits[el.dataset.id] = el.checked; save(); render(); return; }
  if (el.dataset.act === "mod-status") {
    const m = modState(el.dataset.id); m.status = el.value;
    if (el.value === "done" && !m.doneOn) { m.doneOn = key; m.reviews = 0; toast("Reviews scheduled for days 1, 3, 7, 14, 30"); }
    if (el.value !== "done") { m.doneOn = null; m.reviews = 0; }
    save(); render(); return;
  }
  if (el.dataset.act === "proj-step") { (S.projects[el.dataset.p] ||= {})[el.dataset.k] = el.checked; save(); render(); return; }
  if (el.dataset.act === "job-status") { const j = S.jobs.find((x) => x.id === el.dataset.id); if (j) j.status = el.value; save(); return; }
  if (el.dataset.act === "job-next") { const j = S.jobs.find((x) => x.id === el.dataset.id); if (j) j.next = el.value; save(); return; }
  if (el.dataset.bind) { d[el.dataset.bind] = el.dataset.bind === "energy" ? +el.value : el.value; save(); render(); return; }
  if (el.id === "import" && el.files[0]) {
    el.files[0].text().then((txt) => {
      try { const s = JSON.parse(txt); if (!s.settings) throw 0; S = { ...blankState(), ...s }; save(); render(); toast("Backup imported"); }
      catch (err) { toast("That file is not a Dinachari backup"); }
    });
  }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.review) { day().review[el.dataset.review] = el.value; save(); return; }
  if (el.dataset.habit !== undefined) { S.settings.habits[+el.dataset.habit].label = el.value; save(); return; }
  if (el.dataset.set) {
    const path = el.dataset.set.split("."), val = el.type === "number" ? Math.max(0, +el.value) : el.value;
    if (path.length === 2) S.settings[path[0]][path[1]] = val; else S.settings[path[0]] = val;
    if (path[0] === "focusMinutes" && !timer.running) timerReset();
    save(); $("#today-label").textContent = `${S.settings.name} · ${niceDate(TODAY())}`;
  }
});

// re-render at midnight so a new day starts with a fresh plan
let lastKey = TODAY();
setInterval(() => { if (TODAY() !== lastKey) { lastKey = TODAY(); render(); } }, 60000);

render();
