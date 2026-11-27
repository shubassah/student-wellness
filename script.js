(() => {
  "use strict";
  // Local backend when opened on your computer, hosted API otherwise.
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const API = isLocal ? "http://127.0.0.1:2200" : "https://student-wellness-api-1mna.onrender.com";
  const $ = (s) => document.querySelector(s);

  const S = { age: "", gender: "", country: "", academic_level: "", most_used_platform: "", purpose_of_use: "",
    avg_daily_usage_hours: 4, daily_unlocks: 60, study_hours: 3, physical_activity_hours: 1, sleep_hours_per_night: 7, stress_level: "" };
  const COUNTRIES = ["India", "USA", "Canada", "Australia", "UK", "Germany", "Mexico", "Turkey", "France"];
  const STEPS = [
    { t: "Tell us about you", s: "Basic details help the model compare you with similar students.", f: [
      { k: "age", type: "num", l: "Age", ph: "e.g. 20", min: 10, max: 100 },
      { k: "gender", type: "chips", l: "Gender", o: ["Male", "Female"] },
      { k: "country", type: "text", l: "Country", ph: "e.g. India" },
      { k: "academic_level", type: "chips", l: "Academic level", o: ["High School", "Undergraduate", "Graduate"] } ] },
    { t: "Your digital life", s: "Move the sliders to match a typical day.", f: [
      { k: "most_used_platform", type: "select", l: "Most-used platform", o: ["Instagram", "YouTube", "TikTok", "WhatsApp", "Facebook", "Snapchat", "Twitter", "LinkedIn", "LINE", "KakaoTalk", "VKontakte", "WeChat"] },
      { k: "purpose_of_use", type: "chips", l: "Main reason you use it", o: ["Networking", "Education", "Entertainment", "News"] },
      { k: "avg_daily_usage_hours", type: "range", l: "Daily screen time", min: 0, max: 16, st: 0.5, u: "hrs" },
      { k: "daily_unlocks", type: "range", l: "Phone unlocks per day", min: 0, max: 300, st: 5, u: "times" } ] },
    { t: "Lifestyle and stress", s: "Be honest. This is only for your own insight.", f: [
      { k: "sleep_hours_per_night", type: "range", l: "Sleep per night", min: 0, max: 12, st: 0.5, u: "hrs" },
      { k: "study_hours", type: "range", l: "Study per day", min: 0, max: 16, st: 0.5, u: "hrs" },
      { k: "physical_activity_hours", type: "range", l: "Physical activity per day", min: 0, max: 5, st: 0.25, u: "hrs" },
      { k: "stress_level", type: "chips", l: "How stressed do you feel?", o: ["Low", "Medium", "High", "Very High"] } ] },
  ];
  const F = {};
  STEPS.forEach((s) => s.f.forEach((f) => (F[f.k] = f)));
  let step = 0;

  // ---------- wizard ----------
  function fieldHTML(f) {
    const v = S[f.k], full = f.type === "range" || (f.o && f.o.length > 2);
    let h = `<div class="fld${full ? " full" : ""}" data-k="${f.k}"><label>${f.l}${f.type === "range" ? `<b class="rv">${v} ${f.u}</b>` : ""}</label>`;
    if (f.type === "chips") h += `<div class="chips">${f.o.map((o) => `<button type="button" class="chip${v === o ? " on" : ""}" data-v="${o}">${o}</button>`).join("")}</div>`;
    else if (f.type === "select") h += `<select><option value="" disabled${v ? "" : " selected"}>Choose one</option>${f.o.map((o) => `<option value="${o}"${v === o ? " selected" : ""}>${o}</option>`).join("")}</select>`;
    else if (f.type === "range") h += `<input type="range" min="${f.min}" max="${f.max}" step="${f.st}" value="${v}">`;
    else if (f.type === "num") h += `<input type="number" min="${f.min}" max="${f.max}" value="${v}" placeholder="${f.ph}">`;
    else h += `<input type="text" list="cl" autocomplete="off" value="${v}" placeholder="${f.ph}">`;
    return h + `<span class="em"></span></div>`;
  }

  function renderStep() {
    const st = STEPS[step];
    $("#prog").innerHTML = STEPS.map((_, i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("");
    $("#step-n").textContent = `Step ${step + 1} of ${STEPS.length}`;
    $("#step-t").textContent = st.t;
    $("#step-s").textContent = st.s;
    $("#fields").innerHTML = st.f.map(fieldHTML).join("") +
      (step === STEPS.length - 1 ? `<p class="priv">🔒 Your answers are sent to the prediction server only to work out your score. This app does not save them there. Your plan, journal and mood stay in this browser.</p>` : "") +
      (step === 0 ? `<datalist id="cl">${COUNTRIES.map((c) => `<option value="${c}">`).join("")}</datalist>` : "");
    $("#back").hidden = step === 0;
    $("#next").textContent = step === STEPS.length - 1 ? "Show my insights" : "Next";
  }

  const clearBad = (fl) => { fl.classList.remove("bad"); fl.querySelector(".em").textContent = ""; };

  $("#fields").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    const fl = b.closest(".fld");
    S[fl.dataset.k] = b.dataset.v;
    fl.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
    clearBad(fl);
  });
  ["input", "change"].forEach((ev) => $("#fields").addEventListener(ev, (e) => {
    const fl = e.target.closest(".fld");
    if (!fl || e.target.classList.contains("chip")) return;
    const k = fl.dataset.k, t = e.target;
    if (t.type === "range") {
      S[k] = parseFloat(t.value);
      fl.querySelector(".rv").textContent = `${t.value} ${F[k].u}`;
    } else S[k] = t.value;
    clearBad(fl);
  }));

  function validStep() {
    let ok = true;
    STEPS[step].f.forEach((f) => {
      if (f.type === "range") return;
      const fl = $(`.fld[data-k="${f.k}"]`), v = S[f.k];
      let m = "";
      if (f.type === "num") {
        const n = parseInt(v, 10);
        if (v === "" || isNaN(n)) m = "Enter your age.";
        else if (n < f.min || n > f.max) m = `Enter a number from ${f.min} to ${f.max}.`;
      } else if (!String(v).trim()) m = "Please choose or enter a value.";
      if (m) { ok = false; fl.classList.add("bad"); fl.querySelector(".em").textContent = m; }
    });
    const bad = $(".fld.bad");
    if (bad) bad.scrollIntoView({ block: "center", behavior: "smooth" });
    return ok;
  }

  $("#back").addEventListener("click", () => { step--; renderStep(); });
  $("#next").addEventListener("click", () => {
    if (!validStep()) return;
    if (step < STEPS.length - 1) { step++; renderStep(); } else submit();
  });

  // ---------- API ----------
  async function predict(p) {
    const r = await fetch(`${API}/predict`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    if (!r.ok) { const e = new Error("http"); e.status = r.status; throw e; }
    const d = await r.json();
    if (typeof d.predicted_mental_health_score !== "number") throw new Error("bad");
    const c = (v) => Math.max(0, Math.min(10, v));
    return {
      s: c(d.predicted_mental_health_score),
      lo: typeof d.low === "number" ? c(d.low) : null,
      hi: typeof d.high === "number" ? c(d.high) : null,
      uncertainty: d.uncertainty_type || "model range",
      explanations: Array.isArray(d.explanations) ? d.explanations : [],
      modelVersion: d.model_version || "legacy",
    };
  }

  function show(name) {
    ["wizard", "loading", "results"].forEach((id) => ($("#" + id).hidden = id !== name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    const p = { ...S, age: parseInt(S.age, 10), country: String(S.country).trim() };
    $("#err").hidden = true;
    show("loading");
    try {
      const r = await predict(p);
      renderResults(r.s, p, r);
      show("results");
    } catch (e) {
      show("wizard");
      $("#err").textContent = e.status === 429 ? "Too many requests. Please wait a minute and try again." : e.status === 422
        ? "The server did not accept some answers. Please check them and try again."
        : `Could not reach the server (${API}). If you run this on your computer, start the backend with: uvicorn main:app --port 2200 --reload. If it is hosted online, wait a minute and try again.`;
      $("#err").hidden = false;
    }
  }

  // ---------- results ----------
  // Bands come from the dataset: bottom quarter (below 5.1), middle half, top quarter (7.1 and above)
  const PCT = [3.6, 4.2, 4.6, 4.9, 5, 5.1, 5.4, 5.7, 5.9, 6, 6.1, 6.3, 6.6, 6.8, 7, 7.1, 7.32, 7.8, 8, 8.4, 9.4];
  const pctile = (s) => { if (s <= PCT[0]) return 0; for (let i = 1; i < PCT.length; i++) if (s <= PCT[i]) return 5 * (i - 1 + (s - PCT[i - 1]) / (PCT[i] - PCT[i - 1] || 1)); return 100; };
  const band = (s) => s < 5.1 ? ["Needs attention", "Your habits point to a lot of strain right now. A few small changes can help quickly."]
    : s < 7.1 ? ["Balanced", "Your rhythm looks fairly steady, with room to recover and reset."]
    : ["Thriving", "Your habits point to a well-supported, resilient baseline. Keep it up."];

  // [severity 0-3, icon, title, why, do this, goal]
  const rules = (p) => [
    [p.sleep_hours_per_night < 5 ? 3 : p.sleep_hours_per_night < 6 ? 2 : p.sleep_hours_per_night < 7 ? 1 : 0, "🌙", "Improve your sleep",
      "Sleep is when your brain recovers from stress. Short sleep is one of the strongest links to low mood.",
      "Pick a fixed wake-up time and put your phone away 45 minutes before bed.", `7 to 9 hours a night (now ${p.sleep_hours_per_night})`],
    [p.avg_daily_usage_hours >= 7 ? 3 : p.avg_daily_usage_hours >= 5 ? 2 : p.avg_daily_usage_hours >= 3 ? 1 : 0, "📱", "Cut back screen time",
      "Long hours on social media crowd out sleep, study and real conversations.",
      "Set an app timer 30 minutes below your average and turn off non-essential notifications.", `Under 3 hours a day (now ${p.avg_daily_usage_hours})`],
    [p.stress_level === "Very High" ? 3 : p.stress_level === "High" ? 2 : 0, "🫶", "Deal with your stress early",
      "Stress that goes unaddressed tends to damage sleep and focus, which then raises stress further.",
      "Try the breathing exercise below, then tell one person you trust how you feel.", "Talk to someone this week"],
    [p.daily_unlocks > 120 ? 2 : p.daily_unlocks > 80 ? 1 : 0, "🔓", "Check your phone less often",
      "Frequent checking breaks your focus and keeps your mind on alert.",
      "Check your phone only at set times, for example after each study block.", `Under 80 unlocks a day (now ${p.daily_unlocks})`],
    [p.physical_activity_hours < 0.5 ? 2 : p.physical_activity_hours < 1 ? 1 : 0, "🏃", "Move a little every day",
      "Even short walks lift mood and lower stress.",
      "Walk for 15 minutes after lunch or dinner, and add 5 minutes each week.", `About 1 hour of movement a day (now ${p.physical_activity_hours})`],
    [p.study_hours >= 10 ? 2 : p.study_hours >= 8 ? 1 : 0, "📚", "Add real breaks to study",
      "Long study days without rest lower focus and raise stress.",
      "Study for 50 minutes, then rest for 10 minutes away from screens.", "A break every hour"],
    [p.purpose_of_use === "Entertainment" && p.avg_daily_usage_hours >= 3 ? 1 : 0, "🎯", "Use social media on purpose",
      "Scrolling for fun fills time but rarely refills energy.",
      "Swap one scroll session a day for music, a hobby or a call with a friend.", "One offline break a day"],
  ];

  const metrics = (p) => [
    ["Sleep", p.sleep_hours_per_night, "hrs", p.sleep_hours_per_night / 9, p.sleep_hours_per_night < 6 ? 2 : p.sleep_hours_per_night < 7 ? 1 : 0, "Goal: 7 to 9 hrs"],
    ["Screen time", p.avg_daily_usage_hours, "hrs", p.avg_daily_usage_hours / 10, p.avg_daily_usage_hours >= 5 ? 2 : p.avg_daily_usage_hours >= 3 ? 1 : 0, "Goal: under 3 hrs"],
    ["Activity", p.physical_activity_hours, "hrs", p.physical_activity_hours / 1, p.physical_activity_hours < 0.5 ? 2 : p.physical_activity_hours < 1 ? 1 : 0, "Goal: about 1 hr"],
    ["Study", p.study_hours, "hrs", p.study_hours / 10, p.study_hours >= 10 ? 2 : p.study_hours >= 8 ? 1 : 0, "Goal: balanced, with breaks"],
    ["Unlocks", p.daily_unlocks, "/day", p.daily_unlocks / 150, p.daily_unlocks > 120 ? 2 : p.daily_unlocks > 80 ? 1 : 0, "Goal: under 80 a day"],
  ];
  const LBL = ["On track", "Improve", "Needs attention"];

  // ---------- country-specific support ----------
  // [emergency number, helplines [name, number, detail]]
  const SUPPORT = {
    India: ["112", [["Tele-MANAS", "14416 or 1-800-891-4416", "Free, 24/7, many Indian languages"]], "You can also visit your college counselling cell or the psychiatry department of a nearby government hospital."],
    USA: ["911", [["988 Suicide & Crisis Lifeline", "Call or text 988", "Free, 24/7"], ["Crisis Text Line", "Text HOME to 741741", "Free, 24/7"]], ""],
    Canada: ["911", [["9-8-8 Suicide Crisis Helpline", "Call or text 988", "Free, 24/7"], ["Kids Help Phone", "1-800-668-6868", "For young people, 24/7"]], ""],
    Australia: ["000", [["Lifeline", "13 11 14", "24/7 crisis support"], ["Kids Helpline", "1800 55 1800", "Ages 5 to 25, free, 24/7"], ["Beyond Blue", "1300 22 4636", "Anxiety and depression support"]], ""],
    UK: ["999", [["Samaritans", "116 123", "Free, 24/7"], ["Shout", "Text SHOUT to 85258", "Free text support, 24/7"], ["Childline", "0800 1111", "Under 19s, free"]], ""],
    Germany: ["112", [["TelefonSeelsorge", "0800 111 0 111 or 0800 111 0 222", "Free, 24/7"], ["Nummer gegen Kummer", "116 111", "Children and young people"]], ""],
    Mexico: ["911", [["Línea de la Vida", "800 911 2000", "Free, 24/7, also on WhatsApp"], ["SAPTEL", "(55) 5259-8121", "Crisis counselling by phone"]], ""],
    Turkey: ["112", [["ALO 183 Social Support Line", "183", "Free, 24/7 (family and social support)"]], "Turkey has no widely promoted national suicide line, so call 112 in an emergency and visit the nearest hospital emergency department."],
    France: ["112", [["3114 national suicide prevention", "3114", "Free, 24/7"], ["Fil Santé Jeunes", "0 800 235 236", "Young people, free"]], "For a medical emergency you can also call 15 (SAMU)."],
  };
  const ALIAS = { india: "India", bharat: "India", usa: "USA", us: "USA", "u.s.": "USA", "u.s.a.": "USA", "united states": "USA", "united states of america": "USA", america: "USA",
    canada: "Canada", australia: "Australia", uk: "UK", "u.k.": "UK", "united kingdom": "UK", england: "UK", scotland: "UK", wales: "UK", "northern ireland": "UK", britain: "UK", "great britain": "UK",
    germany: "Germany", deutschland: "Germany", mexico: "Mexico", "méxico": "Mexico", turkey: "Turkey", "türkiye": "Turkey", turkiye: "Turkey", france: "France" };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function supportHTML(country) {
    const key = ALIAS[String(country).trim().toLowerCase()], d = key && SUPPORT[key];
    if (!d) return `<div class="card"><h3>Support</h3><p class="sub">We do not have numbers for ${esc(country)} yet, but help exists everywhere.</p>
      <ul class="help"><li class="emg"><b>Emergency:</b> call your local emergency number</li>
      <li><b>Find a helpline</b><br>findahelpline.com lists free services by country</li>
      <li>Talk to your college counsellor, a doctor or a trusted adult.</li></ul></div>`;
    return `<div class="card"><h3>Support in ${key}</h3><p class="sub">Free, confidential help for where you live.</p>
      <ul class="help"><li class="emg"><b>Emergency:</b> <span class="num">${d[0]}</span></li>
      ${d[1].map((l) => `<li><b>${l[0]}</b><br><span class="num">${l[1]}</span><br><small>${l[2]}</small></li>`).join("")}
      ${d[2] ? `<li>${d[2]}</li>` : ""}</ul>
      <p class="note">Numbers can change. findahelpline.com lists current services by country.</p></div>`;
  }

  // ---------- extra tools: tabs, top focus, focus timer, sleep planner, mood ----------
  const TITLE = document.title;
  const TABS = `<div class="tabs" role="tablist">${[["overview", "Overview"], ["plan", "Action plan"], ["myplan", "My plan"], ["tools", "Tools"], ["progress", "Progress"]].map((t, i) => `<button type="button" role="tab" class="tab${i ? "" : " on"}" data-t="${t[0]}">${t[1]}</button>`).join("")}</div>`;
  const topFocus = (plan) => `<div class="card"><h3>Your top focus areas</h3><p class="sub">The changes most likely to help you first.</p><div class="chips">${plan.map((r) => `<span class="chip on" style="cursor:default">${r[1]} ${r[2]}</span>`).join("")}</div><button type="button" class="btn sm" data-go="plan" style="margin-top:16px">See my action plan</button></div>`;
  const FOCUS = `<div class="card"><h3>Focus timer</h3><p class="sub">Study in short sprints with real breaks.</p>
    <div class="chips" id="fmode"><button type="button" class="chip on" data-m="50,10">50 + 10</button><button type="button" class="chip" data-m="25,5">25 + 5</button></div>
    <div class="ftime" id="ftime">50:00</div><p class="flab" id="flab">Ready to focus</p>
    <div class="btns" style="justify-content:flex-start"><button type="button" class="btn sm" id="fgo">Start</button><button type="button" class="btn sm ghost" id="freset">Reset</button></div>
    <p class="note" id="fcount">Sprints done this session: 0</p></div>`;
  const SLEEP = `<div class="card sleep-card"><h3>Build your sleep schedule</h3><p class="sub">Choose your own bedtime and wake-up time. We’ll estimate your sleep opportunity and share a general age-based guide.</p>
    <div class="sleep-inputs"><div class="fld"><label for="sleep-bedtime">My planned bedtime</label><input type="time" id="sleep-bedtime" value="23:00"></div>
    <div class="fld"><label for="sleep-wake">My planned wake-up time</label><input type="time" id="sleep-wake" value="07:00"></div></div>
    <div class="sleep-summary" id="sleep-summary" aria-live="polite"></div><ul class="help" id="sleep-guidance" style="margin-top:14px"></ul>
    <p class="note">This estimates time in bed, not actual sleep. Sleep needs vary; this is general information, not medical advice.</p></div>`;
  const MOODS = ["😞", "😕", "😐", "🙂", "😄"];
  const dayKey = (o = 0) => { const d = new Date(); d.setDate(d.getDate() - o); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const moodData = () => { try { return JSON.parse(localStorage.getItem("mhs_mood") || "{}"); } catch (e) { return {}; } };
  function moodHTML() {
    const m = moodData(), today = m[dayKey()];
    let streak = 0;
    for (let i = m[dayKey()] ? 0 : 1; i < 400 && m[dayKey(i)]; i++) streak++;
    return `<h3>Daily mood check-in</h3><p class="sub">How do you feel today? One tap, once a day.</p>
      <div class="moods">${MOODS.map((e, i) => `<button type="button" class="mood${today === i + 1 ? " on" : ""}" data-v="${i + 1}" aria-label="Mood ${i + 1} of 5">${e}</button>`).join("")}</div>
      <div class="mchart">${[6, 5, 4, 3, 2, 1, 0].map((o) => { const v = m[dayKey(o)]; return `<div class="mc"><i class="${v ? "" : "nil"}" style="height:${v ? v * 18 : 4}px"></i><span>${v ? MOODS[v - 1] : "·"}</span></div>`; }).join("")}</div>
      <p class="note">${streak ? `Streak: ${streak} day${streak > 1 ? "s" : ""}. ` : ""}Last 7 days, saved on this device only.</p>`;
  }
  const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 660; g.gain.value = 0.08; o.start(); o.stop(a.currentTime + 0.4); } catch (e) {} };

  // ---------- theme, storage, planner, journal, trend ----------
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dk = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const weekDates = () => { const d = new Date(), w = (d.getDay() + 6) % 7; return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() - w + i); return dk(x); }); };
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  (() => {
    const root = document.documentElement, btn = $("#theme");
    const apply = (t) => { root.dataset.theme = t; btn.textContent = t === "dark" ? "☀️" : "🌙"; };
    apply(load("mhs_theme", "") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    btn.addEventListener("click", () => { const t = root.dataset.theme === "dark" ? "light" : "dark"; apply(t); save("mhs_theme", t); });
  })();
  const DRIVERS = `<div class="card" id="drv"><h3>What drives your score</h3><p class="sub">Calculating…</p></div>`;
  const PLAN_CATEGORIES = ["Self-care", "Sleep", "Movement", "Study / work", "Meals", "Hydration", "Break", "Connection", "Mindfulness", "Screen boundary", "Chores", "Other"];
  const PLAN_IDEAS = ["Take a 10-minute walk", "Drink a glass of water", "Take a screen-free break", "Study in one focused block", "Eat a meal away from screens", "Message someone I trust", "Stretch for 5 minutes", "Wind down before bed"];
  const STARTER_ROUTINES = {
    "Balanced day": [["Gentle movement", "07:30", 15, "Movement"], ["Focused work or study", "10:00", 45, "Study / work"], ["Meal away from screens", "13:00", 30, "Meals"], ["Wind-down time", "22:00", 20, "Sleep"]],
    "Low-energy reset": [["Drink water and pause", "09:00", 5, "Hydration"], ["One small essential task", "10:00", 20, "Study / work"], ["Rest or get a little fresh air", "12:00", 10, "Break"], ["Connect with someone supportive", "18:00", 10, "Connection"]],
    "Study week with breaks": [["Focused study block", "09:00", 45, "Study / work"], ["Screen-free reset break", "09:45", 10, "Break"], ["Focused study block", "10:00", 45, "Study / work"], ["Lunch away from the desk", "13:00", 30, "Meals"], ["End-of-day shutdown", "18:00", 10, "Self-care"]]
  };
  const PLANNER = `<div class="card"><h3>My daily and weekly plan</h3><p class="sub">Make a plan that fits your life. Add your own activities, choose when they happen, and check them off. Saved only in this browser.</p>
    <div class="energy-checkin"><label class="planner-label" for="energy-select">How is your energy today?<select id="energy-select"><option value="">Choose a check-in</option><option value="1">Very low</option><option value="2">A little low</option><option value="3">Steady</option><option value="4">Good</option><option value="5">High</option></select></label><p id="energy-guidance" class="energy-guidance" aria-live="polite">A quick check-in can help you make a plan that fits today.</p></div>
    <div class="chips" id="pview" aria-label="Choose plan view"><button type="button" class="chip on" data-v="today">Today</button><button type="button" class="chip" data-v="week">This week</button></div>
    <div class="padd planner-form" style="margin-top:16px"><label class="planner-label">What would you like to do?<input type="text" id="ptext" maxlength="80" placeholder="e.g. Walk for 20 minutes"></label>
    <div class="planner-fields"><label class="planner-label">Area<select id="pcat">${PLAN_CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select></label>
      <label class="planner-label">Time (optional)<input type="time" id="ptime"></label><label class="planner-label">Duration in minutes (optional)<input type="number" id="pduration" min="1" max="1440" step="5" placeholder="e.g. 20"></label></div>
    <label class="planner-label">A small goal or note (optional)<input type="text" id="pnote" maxlength="100" placeholder="e.g. Keep it gentle; no need to be perfect"></label>
    <div><b class="field-caption">Which days?</b><div class="days" id="pdays">${DAYS.map((d, i) => `<button type="button" class="day on" data-d="${i}" aria-pressed="true">${d}</button>`).join("")}</div></div>
    <div><b class="field-caption">Need an idea? Tap one to customize it:</b><div class="idea-list" id="pideas">${PLAN_IDEAS.map((x) => `<button type="button" class="idea" data-idea="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>
    <p class="plan-error" id="plan-error" role="status" hidden></p>
    <div class="btns" style="justify-content:flex-start"><button type="button" class="btn sm" id="padd">Add to my plan</button><button type="button" class="btn sm ghost" id="pcancel-edit" hidden>Cancel edit</button><button type="button" class="btn sm ghost" id="pimport">Add steps from my action plan</button></div></div>
    <p class="note" id="plan-status" role="status" aria-live="polite"></p>
    <div id="plist"></div></div>`;
  const PLAN_EXTRAS = `<div class="card"><h3>Starter routines</h3><p class="sub">Optional starting points. Add them, then edit, move, or delete any activity to make them your own.</p>
    <div class="planner-fields template-fields"><label class="planner-label">Choose a starter<select id="template-select">${Object.keys(STARTER_ROUTINES).map((t) => `<option>${esc(t)}</option>`).join("")}</select></label><button type="button" class="btn sm" id="template-add">Add starter activities</button></div></div>
    <div class="card"><h3>Plan a focus block with breaks</h3><p class="sub">Set a work or study start, total focus time, and break rhythm. We’ll add each block on the selected days above.</p>
      <div class="planner-fields buffer-fields"><label class="planner-label">Start time<input type="time" id="buffer-start" value="09:00"></label><label class="planner-label">Focus time (minutes)<input type="number" id="buffer-total" min="20" max="360" step="10" value="100"></label><label class="planner-label">Work before each break<input type="number" id="buffer-every" min="15" max="120" step="5" value="45"></label><label class="planner-label">Break length<input type="number" id="buffer-break" min="5" max="30" step="5" value="10"></label></div>
      <button type="button" class="btn sm" id="buffer-add" style="margin-top:12px">Add focus blocks and breaks</button><p class="note">The schedule leaves a little breathing room; adjust or remove blocks any time.</p></div>
    <div class="card"><h3>Gentle reminders</h3><p class="sub">Get a browser notification for activities with a time. Reminders are optional and work while this page is open.</p>
      <div class="planner-fields reminder-fields"><label class="planner-label">Quiet hours start<input type="time" id="quiet-start" value="22:00"></label><label class="planner-label">Quiet hours end<input type="time" id="quiet-end" value="07:00"></label></div>
      <div class="btns reminder-actions" style="justify-content:flex-start"><button type="button" class="btn sm ghost" id="reminder-enable">Enable browser reminders</button><button type="button" class="btn sm ghost" id="reminder-disable" hidden>Turn reminders off</button><span id="reminder-status" class="note" role="status" aria-live="polite">Not enabled</span></div>
      <p class="note">Your browser may ask permission. Quiet hours are respected. No push service or account is used.</p></div>
    <div class="card"><h3>Weekly reflection</h3><p class="sub">A quick, kind review can help you shape next week. Answers stay in this browser.</p>
      <label class="planner-label">What went well this week?<textarea id="reflect-win" rows="2" maxlength="280" placeholder="Even one small thing counts"></textarea></label>
      <label class="planner-label" style="margin-top:10px">What felt difficult or stressful?<textarea id="reflect-hard" rows="2" maxlength="280" placeholder="You can leave this blank"></textarea></label>
      <label class="planner-label" style="margin-top:10px">What is one gentle change for next week?<textarea id="reflect-next" rows="2" maxlength="280" placeholder="Choose something realistic"></textarea></label>
      <div class="btns" style="justify-content:flex-start;margin-top:10px"><button type="button" class="btn sm" id="reflect-save">Save this week’s reflection</button><span id="reflect-status" class="note" role="status"></span></div><div id="reflection-history"></div></div>
    <div class="card"><h3>Back up or restore your plan</h3><p class="sub">Download your plan and check-ins to a JSON file, or restore a backup on this device. Restoring replaces matching saved plan and check-in data.</p>
      <div class="btns" style="justify-content:flex-start"><button type="button" class="btn sm" id="backup-export">Download backup</button><label class="btn sm ghost file-label" for="backup-file">Choose backup file<input type="file" id="backup-file" accept="application/json,.json" hidden></label></div><p id="backup-status" class="note" role="status" aria-live="polite">Backup files may contain personal notes. Store them somewhere private.</p></div>`;
  const JOURNAL = `<div class="card"><h3>Private journal</h3><p class="sub">Write how your day went or one thing you are grateful for. Saved only on this device.</p>
    <textarea id="jtext" maxlength="500" rows="3" placeholder="Today I felt..."></textarea><button type="button" class="btn sm" id="jsave" style="margin:10px 0 6px">Save note</button><div id="jlist"></div></div>`;
  function trend(h) {
    if (h.length < 2) return `<p class="note">Your trend line appears after your second read.</p>`;
    const W = 320, H = 120, pad = 14, xs = (i) => pad + (i * (W - 2 * pad)) / (h.length - 1), ys = (s) => H - pad - (s / 10) * (H - 2 * pad);
    const a = h[h.length - 2], b = h[h.length - 1], d = +(b.s - a.s).toFixed(2);
    const ch = a.h && b.h ? [["sleep", "Sleep", " hrs"], ["screen", "Screen time", " hrs"], ["activity", "Activity", " hrs"], ["study", "Study", " hrs"], ["unlocks", "Unlocks", ""]]
      .filter((k) => a.h[k[0]] !== b.h[k[0]]).map((k) => { const v = +(b.h[k[0]] - a.h[k[0]]).toFixed(2); return `${k[1]} ${v > 0 ? "+" : ""}${v}${k[2]}`; }) : [];
    return `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Score trend"><polyline points="${h.map((x, i) => `${xs(i).toFixed(1)},${ys(x.s).toFixed(1)}`).join(" ")}" fill="none" stroke="#2563EB" stroke-width="3" stroke-linejoin="round"/>${h.map((x, i) => `<circle cx="${xs(i).toFixed(1)}" cy="${ys(x.s).toFixed(1)}" r="4.5" fill="#4F46E5"><title>${x.d}: ${x.s}</title></circle>`).join("")}</svg>
      <p class="note"><b>Change since last read:</b> <span class="delta ${d > 0 ? "up" : d < 0 ? "dn" : "eq"}">${d > 0 ? "+" : ""}${d.toFixed(2)}</span>${ch.length ? ` after: ${ch.join(", ")}` : a.h && b.h ? " (same habits)" : ""}</p>`;
  }

  function history(score, p) {
    let h = [];
    try { h = JSON.parse(localStorage.getItem("mhs_history") || "[]"); } catch (e) {}
    h.push({ d: new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" }), s: +score.toFixed(2), h: { sleep: p.sleep_hours_per_night, screen: p.avg_daily_usage_hours, activity: p.physical_activity_hours, study: p.study_hours, unlocks: p.daily_unlocks } });
    h = h.slice(-12);
    try { localStorage.setItem("mhs_history", JSON.stringify(h)); } catch (e) {}
    return h;
  }

  function stressCheckinHTML(p) {
    const levels = ["Low", "Medium", "High", "Very High"], idx = Math.max(0, levels.indexOf(p.stress_level));
    const guidance = idx === 0 ? "You reported low stress. Keep the routines that help you feel steady, and make room for breaks and sleep even when things are going well."
      : idx === 1 ? "You reported some stress. Try one small reset today: take a short break, step outside, or split a task into a manageable first step."
      : idx === 2 ? "You reported high stress. Reduce the next task to one small step, protect a short pause, and consider telling someone you trust what is weighing on you."
      : "You reported very high stress. You deserve support. Pause where possible, focus on one immediate manageable need, and reach out to someone you trust or a counsellor. If you feel unsafe, use local urgent support.";
    return `<div class="card stress-card"><div class="stress-head"><div><h3>Your stress check-in</h3><p class="sub">Based on the answer you selected—not a diagnosis or a clinical stress test.</p></div><span class="stress-level level-${idx + 1}">${esc(p.stress_level)}</span></div>
      <div class="stress-meter" role="meter" aria-label="Self-reported stress level: ${esc(p.stress_level)}" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${idx + 1}"><i style="width:${(idx + 1) * 25}%"></i></div>
      <div class="stress-scale"><span>Low</span><span>Very high</span></div><p class="stress-guidance">${esc(guidance)}</p>
      <p class="note">Stress can change from day to day. This check-in is a prompt for reflection, not a health assessment. If stress is persistent or affecting daily life, consider talking with a qualified professional or trusted adult.</p></div>`;
  }

  function renderResults(score, p, rg) {
    const [bLabel, bText] = band(score);
    let plan = rules(p).filter((r) => r[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 4);
    if (!plan.length) plan = [[0, "✨", "Keep doing what works", "Your habits look balanced, and consistency is the best protection.", "Check in with yourself once a week and keep a regular sleep time.", "Stay consistent"]];
    const hist = history(score, p);
    const sims = [["sleep_hours_per_night", "Sleep", 0, 12, 0.5], ["avg_daily_usage_hours", "Screen time", 0, 16, 0.5], ["physical_activity_hours", "Activity", 0, 5, 0.25]];

    $("#results").innerHTML = `<div class="res">${TABS}<div class="pane on" data-p="overview">
    <div class="row2">
      <div class="card score-card">
        <div class="ring-w">
          <svg class="ring" viewBox="0 0 140 140" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A5B4FC"/><stop offset="1" stop-color="#7DD3FC"/></linearGradient></defs>
          <circle class="rt" cx="70" cy="70" r="58"/><circle class="rf" id="rf" cx="70" cy="70" r="58" transform="rotate(-90 70 70)"/></svg>
          <div class="ring-n"><b>${score.toFixed(1)}</b><span>out of 10</span></div>
        </div>
        <h2 class="band">${bLabel}</h2><p>${bText}</p>
        <div class="rng">${rg && rg.lo != null ? `<b>Model range: ${rg.lo.toFixed(1)} to ${rg.hi.toFixed(1)}</b>` : ""}<span>Higher than about ${Math.round(pctile(score))}% of students in our data</span>${rg && rg.lo != null ? `<small>The range comes from the model's decision trees. It is not a guarantee.</small>` : ""}</div>
        <div class="btns"><button type="button" class="btn sm light" id="print">Save as PDF</button><button type="button" class="btn sm light" id="again">Start over</button><button type="button" class="btn sm light" id="dl">Download report</button></div>
      </div>
      <div class="card"><h3>Habit balance</h3><p class="sub">Your habits compared with common healthy ranges.</p>
        ${metrics(p).map((m) => `<div class="m"><span>${m[0]}</span><div class="bar"><i style="width:${Math.min(100, Math.max(3, m[3] * 100))}%"></i></div><b>${m[1]} ${m[2]}<span class="pill s${m[4]}">${LBL[m[4]]}</span></b><small>${m[5]}</small></div>`).join("")}
      </div>
    </div>
    ${stressCheckinHTML(p)}
    ${score < 4.6 || p.stress_level === "Very High" ? `<div class="care"><span aria-hidden="true">💙</span><p><strong>You do not have to handle this alone.</strong> Talking to a friend, family member, counsellor or doctor can help. If you ever feel unsafe, use a helpline in the Support card below.</p></div>` : ""}
    ${topFocus(plan)}<div class="card explain-card"><h3>What influenced this estimate?</h3><p class="sub">These are model associations, not causes or medical advice.</p>
      ${rg.explanations && rg.explanations.length ? `<ul class="help">${rg.explanations.slice(0, 5).map((x) => `<li><b>${esc(x.feature.replaceAll("_", " "))}</b>: ${esc(x.explanation)}</li>`).join("")}</ul>` : `<p class="note">Explanations are available after the advanced model is trained.</p>`}
      <p class="note">Model version: ${esc(rg.modelVersion || "legacy")}${rg.uncertainty ? ` · Range type: ${esc(rg.uncertainty)}` : ""}</p></div><div class="card" id="bench" hidden></div></div><div class="pane" data-p="plan">
    <div class="card"><div class="plan-h"><div><h3>Your action plan</h3><p class="sub" style="margin:0">Start with Priority 1. Tick each step when you have done it.</p></div>
      <div class="plan-p"><span id="plan-t">0 of ${plan.length} steps done</span><div class="bar"><i id="plan-b"></i></div></div></div>
      ${plan.map((r, i) => `<label class="step"><input type="checkbox"><div><h4>${r[1]} ${r[2]}<span class="tag${i === 0 && r[0] ? " top" : ""}">${r[0] ? `Priority ${i + 1}` : "Great job"}</span></h4>
        <p class="why"><b>Why:</b> ${r[3]}</p><p class="do">Do this: ${r[4]}</p><span class="goal">Goal: ${r[5]}</span></div></label>`).join("")}
    </div>
      <div class="card sim"><h3>What if I changed…?</h3><p class="sub">Move a slider to see how the predicted score could change.</p>
        ${sims.map((s) => `<div class="sl"><label>${s[1]}<b id="sv-${s[0]}">${p[s[0]]} hrs</b></label><input type="range" data-k="${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}" value="${p[s[0]]}"></div>`).join("")}
        <div class="sim-out" id="sim-out">Your current score is <span class="big">${score.toFixed(1)}</span></div>
        <p class="note">An estimate from the model, not a promise.</p></div>
${DRIVERS}</div><div class="pane" data-p="myplan">${PLANNER}${PLAN_EXTRAS}${JOURNAL}</div><div class="pane" data-p="tools">
    <div class="row2">
      <div class="card calm"><h3>One-minute calm</h3><p class="sub">Breathe in as the circle grows, out as it shrinks.</p>
        <div class="orb" id="orb"><span id="orb-t">Ready</span></div><div class="timer" id="timer" aria-live="off">1:00</div><div class="btns"><button type="button" class="btn sm light" id="breath">Start</button><button type="button" class="btn sm light" id="addmin">+1 min</button></div></div>${FOCUS}
    </div>${SLEEP}</div><div class="pane" data-p="progress">
    <div class="row2"><div class="card" id="mood">${moodHTML()}</div>
      <div class="card"><h3>Your recent reads</h3><p class="sub">${hist.length > 1 ? "Your score over time on this device." : "Run this again after a few weeks of changes to track your progress."}</p>
        ${trend(hist)}</div>
    </div></div>${supportHTML(p.country)}</div>`;

    requestAnimationFrame(() => requestAnimationFrame(() => { $("#rf").style.strokeDashoffset = 364.4 * (1 - score / 10); }));
    wireResults(score, p, plan);
  }

  function wireResults(score, p, plan) {
    const res = $("#results");
    // action plan progress
    res.querySelectorAll(".step input").forEach((cb) => cb.addEventListener("change", () => {
      cb.closest(".step").classList.toggle("done", cb.checked);
      const all = res.querySelectorAll(".step input"), n = [...all].filter((c) => c.checked).length;
      $("#plan-t").textContent = `${n} of ${all.length} steps done`;
      $("#plan-b").style.width = (n / all.length) * 100 + "%";
    }));
    // what-if simulator
    const sv = {}; let timer = null, token = 0;
    res.querySelectorAll(".sl input").forEach((r) => r.addEventListener("input", () => {
      sv[r.dataset.k] = parseFloat(r.value);
      $("#sv-" + r.dataset.k).textContent = r.value + " hrs";
      clearTimeout(timer);
      const out = $("#sim-out"), my = ++token;
      out.textContent = "Calculating…";
      timer = setTimeout(async () => {
        try {
          const s = (await predict({ ...p, ...sv })).s;
          if (my !== token) return;
          const d = +(s - score).toFixed(2), cls = d > 0 ? "up" : d < 0 ? "dn" : "eq";
          out.innerHTML = `New score <span class="big">${s.toFixed(1)}</span><span class="delta ${cls}">${d > 0 ? "+" : ""}${d.toFixed(2)} vs now</span>`;
        } catch (e) { if (my === token) out.textContent = "Could not calculate right now. Please try again."; }
      }, 700);
    }));
    // breathing with countdown timer
    const orb = $("#orb"), bt = $("#breath"), tm = $("#timer"), orbT = $("#orb-t");
    let bi = null, target = 60, left = 60, t = 0;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const idle = () => { clearInterval(bi); bi = null; orb.classList.remove("in"); orbT.textContent = "Ready"; bt.textContent = "Start"; left = target; tm.textContent = fmt(left); };
    const tick = () => {
      if (left <= 0) { idle(); orbT.textContent = "Well done"; return; }
      if (t % 4 === 0) { const inh = (t / 4) % 2 === 0; orb.classList.toggle("in", inh); orbT.textContent = inh ? "Breathe in" : "Breathe out"; }
      t++; left--; tm.textContent = fmt(left);
    };
    bt.addEventListener("click", () => {
      if (bi) return idle();
      t = 0; left = target; bt.textContent = "Stop"; tick(); bi = setInterval(tick, 1000);
    });
    $("#addmin").addEventListener("click", () => {
      target = Math.min(target + 60, 600);
      left = bi ? Math.min(left + 60, 600) : target;
      tm.textContent = fmt(left);
    });
    // tabs
    const go = (n) => {
      res.querySelectorAll(".tab").forEach((b) => { const on = b.dataset.t === n; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      res.querySelectorAll(".pane").forEach((x) => x.classList.toggle("on", x.dataset.p === n));
    };
    res.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => go(b.dataset.t)));
    res.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));

    // focus timer (sprints and breaks)
    let fm = [50, 10], fph = 0, fleft = 3000, ft = null, fdone = 0;
    const fshow = () => {
      $("#ftime").textContent = fmt(fleft);
      $("#flab").textContent = ft ? (fph ? "Break: step away from your screen" : "Focus: one task only") : (fph ? "Break ready" : "Ready to focus");
      document.title = ft ? `${fmt(fleft)} ${fph ? "Break" : "Focus"}` : TITLE;
    };
    const freset = () => { clearInterval(ft); ft = null; fph = 0; fleft = fm[0] * 60; $("#fgo").textContent = "Start"; fshow(); };
    $("#fmode").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      $("#fmode").querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
      fm = b.dataset.m.split(",").map(Number); freset();
    });
    $("#fgo").addEventListener("click", () => {
      if (ft) { clearInterval(ft); ft = null; $("#fgo").textContent = "Resume"; return fshow(); }
      $("#fgo").textContent = "Pause";
      ft = setInterval(() => {
        if (--fleft <= 0) {
          beep();
          if (fph === 0) $("#fcount").textContent = `Sprints done this session: ${++fdone}`;
          fph = 1 - fph; fleft = fm[fph] * 60;
        }
        fshow();
      }, 1000);
      fshow();
    });
    $("#freset").addEventListener("click", freset);

    // User-set sleep and wake times, with a general recommendation based on the age entered above.
    const sleepPrefs = load("mhs_sleep_schedule", { bedtime: "23:00", wake: "07:00" });
    const bedtimeInput = $("#sleep-bedtime"), wakeInput = $("#sleep-wake");
    bedtimeInput.value = sleepPrefs.bedtime || "23:00"; wakeInput.value = sleepPrefs.wake || "07:00";
    const sleepRange = (age) => age <= 12 ? [9, 12, "children 6–12"] : age <= 18 ? [8, 10, "teens 13–18"] : age >= 65 ? [7, 8, "adults 65+"] : [7, 9, "adults 19–64"];
    const clockText = (mins) => {
      mins = ((mins % 1440) + 1440) % 1440;
      const d = new Date(2000, 0, 1, Math.floor(mins / 60), mins % 60);
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    };
    const updateSleep = () => {
      const [bh, bm] = bedtimeInput.value.split(":").map(Number), [wh, wm] = wakeInput.value.split(":").map(Number);
      if (![bh, bm, wh, wm].every(Number.isFinite)) return;
      const bedMin = bh * 60 + bm, wakeMin = wh * 60 + wm;
      if (bedMin === wakeMin) {
        $("#sleep-summary").innerHTML = `<strong>Choose two different times</strong><span>Your planned bedtime and wake-up time currently match, so there is no sleep duration to estimate.</span>`;
        $("#sleep-guidance").innerHTML = `<li>Set the bedtime and wake-up time you want to try, then review the estimated time in bed and age-based guide.</li>`;
        save("mhs_sleep_schedule", { bedtime: bedtimeInput.value, wake: wakeInput.value }); return;
      }
      let inBed = wakeMin - bedMin; if (inBed <= 0) inBed += 1440;
      const hrs = inBed / 60, [lo, hi, ageBand] = sleepRange(+p.age || 19);
      const targetEarly = clockText(wakeMin - hi * 60), targetLate = clockText(wakeMin - lo * 60);
      let status = hrs < lo ? `Your planned time in bed is below the general ${lo}–${hi} hour range. If it works for you, try moving bedtime earlier or wake-up later.`
        : hrs > hi ? `Your plan allows more time in bed than the general ${lo}–${hi} hour range. Needs vary; consider how rested you feel.`
        : `Your planned time in bed is within the general ${lo}–${hi} hour range. A fairly consistent schedule can make a routine easier to keep.`;
      $("#sleep-summary").innerHTML = `<strong>${hrs.toFixed(1).replace(/\.0$/, "")} hours planned in bed</strong><span>${esc(status)}</span>`;
      $("#sleep-guidance").innerHTML = `<li><b>General guide for ${ageBand}:</b> aim for about ${lo}–${hi} hours of sleep each night.</li>
        <li><b>With your wake-up time:</b> a rough bedtime window is ${targetEarly}–${targetLate}. This is a planning guide, not a precise body-clock prediction.</li>
        <li>Choose a routine you can realistically maintain, allow a calm wind-down, and adjust it based on how rested you feel.</li>`;
      save("mhs_sleep_schedule", { bedtime: bedtimeInput.value, wake: wakeInput.value });
    };
    [bedtimeInput, wakeInput].forEach((x) => x.addEventListener("input", updateSleep)); updateSleep();

    // mood check-in
    $("#mood").addEventListener("click", (e) => {
      const b = e.target.closest(".mood"); if (!b) return;
      const m = moodData(); m[dayKey()] = +b.dataset.v;
      try { localStorage.setItem("mhs_mood", JSON.stringify(m)); } catch (x) {}
      $("#mood").innerHTML = moodHTML();
    });

    // download report
    $("#dl").addEventListener("click", () => {
      const txt = ["Student Mental Wellness Report", `Date: ${new Date().toLocaleDateString()}`, `Predicted score: ${score.toFixed(1)} / 10 (${band(score)[0]})`, "", "Habits:",
        ...metrics(p).map((m) => `- ${m[0]}: ${m[1]} ${m[2]} (${LBL[m[4]]}; ${m[5]})`), "", "Action plan:",
        ...plan.map((r, i) => `${i + 1}. ${r[2]}\n   Do this: ${r[4]}\n   Goal: ${r[5]}`), "", "For information only, not a medical assessment."].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
      a.download = "wellness-report.txt"; a.click(); URL.revokeObjectURL(a.href);
    });
    // what drives your score
    (async () => {
      const L = ["Low", "Medium", "High", "Very High"], si = L.indexOf(p.stress_level);
      const T = [["Sleep 1 hr more", { sleep_hours_per_night: Math.min(12, p.sleep_hours_per_night + 1) }], ["Screen time 1 hr less", { avg_daily_usage_hours: Math.max(0, p.avg_daily_usage_hours - 1) }],
        ["Activity 30 min more", { physical_activity_hours: Math.min(5, p.physical_activity_hours + 0.5) }], ["30 fewer unlocks", { daily_unlocks: Math.max(0, p.daily_unlocks - 30) }]];
      if (si > 0) T.push(["Stress one level lower", { stress_level: L[si - 1] }]);
      try {
        const r = await Promise.all(T.map((t) => predict({ ...p, ...t[1] })));
        const rows = T.map((t, i) => [t[0], +(r[i].s - score).toFixed(2)]).sort((a, b) => b[1] - a[1]), mx = Math.max(...rows.map((x) => Math.abs(x[1])), 0.01);
        $("#drv").innerHTML = `<h3>What drives your score</h3><p class="sub">Estimated change if you improved one thing at a time.</p>${rows.map((x) => `<div class="drv"><span>${x[0]}</span><div class="bar"><i class="${x[1] < 0 ? "neg" : ""}" style="width:${Math.max(3, (Math.abs(x[1]) / mx) * 100)}%"></i></div><b>${x[1] > 0 ? "+" : ""}${x[1].toFixed(2)}</b></div>`).join("")}<p class="note">Model estimates, not promises. A value near zero means little effect for you.</p>`;
      } catch (e) { $("#drv").hidden = true; }
    })();

    // compare with similar students (needs the updated backend)
    (async () => {
      try {
        const key = ALIAS[String(p.country).trim().toLowerCase()] || p.country;
        const r = await fetch(`${API}/benchmark?age=${p.age}&country=${encodeURIComponent(key)}&academic_level=${encodeURIComponent(p.academic_level)}`);
        const d = await r.json();
        if (!r.ok || !d.n) return;
        const u = (v, x) => `${(+v).toFixed(1)}${x ? " " + x : ""}`;
        const rows = [["Score", score, d.score, ""], ["Sleep", p.sleep_hours_per_night, d.sleep, "hrs"], ["Screen time", p.avg_daily_usage_hours, d.screen, "hrs"], ["Activity", p.physical_activity_hours, d.activity, "hrs"], ["Study", p.study_hours, d.study, "hrs"], ["Unlocks", p.daily_unlocks, d.unlocks, ""]];
        $("#bench").innerHTML = `<h3>How you compare</h3><p class="sub">Average of ${d.n} ${esc(d.basis)}.</p><div class="cmp hd"><span></span><b>You</b><b>Similar</b></div>${rows.map((x) => `<div class="cmp"><span>${x[0]}</span><b>${u(x[1], x[3])}</b><b>${u(x[2], x[3])}</b></div>`).join("")}`;
        $("#bench").hidden = false;
      } catch (e) {}
    })();

    // Personal daily and weekly planning tools. User data remains in this browser.
    const PK = "mhs_plan", EK = "mhs_energy_checkin", RK = "mhs_reflections";
    let pview = "today", editingId = null;
    const selectedDays = () => [...$("#pdays").querySelectorAll(".day.on")].map((b) => +b.dataset.d);
    const setFormDays = (days) => $("#pdays").querySelectorAll(".day").forEach((b) => { const on = days.includes(+b.dataset.d); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const resetPlanForm = () => { editingId = null; $("#ptext").value = ""; $("#ptime").value = ""; $("#pduration").value = ""; $("#pnote").value = ""; $("#pcat").value = PLAN_CATEGORIES[0]; $("#padd").textContent = "Add to my plan"; $("#pcancel-edit").hidden = true; };
    const energyGuidance = ["Today may call for a gentler pace. Pick one important task, shorten it if you can, and protect a real rest break.", "Consider keeping the essentials and moving one optional task. A short pause can help you reset.", "A steady pace can work well. Keep breaks and meals in your plan instead of filling every gap.", "You may have room for a little more today, but leave some buffer so the plan stays flexible.", "Use your energy for what matters most, and still build in recovery time."];
    const savedEnergy = load(EK, {}), todayEnergy = savedEnergy[dayKey()] || "";
    $("#energy-select").value = todayEnergy;
    if (todayEnergy) $("#energy-guidance").textContent = energyGuidance[+todayEnergy - 1];
    $("#energy-select").addEventListener("change", () => {
      const e = load(EK, {}), v = $("#energy-select").value;
      if (v) { e[dayKey()] = +v; $("#energy-guidance").textContent = energyGuidance[+v - 1]; }
      else { delete e[dayKey()]; $("#energy-guidance").textContent = "A quick check-in can help you make a plan that fits today."; }
      save(EK, e);
    });
    const streak = (t) => {
      let n = 0;
      for (let i = 0; i < 60; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (!t.days.includes((d.getDay() + 6) % 7)) continue; if (t.log && t.log[dk(d)]) n++; else if (i) break; }
      return n > 1 ? `🔥 ${n}-day streak` : "";
    };
    const dueOn = (t, date, dayIndex) => (t.days.includes(dayIndex) && !(t.rescheduled && t.rescheduled[date])) || (t.extraDates || []).includes(date);
    function planRender() {
      const P = load(PK, []), wk = weekDates(), today = dayKey(), ti = (new Date().getDay() + 6) % 7;
      if (pview === "today") {
        const L = P.filter((t) => dueOn(t, today, ti)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99")), dn = L.filter((t) => t.log && t.log[today]).length;
        $("#plist").innerHTML = L.length ? L.map((t) => `<div class="tr${t.log && t.log[today] ? " done" : ""}"><input type="checkbox" data-id="${esc(t.id)}" data-d="${today}"${t.log && t.log[today] ? " checked" : ""} aria-label="${esc(t.t)}"><span class="task-copy">${t.time ? `<b>${esc(t.time)}</b>` : ""}<strong>${esc(t.t)}</strong><small>${esc(t.category || "Personal")}${t.duration ? ` · ${esc(t.duration)} min` : ""}${t.note ? ` · ${esc(t.note)}` : ""}</small></span><em>${streak(t)}</em><div class="task-actions"><button type="button" class="mini-action" data-edit="${esc(t.id)}">Edit</button>${!(t.log && t.log[today]) ? `<button type="button" class="mini-action" data-move="${esc(t.id)}">Move to tomorrow</button>` : ""}<button type="button" class="del" data-del="${esc(t.id)}" aria-label="Delete activity">✕</button></div></div>`).join("")
          + `<div class="plan-p" style="margin-top:14px"><span>${dn} of ${L.length} completed today — adjust or reschedule anything that didn’t fit.</span><div class="bar"><i style="width:${(dn / L.length) * 100}%"></i></div></div>`
          : `<p class="note">${P.length ? "Nothing planned for today. You can rest, or add something that supports you." : "No activities yet. Add your first one above, use an optional starter, or import an action-plan step."}</p>`;
        return;
      }
      let tot = 0, done = 0;
      const rows = P.map((t) => `<div class="pr"><span class="week-task"><b>${esc(t.t)}</b><small>${esc(t.category || "Personal")}${t.time ? ` · ${esc(t.time)}` : ""}${t.duration ? ` · ${esc(t.duration)} min` : ""}${t.note ? ` · ${esc(t.note)}` : ""}</small></span>${wk.map((d, i) => {
        if (!dueOn(t, d, i)) return "<i>·</i>";
        tot++; const on = !!(t.log && t.log[d]); if (on) done++;
        return `<input type="checkbox" data-id="${esc(t.id)}" data-d="${d}"${on ? " checked" : ""}${d > today ? " disabled" : ""} aria-label="${esc(t.t)} ${DAYS[i]}">`;
      }).join("")}<span class="week-actions"><button type="button" class="mini-action" data-edit="${esc(t.id)}">Edit</button><button type="button" class="del" data-del="${esc(t.id)}" aria-label="Delete activity">✕</button></span></div>`).join("");
      $("#plist").innerHTML = P.length ? `<div class="week-scroll"><div class="week-table"><div class="pr hd"><span>This week</span>${DAYS.map((d, i) => `<b class="${wk[i] === today ? "td" : ""}">${d[0]}</b>`).join("")}<span></span></div>${rows}</div></div><div class="plan-p" style="margin-top:14px"><span>${done} of ${tot} checked off this week — missed items can be moved, edited, or left for another day.</span><div class="bar"><i style="width:${tot ? (done / tot) * 100 : 0}%"></i></div></div>`
        : `<p class="note">No activities yet. Add an activity above or choose an optional starter routine.</p>`;
    }
    $("#pview").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      pview = b.dataset.v; $("#pview").querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b)); planRender();
    });
    $("#pdays").addEventListener("click", (e) => { const b = e.target.closest(".day"); if (b) { b.classList.toggle("on"); b.setAttribute("aria-pressed", b.classList.contains("on")); } });
    $("#pideas").addEventListener("click", (e) => { const b = e.target.closest("[data-idea]"); if (b) { $("#ptext").value = b.dataset.idea; $("#ptext").focus(); } });
    $("#padd").addEventListener("click", () => {
      const t = $("#ptext").value.trim(), days = selectedDays(), duration = $("#pduration").value.trim(), err = $("#plan-error"); err.hidden = true;
      if (!t) { err.textContent = "Add an activity or habit to your plan first."; err.hidden = false; $("#ptext").focus(); return; }
      if (!days.length) { err.textContent = "Choose at least one day for this activity."; err.hidden = false; return; }
      if (duration && (+duration < 1 || +duration > 1440)) { err.textContent = "Duration must be between 1 and 1,440 minutes."; err.hidden = false; $("#pduration").focus(); return; }
      const P = load(PK, []), fields = { t: t.slice(0, 80), category: $("#pcat").value, duration: duration ? +duration : "", note: $("#pnote").value.trim().slice(0, 100), time: $("#ptime").value, days };
      if (editingId) { const old = P.find((x) => x.id === editingId); if (old) Object.assign(old, fields); $("#plan-status").textContent = "Activity updated. Adjust your plan whenever you need."; }
      else { P.push({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), ...fields, log: {} }); $("#plan-status").textContent = "Activity added to your plan."; }
      save(PK, P); resetPlanForm(); planRender();
    });
    $("#pcancel-edit").addEventListener("click", resetPlanForm);
    $("#ptext").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#padd").click(); });
    $("#plist").addEventListener("change", (e) => {
      const c = e.target; if (!c.dataset.id) return;
      const P = load(PK, []), t = P.find((x) => x.id === c.dataset.id); if (!t) return;
      t.log ||= {}; if (c.checked) t.log[c.dataset.d] = true; else delete t.log[c.dataset.d]; save(PK, P); planRender();
    });
    $("#plist").addEventListener("click", (e) => {
      const move = e.target.closest("[data-move]");
      if (move) {
        const P = load(PK, []), t = P.find((x) => x.id === move.dataset.move); if (!t) return;
        const today = dayKey(), tomorrowDate = new Date(); tomorrowDate.setDate(tomorrowDate.getDate() + 1); const tomorrow = dk(tomorrowDate);
        t.rescheduled ||= {}; t.rescheduled[today] = true; t.extraDates ||= []; if (!t.extraDates.includes(tomorrow)) t.extraDates.push(tomorrow);
        save(PK, P); $("#plan-status").textContent = "Moved just this occurrence to tomorrow. Your repeating schedule is unchanged."; planRender(); return;
      }
      const edit = e.target.closest("[data-edit]");
      if (edit) {
        const t = load(PK, []).find((x) => x.id === edit.dataset.edit); if (!t) return;
        editingId = t.id; $("#ptext").value = t.t; $("#pcat").value = PLAN_CATEGORIES.includes(t.category) ? t.category : "Other";
        $("#ptime").value = t.time || ""; $("#pduration").value = t.duration || ""; $("#pnote").value = t.note || ""; setFormDays(t.days || []);
        $("#padd").textContent = "Save changes"; $("#pcancel-edit").hidden = false; $("#plan-status").textContent = "Editing this activity. Save your changes or cancel."; $("#ptext").scrollIntoView({ behavior: "smooth", block: "center" }); return;
      }
      const del = e.target.closest("[data-del]"); if (del) { save(PK, load(PK, []).filter((x) => x.id !== del.dataset.del)); $("#plan-status").textContent = "Activity removed."; planRender(); }
    });
    $("#pimport").addEventListener("click", () => {
      const P = load(PK, []); plan.filter((r) => r[0] > 0).forEach((r) => { const t = r[4].slice(0, 80); if (!P.some((x) => x.t === t)) P.push({ id: Date.now() + Math.random().toString(36).slice(2, 6), t, category: "Self-care", note: "", days: [0, 1, 2, 3, 4, 5, 6], log: {} }); });
      save(PK, P); planRender(); $("#plan-status").textContent = "Action-plan ideas added. Edit or remove anything that doesn’t fit.";
    });
    $("#template-add").addEventListener("click", () => {
      const days = selectedDays(); if (!days.length) { $("#plan-status").textContent = "Choose one or more days above before adding a starter."; return; }
      const P = load(PK, []), name = $("#template-select").value;
      STARTER_ROUTINES[name].forEach(([t, time, duration, category]) => { if (!P.some((x) => x.t === t && x.time === time && x.days.join(",") === days.join(","))) P.push({ id: String(Date.now()) + Math.random().toString(36).slice(2, 7), t, time, duration, category, note: "", days: [...days], log: {} }); });
      save(PK, P); planRender(); $("#plan-status").textContent = `${name} starter added. Open any activity to edit or delete it.`;
    });
    const timeString = (mins) => `${String(Math.floor((mins % 1440) / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    $("#buffer-add").addEventListener("click", () => {
      const days = selectedDays(), start = $("#buffer-start").value, total = +$("#buffer-total").value, every = +$("#buffer-every").value, breakLen = +$("#buffer-break").value;
      if (!days.length || !start || total < 20 || total > 360 || every < 15 || every > 120 || breakLen < 5 || breakLen > 30) { $("#plan-status").textContent = "Choose schedule days and check the start time and focus/break values."; return; }
      const [h, m] = start.split(":").map(Number); let elapsed = 0, clock = h * 60 + m, count = 0; const P = load(PK, []);
      const appendBlock = (title, duration, category, at) => {
        const shift = Math.floor(at / 1440), daysForBlock = days.map((d) => (d + shift) % 7), time = timeString(at);
        P.push({ id: String(Date.now()) + Math.random().toString(36).slice(2, 8), t: title, category, duration, time, note: "Part of a planned focus session", days: daysForBlock, log: {} }); count++;
      };
      while (elapsed < total) {
        const focus = Math.min(every, total - elapsed); appendBlock("Focused work or study", focus, "Study / work", clock); elapsed += focus; clock += focus;
        if (elapsed < total) { appendBlock("Screen-free break", breakLen, "Break", clock); clock += breakLen; }
      }
      save(PK, P); planRender(); $("#plan-status").textContent = `${count} focus and break blocks added. Edit or reschedule them to suit your day.`;
    });

    // Optional browser notifications; they only run while this page is open.
    const REMK = "mhs_reminders", reminderSettings = load(REMK, { enabled: false, quietStart: "22:00", quietEnd: "07:00" });
    $("#quiet-start").value = reminderSettings.quietStart || "22:00"; $("#quiet-end").value = reminderSettings.quietEnd || "07:00";
    let reminderTimer = null;
    const updateReminderUI = (message) => {
      $("#reminder-enable").hidden = !!reminderSettings.enabled; $("#reminder-disable").hidden = !reminderSettings.enabled;
      $("#reminder-status").textContent = message || (reminderSettings.enabled ? "Enabled — page must stay open." : "Not enabled");
    };
    const reminderQuiet = (nowMins) => {
      const [sh, sm] = $("#quiet-start").value.split(":").map(Number), [eh, em] = $("#quiet-end").value.split(":").map(Number), start = sh * 60 + sm, end = eh * 60 + em;
      if (start === end) return false;
      return start < end ? nowMins >= start && nowMins < end : nowMins >= start || nowMins < end;
    };
    const checkReminders = () => {
      if (!reminderSettings.enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, date = dayKey(), ti = (now.getDay() + 6) % 7;
      if (reminderQuiet(now.getHours() * 60 + now.getMinutes())) return;
      const P = load(PK, []), sent = load("mhs_reminder_sent", []);
      P.filter((t) => t.time === hhmm && dueOn(t, date, ti) && !(t.log && t.log[date])).forEach((t) => {
        const key = `${date}_${t.id}`; if (sent.includes(key)) return;
        try { new Notification("Planned activity", { body: `${t.t}${t.duration ? ` · ${t.duration} min` : ""}. Your plan is flexible—adjust it if needed.` }); sent.push(key); }
        catch (e) { $("#reminder-status").textContent = "The browser could not show a reminder."; }
      });
      save("mhs_reminder_sent", sent.slice(-500));
    };
    const startReminderChecks = () => { clearInterval(reminderTimer); if (reminderSettings.enabled) { reminderTimer = setInterval(checkReminders, 30000); checkReminders(); } };
    $("#reminder-enable").addEventListener("click", async () => {
      if (typeof Notification === "undefined") { updateReminderUI("Notifications aren’t available in this browser."); return; }
      let permission = Notification.permission;
      if (permission === "default") permission = await Notification.requestPermission();
      if (permission !== "granted") { updateReminderUI(permission === "denied" ? "Notifications are blocked in browser settings." : "Permission was not granted; reminders remain off."); return; }
      reminderSettings.enabled = true; reminderSettings.quietStart = $("#quiet-start").value; reminderSettings.quietEnd = $("#quiet-end").value; save(REMK, reminderSettings); updateReminderUI("Enabled — page must stay open; quiet hours are respected."); startReminderChecks();
    });
    $("#reminder-disable").addEventListener("click", () => { reminderSettings.enabled = false; save(REMK, reminderSettings); clearInterval(reminderTimer); updateReminderUI("Reminders are off."); });
    [$("#quiet-start"), $("#quiet-end")].forEach((input) => input.addEventListener("change", () => { reminderSettings.quietStart = $("#quiet-start").value; reminderSettings.quietEnd = $("#quiet-end").value; save(REMK, reminderSettings); }));
    updateReminderUI(); startReminderChecks();

    // Weekly reflection stored by Monday's date.
    const weekKey = weekDates()[0], reflectionData = load(RK, {}), reflection = reflectionData[weekKey] || {};
    $("#reflect-win").value = reflection.win || ""; $("#reflect-hard").value = reflection.hard || ""; $("#reflect-next").value = reflection.next || "";
    const showReflections = () => { const R = load(RK, {}); $("#reflection-history").innerHTML = Object.entries(R).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 4).map(([d, x]) => `<div class="reflection-item"><b>Week of ${esc(d)}</b>${x.win ? `<p><strong>Win:</strong> ${esc(x.win)}</p>` : ""}${x.hard ? `<p><strong>Challenge:</strong> ${esc(x.hard)}</p>` : ""}${x.next ? `<p><strong>Next step:</strong> ${esc(x.next)}</p>` : ""}</div>`).join("") || "<p class=\"note\">Your saved reflections will appear here.</p>"; };
    $("#reflect-save").addEventListener("click", () => {
      const R = load(RK, {}); R[weekKey] = { win: $("#reflect-win").value.trim().slice(0, 280), hard: $("#reflect-hard").value.trim().slice(0, 280), next: $("#reflect-next").value.trim().slice(0, 280) };
      save(RK, R); $("#reflect-status").textContent = "Saved on this device."; showReflections();
    }); showReflections();

    // Local JSON backup for plans and check-ins; restore validates and sanitizes imported activities.
    const backupKeys = [PK, "mhs_sleep_schedule", EK, RK, "mhs_mood"];
    $("#backup-export").addEventListener("click", () => {
      const data = {}; backupKeys.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) { try { data[k] = JSON.parse(v); } catch (e) {} } });
      const blob = new Blob([JSON.stringify({ app: "student-wellness-local", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "wellness-plan-backup.json"; a.click(); URL.revokeObjectURL(a.href); $("#backup-status").textContent = "Backup downloaded. Keep the file somewhere private.";
    });
    $("#backup-file").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      try {
        const payload = JSON.parse(await file.text()), data = payload && payload.data;
        if (payload.app !== "student-wellness-local" || payload.version !== 1 || !data || !Array.isArray(data[PK])) throw new Error("This does not look like a supported wellness backup.");
        const dateOk = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || ""), safeObject = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
        const cleanPlan = data[PK].map((raw, i) => {
          const x = safeObject(raw);
          const days = [...new Set((Array.isArray(x.days) ? x.days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d < 7))];
          return { id: String(x.id || `restore-${i}-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48), t: String(x.t || "").slice(0, 80), category: PLAN_CATEGORIES.includes(x.category) ? x.category : "Other", duration: Number.isFinite(+x.duration) && +x.duration > 0 && +x.duration <= 1440 ? +x.duration : "", time: /^\d{2}:\d{2}$/.test(x.time || "") ? x.time : "", note: String(x.note || "").slice(0, 100), days, log: Object.fromEntries(Object.entries(safeObject(x.log)).filter(([d, v]) => dateOk(d) && v === true)), rescheduled: Object.fromEntries(Object.entries(safeObject(x.rescheduled)).filter(([d, v]) => dateOk(d) && v === true)), extraDates: (Array.isArray(x.extraDates) ? x.extraDates : []).filter(dateOk) };
        }).filter((x) => x.t && x.days.length);
        if (!window.confirm("Restoring will replace the saved plan and supported check-ins in this browser. Continue?")) { $("#backup-status").textContent = "Restore canceled. Your current data was not changed."; e.target.value = ""; return; }
        save(PK, cleanPlan);
        const sleep = safeObject(data.mhs_sleep_schedule); if (/^\d{2}:\d{2}$/.test(sleep.bedtime || "") && /^\d{2}:\d{2}$/.test(sleep.wake || "")) save("mhs_sleep_schedule", sleep);
        const energy = Object.fromEntries(Object.entries(safeObject(data[EK])).filter(([d, v]) => dateOk(d) && Number.isInteger(+v) && +v >= 1 && +v <= 5)); save(EK, energy);
        const reflections = Object.fromEntries(Object.entries(safeObject(data[RK])).filter(([d]) => dateOk(d)).map(([d, raw]) => { const x = safeObject(raw); return [d, { win: String(x.win || "").slice(0, 280), hard: String(x.hard || "").slice(0, 280), next: String(x.next || "").slice(0, 280) }]; })); save(RK, reflections);
        const mood = Object.fromEntries(Object.entries(safeObject(data.mhs_mood)).filter(([d, v]) => dateOk(d) && Number.isInteger(+v) && +v >= 1 && +v <= 5)); save("mhs_mood", mood);
        planRender(); showReflections(); $("#backup-status").textContent = `Restored ${cleanPlan.length} activities and supported check-ins. You can edit them now.`;
      } catch (error) { $("#backup-status").textContent = error.message || "Could not read that backup file."; }
      e.target.value = "";
    });
    planRender();

    // private journal
    const JK = "mhs_journal";
    const jRender = () => {
      $("#jlist").innerHTML = load(JK, []).slice(0, 5).map((n) => `<div class="je"><div><b>${esc(n.d)}</b><button type="button" class="del" data-jd="${n.id}" aria-label="Delete note">✕</button></div><p>${esc(n.t)}</p></div>`).join("") || `<p class="note">Nothing saved yet.</p>`;
    };
    $("#jsave").addEventListener("click", () => {
      const t = $("#jtext").value.trim(); if (!t) return;
      const J = load(JK, []); J.unshift({ id: String(Date.now()), d: new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }), t: t.slice(0, 500) });
      save(JK, J.slice(0, 50)); $("#jtext").value = ""; jRender();
    });
    $("#jlist").addEventListener("click", (e) => { const b = e.target.closest("[data-jd]"); if (b) { save(JK, load(JK, []).filter((x) => x.id !== b.dataset.jd)); jRender(); } });
    jRender();
    $("#print").addEventListener("click", () => window.print());
    $("#again").addEventListener("click", () => { clearInterval(ft); clearInterval(bi); document.title = TITLE; step = 0; renderStep(); show("wizard"); });
  }

  // ---------- languages (add a new language by adding an entry to I18N) ----------
  const HI = {
    "Student Mental Wellness Prediction": "छात्र मानसिक स्वास्थ्य पूर्वानुमान", "Your Mind, Your Patterns, Your Wellbeing": "आपका मन, आपकी आदतें, आपकी भलाई",
    "Discover how your daily habits, screen time, sleep, and stress shape your overall wellbeing — powered by data, designed to bring clarity.": "जानिए कि आपकी रोज़मर्रा की आदतें, स्क्रीन टाइम, नींद और तनाव आपकी समग्र भलाई को कैसे आकार देते हैं — डेटा पर आधारित, स्पष्टता लाने के लिए बनाया गया।",
    "3 short steps": "3 छोटे चरण", "About 1 minute": "लगभग 1 मिनट", "Personal action plan": "आपकी निजी कार्य योजना",
    "Reading your patterns…": "आपकी आदतें पढ़ी जा रही हैं…", "The first read can take up to a minute while the server wakes up.": "सर्वर चालू होने में पहली बार एक मिनट तक लग सकता है।",
    "For information only, not a medical or clinical assessment. If you are struggling, please talk to someone you trust or a professional.": "यह केवल जानकारी के लिए है, चिकित्सकीय आकलन नहीं। यदि आप परेशान हैं, तो किसी भरोसेमंद व्यक्ति या विशेषज्ञ से बात करें।",
    "Tell us about you": "अपने बारे में बताइए", "Basic details help the model compare you with similar students.": "बुनियादी जानकारी मॉडल को आपकी तुलना समान छात्रों से करने में मदद करती है।",
    "Your digital life": "आपका डिजिटल जीवन", "Move the sliders to match a typical day.": "एक सामान्य दिन के अनुसार स्लाइडर चलाइए।",
    "Lifestyle and stress": "जीवनशैली और तनाव", "Be honest. This is only for your own insight.": "ईमानदारी से बताइए। यह सिर्फ़ आपकी अपनी समझ के लिए है।",
    "Age": "आयु", "Gender": "लिंग", "Country": "देश", "Academic level": "शैक्षणिक स्तर", "Most-used platform": "सबसे ज़्यादा इस्तेमाल होने वाला प्लेटफ़ॉर्म", "Main reason you use it": "इस्तेमाल का मुख्य कारण",
    "Daily screen time": "रोज़ का स्क्रीन टाइम", "Phone unlocks per day": "रोज़ फ़ोन अनलॉक करने की संख्या", "Sleep per night": "रात की नींद", "Study per day": "रोज़ की पढ़ाई",
    "Physical activity per day": "रोज़ की शारीरिक गतिविधि", "How stressed do you feel?": "आप कितना तनाव महसूस करते हैं?",
    "Male": "पुरुष", "Female": "महिला", "High School": "हाई स्कूल", "Undergraduate": "स्नातक", "Graduate": "स्नातकोत्तर", "Networking": "नेटवर्किंग", "Education": "शिक्षा", "Entertainment": "मनोरंजन", "News": "समाचार",
    "Low": "कम", "Medium": "मध्यम", "High": "ज़्यादा", "Very High": "बहुत ज़्यादा", "Choose one": "चुनिए", "e.g. 20": "जैसे 20", "e.g. India": "जैसे भारत",
    "Back": "वापस", "Next": "आगे", "Show my insights": "मेरे नतीजे दिखाइए", "Enter your age.": "अपनी आयु लिखिए।", "Please choose or enter a value.": "कृपया चुनिए या लिखिए।",
    "Overview": "सारांश", "Action plan": "कार्य योजना", "My plan": "मेरी योजना", "Tools": "साधन", "Progress": "प्रगति",
    "out of 10": "10 में से", "Needs attention": "ध्यान चाहिए", "Balanced": "संतुलित", "Thriving": "बहुत अच्छा",
    "Your habits point to a lot of strain right now. A few small changes can help quickly.": "आपकी आदतें अभी काफ़ी दबाव दिखा रही हैं। कुछ छोटे बदलाव जल्दी मदद कर सकते हैं।",
    "Your rhythm looks fairly steady, with room to recover and reset.": "आपकी दिनचर्या काफ़ी स्थिर दिखती है, और सुधार की गुंजाइश है।",
    "Your habits point to a well-supported, resilient baseline. Keep it up.": "आपकी आदतें एक मज़बूत और सहारा देने वाली बुनियाद दिखाती हैं। ऐसे ही बनाए रखिए।",
    "Save as PDF": "PDF सहेजें", "Start over": "फिर से शुरू करें", "Download report": "रिपोर्ट डाउनलोड करें",
    "Habit balance": "आदतों का संतुलन", "Your habits compared with common healthy ranges.": "आपकी आदतें सामान्य स्वस्थ सीमा के मुकाबले।",
    "Sleep": "नींद", "Screen time": "स्क्रीन टाइम", "Activity": "गतिविधि", "Study": "पढ़ाई", "Unlocks": "अनलॉक", "On track": "सही दिशा में", "Improve": "सुधारें",
    "Goal: 7 to 9 hrs": "लक्ष्य: 7 से 9 घंटे", "Goal: under 3 hrs": "लक्ष्य: 3 घंटे से कम", "Goal: about 1 hr": "लक्ष्य: लगभग 1 घंटा", "Goal: balanced, with breaks": "लक्ष्य: संतुलित, ब्रेक के साथ", "Goal: under 80 a day": "लक्ष्य: रोज़ 80 से कम",
    "You do not have to handle this alone.": "आपको यह अकेले नहीं झेलना है।",
    "Talking to a friend, family member, counsellor or doctor can help. If you ever feel unsafe, use a helpline in the Support card below.": "किसी दोस्त, परिवार के सदस्य, काउंसलर या डॉक्टर से बात करना मदद कर सकता है। अगर कभी असुरक्षित महसूस हो, तो नीचे सहायता कार्ड की हेल्पलाइन का उपयोग करें।",
    "Your top focus areas": "आपके मुख्य सुधार क्षेत्र", "The changes most likely to help you first.": "वे बदलाव जो सबसे पहले मदद कर सकते हैं।", "See my action plan": "मेरी कार्य योजना देखें",
    "Improve your sleep": "अपनी नींद सुधारें", "Cut back screen time": "स्क्रीन टाइम घटाएँ", "Deal with your stress early": "तनाव से जल्दी निपटें", "Check your phone less often": "फ़ोन कम बार देखें",
    "Move a little every day": "रोज़ थोड़ा चलें-फिरें", "Add real breaks to study": "पढ़ाई में असली ब्रेक जोड़ें", "Use social media on purpose": "सोशल मीडिया सोच-समझकर इस्तेमाल करें", "Keep doing what works": "जो काम कर रहा है, वही करते रहें",
    "Sleep is when your brain recovers from stress. Short sleep is one of the strongest links to low mood.": "नींद में दिमाग तनाव से उबरता है। कम नींद खराब मूड से सबसे मज़बूती से जुड़ी बातों में से एक है।",
    "Long hours on social media crowd out sleep, study and real conversations.": "सोशल मीडिया पर लंबा समय नींद, पढ़ाई और असली बातचीत की जगह ले लेता है।",
    "Stress that goes unaddressed tends to damage sleep and focus, which then raises stress further.": "अनदेखा तनाव नींद और ध्यान को बिगाड़ता है, जिससे तनाव और बढ़ता है।",
    "Frequent checking breaks your focus and keeps your mind on alert.": "बार-बार फ़ोन देखना ध्यान तोड़ता है और दिमाग को सतर्क बनाए रखता है।",
    "Even short walks lift mood and lower stress.": "छोटी सैर भी मूड सुधारती है और तनाव घटाती है।", "Long study days without rest lower focus and raise stress.": "बिना आराम के लंबी पढ़ाई ध्यान घटाती और तनाव बढ़ाती है।",
    "Scrolling for fun fills time but rarely refills energy.": "मज़े के लिए स्क्रॉल करना समय भरता है, पर ऊर्जा कम ही लौटाता है।", "Your habits look balanced, and consistency is the best protection.": "आपकी आदतें संतुलित दिखती हैं, और नियमितता सबसे अच्छा बचाव है।",
    "Pick a fixed wake-up time and put your phone away 45 minutes before bed.": "जागने का समय तय रखें और सोने से 45 मिनट पहले फ़ोन दूर रख दें।",
    "Set an app timer 30 minutes below your average and turn off non-essential notifications.": "ऐप टाइमर अपने औसत से 30 मिनट कम पर लगाएँ और गैर-ज़रूरी नोटिफ़िकेशन बंद करें।",
    "Try the breathing exercise below, then tell one person you trust how you feel.": "नीचे दिया साँस का अभ्यास करें, फिर किसी एक भरोसेमंद व्यक्ति को बताएँ कि आप कैसा महसूस कर रहे हैं।",
    "Check your phone only at set times, for example after each study block.": "फ़ोन सिर्फ़ तय समय पर देखें, जैसे हर पढ़ाई सत्र के बाद।",
    "Walk for 15 minutes after lunch or dinner, and add 5 minutes each week.": "खाने के बाद 15 मिनट टहलें, और हर हफ़्ते 5 मिनट बढ़ाएँ।",
    "Study for 50 minutes, then rest for 10 minutes away from screens.": "50 मिनट पढ़ें, फिर 10 मिनट स्क्रीन से दूर आराम करें।",
    "Swap one scroll session a day for music, a hobby or a call with a friend.": "रोज़ एक स्क्रॉलिंग सत्र की जगह संगीत, कोई शौक़ या दोस्त से बातचीत रखें।",
    "Check in with yourself once a week and keep a regular sleep time.": "हफ़्ते में एक बार खुद से हाल पूछें और सोने का समय नियमित रखें।",
    "7 to 9 hours a night": "रात में 7 से 9 घंटे", "Under 3 hours a day": "रोज़ 3 घंटे से कम", "Talk to someone this week": "इस हफ़्ते किसी से बात करें", "Under 80 unlocks a day": "रोज़ 80 से कम अनलॉक",
    "About 1 hour of movement a day": "रोज़ लगभग 1 घंटा चलना-फिरना", "A break every hour": "हर घंटे पर ब्रेक", "One offline break a day": "रोज़ एक ऑफ़लाइन ब्रेक", "Stay consistent": "नियमित बने रहें",
    "Your action plan": "आपकी कार्य योजना", "Start with Priority 1. Tick each step when you have done it.": "प्राथमिकता 1 से शुरू करें। हर कदम पूरा होने पर टिक करें।", "Great job": "शाबाश", "Why:": "क्यों:",
    "What if I changed…?": "अगर मैं बदलूँ तो…?", "Move a slider to see how the predicted score could change.": "स्लाइडर चलाकर देखिए कि अनुमानित स्कोर कैसे बदल सकता है।", "Calculating…": "गणना हो रही है…",
    "Your current score is": "आपका मौजूदा स्कोर है", "New score": "नया स्कोर", "An estimate from the model, not a promise.": "यह मॉडल का अनुमान है, वादा नहीं।",
    "What drives your score": "आपके स्कोर को क्या प्रभावित करता है", "Estimated change if you improved one thing at a time.": "एक-एक चीज़ सुधारने पर अनुमानित बदलाव।",
    "Sleep 1 hr more": "1 घंटा ज़्यादा नींद", "Screen time 1 hr less": "1 घंटा कम स्क्रीन टाइम", "Activity 30 min more": "30 मिनट ज़्यादा गतिविधि", "30 fewer unlocks": "30 कम अनलॉक", "Stress one level lower": "तनाव एक स्तर कम",
    "Model estimates, not promises. A value near zero means little effect for you.": "मॉडल के अनुमान हैं, वादे नहीं। शून्य के पास मान का मतलब है कि आप पर असर कम है।",
    "How you compare": "आपकी तुलना", "You": "आप", "Similar": "समान", "Score": "स्कोर",
    "One-minute calm": "एक मिनट की शांति", "Breathe in as the circle grows, out as it shrinks.": "घेरा बढ़ने पर साँस अंदर लें, घटने पर बाहर छोड़ें।", "Ready": "तैयार", "Start": "शुरू", "Stop": "रोकें", "+1 min": "+1 मिनट",
    "Breathe in": "साँस अंदर लें", "Breathe out": "साँस बाहर छोड़ें", "Well done": "बहुत बढ़िया",
    "Focus timer": "फ़ोकस टाइमर", "Study in short sprints with real breaks.": "छोटे सत्रों में पढ़ें, बीच में असली ब्रेक लें।", "Ready to focus": "फ़ोकस के लिए तैयार", "Focus: one task only": "फ़ोकस: एक समय में एक काम",
    "Break: step away from your screen": "ब्रेक: स्क्रीन से दूर हटें", "Break ready": "ब्रेक तैयार", "Pause": "रुकें", "Resume": "जारी रखें", "Reset": "रीसेट",
    "Sleep planner": "नींद योजनाकार", "Pick when you must wake up. We suggest bedtimes that end a full sleep cycle.": "बताइए कब जागना है। हम ऐसे सोने के समय सुझाएँगे जो पूरा नींद-चक्र खत्म करें।",
    "Wake-up time": "जागने का समय", "Includes about 15 minutes to fall asleep.": "इसमें नींद आने के लगभग 15 मिनट शामिल हैं।",
    "Daily mood check-in": "रोज़ का मूड चेक-इन", "How do you feel today? One tap, once a day.": "आज आप कैसा महसूस कर रहे हैं? दिन में एक बार, एक टैप।", "Last 7 days, saved on this device only.": "पिछले 7 दिन, केवल इसी डिवाइस पर सहेजे गए।",
    "Your recent reads": "आपके हाल के नतीजे", "Your score over time on this device.": "इस डिवाइस पर समय के साथ आपका स्कोर।", "Run this again after a few weeks of changes to track your progress.": "कुछ हफ़्तों के बदलाव के बाद इसे फिर चलाइए और प्रगति देखिए।",
    "Your trend line appears after your second read.": "दूसरी बार चलाने के बाद आपकी ट्रेंड लाइन दिखेगी।", "Change since last read:": "पिछली बार से बदलाव:",
    "My daily and weekly plan": "मेरी दैनिक और साप्ताहिक योजना", "Add your own habits, choose the days, and tick them off. Saved on this device.": "अपनी आदतें जोड़ें, दिन चुनें और टिक करें। इसी डिवाइस पर सहेजा जाता है।",
    "Add habit": "आदत जोड़ें", "Add steps from my action plan": "मेरी कार्य योजना से कदम जोड़ें", "This week": "इस हफ़्ते", "e.g. Walk for 20 minutes": "जैसे 20 मिनट टहलना",
    "Mon": "सोम", "Tue": "मंगल", "Wed": "बुध", "Thu": "गुरु", "Fri": "शुक्र", "Sat": "शनि", "Sun": "रवि",
    "No habits yet. Add your first one above, or import steps from your action plan.": "अभी कोई आदत नहीं। ऊपर पहली आदत जोड़ें, या कार्य योजना से कदम जोड़ें।",
    "Private journal": "निजी डायरी", "Write how your day went or one thing you are grateful for. Saved only on this device.": "लिखिए आपका दिन कैसा रहा या किस चीज़ के लिए आभारी हैं। केवल इसी डिवाइस पर सहेजा जाता है।",
    "Save note": "नोट सहेजें", "Nothing saved yet.": "अभी कुछ सहेजा नहीं गया।", "Today I felt...": "आज मैंने महसूस किया…",
    "Support": "सहायता", "Free, confidential help for where you live.": "आप जहाँ रहते हैं वहाँ के लिए मुफ़्त और गोपनीय मदद।", "Emergency:": "आपातकाल:", "Free, 24/7": "मुफ़्त, 24x7",
    "Free, 24/7, many Indian languages": "मुफ़्त, 24x7, कई भारतीय भाषाओं में", "You can also visit your college counselling cell or the psychiatry department of a nearby government hospital.": "आप अपने कॉलेज के काउंसलिंग सेल या पास के सरकारी अस्पताल के मनोचिकित्सा विभाग में भी जा सकते हैं।",
    "Numbers can change. findahelpline.com lists current services by country.": "नंबर बदल सकते हैं। findahelpline.com पर देश के अनुसार मौजूदा सेवाएँ मिलती हैं।",
    "Today": "आज", "No habits scheduled today.": "आज कोई आदत तय नहीं।", "Balanced student day": "संतुलित छात्र दिन", "Better sleep week": "बेहतर नींद का हफ़्ता",
    "Morning walk": "सुबह की सैर", "Focused study block": "एकाग्र पढ़ाई सत्र", "Lunch away from screens": "स्क्रीन से दूर खाना", "Phone away 45 min before bed": "सोने से 45 मिनट पहले फ़ोन दूर", "Lights out": "बत्ती बंद",
    "Same wake-up time": "जागने का वही समय", "No caffeine after 4 pm": "शाम 4 बजे के बाद कैफ़ीन नहीं", "Wind-down: reading or music": "सोने से पहले पढ़ना या संगीत",
    "The range comes from the model's decision trees. It is not a guarantee.": "यह सीमा मॉडल के निर्णय-वृक्षों से आती है, गारंटी नहीं।",
    "Too many requests. Please wait a minute and try again.": "बहुत ज़्यादा अनुरोध हुए। कृपया एक मिनट रुककर फिर कोशिश करें।",
    "🔒 Your answers are sent to the prediction server only to work out your score. This app does not save them there. Your plan, journal and mood stay in this browser.": "🔒 आपके उत्तर केवल आपका स्कोर निकालने के लिए पूर्वानुमान सर्वर को भेजे जाते हैं। यह ऐप उन्हें वहाँ सहेजता नहीं है। आपकी योजना, डायरी और मूड इसी ब्राउज़र में रहते हैं।",
    "If you are under 18, please share how you feel with a parent, teacher or another adult you trust.": "अगर आप 18 साल से कम के हैं, तो अपनी भावनाएँ माता-पिता, शिक्षक या किसी भरोसेमंद बड़े व्यक्ति से साझा करें।",
    "India": "भारत", "USA": "अमेरिका", "Canada": "कनाडा", "UK": "ब्रिटेन", "Germany": "जर्मनी", "France": "फ़्रांस", "Mexico": "मेक्सिको", "Turkey": "तुर्की", "Australia": "ऑस्ट्रेलिया",
  };
  const P = (re, f) => [re, f];
  const HIPAT = [
    P(/^Step (\d+) of (\d+)$/, (m) => `चरण ${m[1]} / ${m[2]}`), P(/^Enter a number from (\d+) to (\d+)\.$/, (m) => `${m[1]} से ${m[2]} के बीच संख्या लिखिए।`),
    P(/^(\d+) of (\d+) steps done$/, (m) => `${m[1]} / ${m[2]} कदम पूरे`), P(/^(\d+) of (\d+) done this week$/, (m) => `इस हफ़्ते ${m[1]} / ${m[2]} पूरे`),
    P(/^Priority (\d+)$/, (m) => `प्राथमिकता ${m[1]}`), P(/^Do this: (.*)$/, (m) => `यह करें: ${tr(m[1]) || m[1]}`), P(/^Goal: (.*)$/, (m) => `लक्ष्य: ${tr(m[1]) || m[1]}`),
    P(/^(.+) \(now (.+)\)$/, (m) => `${tr(m[1]) || m[1]} (अभी ${m[2]})`), P(/^Support in (.+)$/, (m) => `${tr(m[1]) || m[1]} में सहायता`), P(/^(.+) vs now$/, (m) => `अभी से ${m[1]}`),
    P(/^Sprints done this session: (\d+)$/, (m) => `इस सत्र में पूरे सत्र: ${m[1]}`), P(/^Streak: (\d+) days?\. (.*)$/, (m) => `लगातार: ${m[1]} दिन। ${tr(m[2]) || m[2]}`),
    P(/^for (.+) of sleep( \(recommended\))?$/, (m) => `${tr(m[1]) || m[1]} की नींद${m[2] ? " (अनुशंसित)" : ""}`), P(/^Model range: ([\d.]+) to ([\d.]+)$/, (m) => `मॉडल की सीमा: ${m[1]} से ${m[2]}`), P(/^Higher than about (\d+)% of students in our data$/, (m) => `हमारे डेटा के लगभग ${m[1]}% छात्रों से ज़्यादा`),
    P(/^(\d+) of (\d+) done today$/, (m) => `आज ${m[1]} / ${m[2]} पूरे`), P(/^🔥 (\d+)-day streak$/, (m) => `🔥 ${m[1]} दिन लगातार`), P(/^(\d+) times$/, (m) => `${m[1]} बार`), P(/^([\d.]+) \/day$/, (m) => `${m[1]} /दिन`),
  ];
  const I18N = { hi: { dict: HI, pats: HIPAT, words: [[/\bhrs\b/g, "घंटे"], [/ or /g, " या "]] } };
  let lang = "en";
  function tr(s) {
    const L = I18N[lang]; if (!L) return null;
    if (L.dict[s]) return L.dict[s];
    for (const [re, f] of L.pats) { const m = s.match(re); if (m) return f(m); }
    const w = L.words.reduce((x, [r, v]) => x.replace(r, v), s);
    return w !== s ? w : null;
  }
  function trText(n) {
    if (n.__t !== undefined && n.nodeValue === n.__t) return;
    const raw = n.nodeValue, key = raw.trim(), out = key && tr(key);
    n.__o = raw;
    if (out) { n.__t = raw.replace(key, () => out); n.nodeValue = n.__t; } else n.__t = undefined;
  }
  function trAttrs(root) {
    (root.querySelectorAll ? root : document).querySelectorAll("[placeholder]").forEach((el) => {
      if (!el.dataset.ph) el.dataset.ph = el.placeholder;
      el.placeholder = (lang !== "en" && tr(el.dataset.ph)) || el.dataset.ph;
    });
  }
  const textNodes = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const a = []; let n; while ((n = w.nextNode())) a.push(n); return a;
  };
  new MutationObserver((ms) => {
    if (lang === "en") return;
    for (const m of ms) {
      if (m.type === "characterData") trText(m.target);
      else m.addedNodes.forEach((x) => { if (x.nodeType === 3) trText(x); else if (x.nodeType === 1) { textNodes(x).forEach(trText); trAttrs(x); } });
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  function setLang(l) {
    lang = I18N[l] ? l : "en";
    document.documentElement.lang = lang; if ($("#lang")) $("#lang").value = lang; save("mhs_lang", lang);
    if (lang === "en") textNodes(document.body).forEach((n) => { if (n.__t !== undefined && n.nodeValue === n.__t) n.nodeValue = n.__o; n.__t = undefined; });
    else textNodes(document.body).forEach(trText);
    trAttrs(document);
    document.title = (lang !== "en" && tr(TITLE)) || TITLE;
  }
  if ($("#lang")) $("#lang").addEventListener("change", (e) => setLang(e.target.value));

  renderStep();
  setLang(load("mhs_lang", "en"));
})();
