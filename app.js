(() => {
  const STORAGE_KEY = "habits";
  const CATEGORIES = ["Health", "Mind", "Work", "Fitness", "Creative", "Other"];

  const form = document.getElementById("add-form");
  const input = document.getElementById("habit-input");
  const categorySelect = document.getElementById("category-select");
  const list = document.getElementById("habit-list");
  const emptyState = document.getElementById("empty-state");
  const todayLabel = document.getElementById("today-label");
  const progressFill = document.getElementById("progress-fill");
  const progressStat = document.getElementById("progress-stat");
  const progressMeta = document.getElementById("progress-meta");

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function shiftDay(dateStr, delta) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function computeStreak(completedDates) {
    if (!completedDates || completedDates.length === 0) return 0;
    const set = new Set(completedDates);
    const today = todayStr();
    let cursor;
    if (set.has(today)) cursor = today;
    else if (set.has(shiftDay(today, -1))) cursor = shiftDay(today, -1);
    else return 0;

    let count = 0;
    while (set.has(cursor)) {
      count++;
      cursor = shiftDay(cursor, -1);
    }
    return count;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((h) => ({
        id: h.id,
        name: h.name,
        category: CATEGORIES.includes(h.category) ? h.category : "Other",
        completedDates: Array.isArray(h.completedDates) ? h.completedDates : [],
        notes: typeof h.notes === "string" ? h.notes : "",
        notesOpen: false,
      }));
    } catch {
      return [];
    }
  }

  function save() {
    const data = habits.map(({ id, name, category, completedDates, notes }) => ({
      id, name, category, completedDates, notes,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  let habits = load();

  function addHabit(name, category) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const exists = habits.some(
      (h) => h.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) return;
    habits.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmed,
      category: CATEGORIES.includes(category) ? category : "Other",
      completedDates: [],
      notes: "",
      notesOpen: false,
    });
    save();
    render();
  }

  function toggleToday(id) {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;
    const today = todayStr();
    const idx = habit.completedDates.indexOf(today);
    if (idx >= 0) habit.completedDates.splice(idx, 1);
    else habit.completedDates.push(today);
    save();
    render();
  }

  function deleteHabit(id) {
    habits = habits.filter((h) => h.id !== id);
    save();
    render();
  }

  function toggleNotes(id) {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;
    habit.notesOpen = !habit.notesOpen;
    render();
  }

  function updateNotes(id, value) {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;
    habit.notes = value;
    save();
  }

  function formatToday() {
    return new Date()
      .toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
  }

  function renderProgress() {
    const today = todayStr();
    const total = habits.length;
    const done = habits.filter((h) => h.completedDates.includes(today)).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    progressFill.style.width = `${pct}%`;
    progressStat.textContent = `${done} / ${total}`;

    let msg;
    if (total === 0) msg = "> Initialize routine.";
    else if (done === 0) msg = "> Awaiting first directive.";
    else if (done === total) msg = "> All systems green. Routine complete.";
    else msg = `> ${pct}% sync. Keep pushing.`;
    progressMeta.textContent = msg;
  }

  function render() {
    todayLabel.textContent = formatToday();
    list.innerHTML = "";

    if (habits.length === 0) {
      emptyState.hidden = false;
      renderProgress();
      return;
    }
    emptyState.hidden = true;

    const today = todayStr();

    for (const habit of habits) {
      const li = document.createElement("li");
      li.className = "habit";

      const checked = habit.completedDates.includes(today);
      if (checked) li.classList.add("checked");
      const streak = computeStreak(habit.completedDates);

      const row = document.createElement("div");
      row.className = "habit-row";

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "habit-check" + (checked ? " checked" : "");
      checkBtn.setAttribute("aria-label", checked ? "Uncheck" : "Mark done today");
      checkBtn.addEventListener("click", () => toggleToday(habit.id));

      const body = document.createElement("div");
      body.className = "habit-body";

      const top = document.createElement("div");
      top.className = "habit-top";

      const nameEl = document.createElement("span");
      nameEl.className = "habit-name";
      nameEl.textContent = habit.name;

      const catEl = document.createElement("span");
      catEl.className = `habit-category cat-${habit.category}`;
      catEl.textContent = habit.category;

      top.appendChild(nameEl);
      top.appendChild(catEl);

      const streakEl = document.createElement("div");
      streakEl.className = "habit-streak" + (streak > 0 ? " active" : "");
      streakEl.textContent =
        streak > 0
          ? `▲ STREAK ${String(streak).padStart(2, "0")}`
          : "△ NO STREAK";

      body.appendChild(top);
      body.appendChild(streakEl);

      const actions = document.createElement("div");
      actions.className = "habit-actions";

      const notesBtn = document.createElement("button");
      notesBtn.type = "button";
      notesBtn.className = "icon-btn" + (habit.notesOpen ? " active" : "");
      notesBtn.setAttribute("aria-label", "Toggle notes");
      notesBtn.textContent = "NOTE";
      notesBtn.addEventListener("click", () => toggleNotes(habit.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn danger";
      delBtn.setAttribute("aria-label", `Delete ${habit.name}`);
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        if (confirm(`Delete "${habit.name}"?`)) deleteHabit(habit.id);
      });

      actions.appendChild(notesBtn);
      actions.appendChild(delBtn);

      row.appendChild(checkBtn);
      row.appendChild(body);
      row.appendChild(actions);

      li.appendChild(row);

      const notesWrap = document.createElement("div");
      notesWrap.className = "habit-notes";
      notesWrap.hidden = !habit.notesOpen;

      const textarea = document.createElement("textarea");
      textarea.className = "notes-input";
      textarea.placeholder = "> Log notes, intent, observations...";
      textarea.value = habit.notes || "";
      textarea.addEventListener("input", (e) => {
        updateNotes(habit.id, e.target.value);
      });
      notesWrap.appendChild(textarea);
      li.appendChild(notesWrap);

      list.appendChild(li);
    }

    renderProgress();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    addHabit(input.value, categorySelect.value);
    input.value = "";
    input.focus();
  });

  render();

  // Register service worker for PWA / offline support.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("service-worker.js")
        .catch((err) => console.warn("SW registration failed:", err));
    });
  }
})();
