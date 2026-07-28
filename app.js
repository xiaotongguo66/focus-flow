(function () {
  const STORAGE_KEY = "focusFlow.v1";
  const CIRCUMFERENCE = 2 * Math.PI * 108;

  const MODE_DEFAULTS = { focus: 25, short: 5, long: 15 };
  const MODE_ACCENT = {
    focus: "--accent",
    short: "--accent-short",
    long: "--accent-long",
  };

  const els = {
    modeBtns: document.querySelectorAll(".mode-btn"),
    time: document.getElementById("time"),
    currentTask: document.getElementById("currentTask"),
    ringProgress: document.querySelector(".ring-progress"),
    startPauseBtn: document.getElementById("startPauseBtn"),
    resetBtn: document.getElementById("resetBtn"),
    skipBtn: document.getElementById("skipBtn"),
    sessionsCount: document.getElementById("sessionsCount"),
    taskForm: document.getElementById("taskForm"),
    taskInput: document.getElementById("taskInput"),
    taskList: document.getElementById("taskList"),
    historyList: document.getElementById("historyList"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
    focusDuration: document.getElementById("focusDuration"),
    shortDuration: document.getElementById("shortDuration"),
    longDuration: document.getElementById("longDuration"),
    chime: document.getElementById("chime"),
  };

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    const today = new Date().toDateString();
    const defaults = {
      mode: "focus",
      durations: { ...MODE_DEFAULTS },
      tasks: [],
      selectedTaskId: null,
      history: [],
      sessionsToday: 0,
      sessionsDate: today,
      remainingSeconds: MODE_DEFAULTS.focus * 60,
      running: false,
    };
    if (!raw) return defaults;
    try {
      const parsed = JSON.parse(raw);
      const merged = { ...defaults, ...parsed, durations: { ...MODE_DEFAULTS, ...(parsed.durations || {}) } };
      if (merged.sessionsDate !== today) {
        merged.sessionsToday = 0;
        merged.sessionsDate = today;
      }
      merged.running = false; // never resume a running timer across reloads
      return merged;
    } catch {
      return defaults;
    }
  }

  let state = loadState();
  let intervalId = null;

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function totalSecondsForMode(mode) {
    return state.durations[mode] * 60;
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function updateRing() {
    const total = totalSecondsForMode(state.mode);
    const fraction = total > 0 ? state.remainingSeconds / total : 0;
    const offset = CIRCUMFERENCE * (1 - fraction);
    els.ringProgress.style.strokeDashoffset = offset;
  }

  function applyAccentColor() {
    const root = document.documentElement;
    const varName = MODE_ACCENT[state.mode];
    root.style.setProperty("--accent", getComputedStyle(root).getPropertyValue(varName).trim() || "");
  }

  function render() {
    els.modeBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });
    document.documentElement.style.setProperty(
      "--accent",
      state.mode === "focus"
        ? getComputedStyle(document.documentElement).getPropertyValue("--accent")
        : state.mode === "short"
        ? getComputedStyle(document.documentElement).getPropertyValue("--accent-short")
        : getComputedStyle(document.documentElement).getPropertyValue("--accent-long")
    );
    els.time.textContent = formatTime(state.remainingSeconds);
    updateRing();

    const selectedTask = state.tasks.find((t) => t.id === state.selectedTaskId);
    els.currentTask.textContent = selectedTask ? selectedTask.name : "No task selected";

    els.startPauseBtn.textContent = state.running ? "Pause" : "Start";
    els.sessionsCount.textContent = `${state.sessionsToday} focus session${state.sessionsToday === 1 ? "" : "s"} completed today`;

    els.focusDuration.value = state.durations.focus;
    els.shortDuration.value = state.durations.short;
    els.longDuration.value = state.durations.long;

    renderTasks();
    renderHistory();
  }

  function renderTasks() {
    els.taskList.innerHTML = "";
    if (state.tasks.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-state";
      li.textContent = "No tasks yet — add one above.";
      els.taskList.appendChild(li);
      return;
    }
    state.tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.id === state.selectedTaskId ? " selected" : "") + (task.done ? " done" : "");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.addEventListener("click", (e) => {
        e.stopPropagation();
        task.done = checkbox.checked;
        save();
        render();
      });

      const name = document.createElement("span");
      name.className = "task-name";
      name.textContent = task.name;

      const pomos = document.createElement("span");
      pomos.className = "task-pomos";
      pomos.textContent = task.pomos > 0 ? `${task.pomos}🍅` : "";

      const delBtn = document.createElement("button");
      delBtn.className = "del-btn";
      delBtn.textContent = "✕";
      delBtn.title = "Delete task";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.tasks = state.tasks.filter((t) => t.id !== task.id);
        if (state.selectedTaskId === task.id) state.selectedTaskId = null;
        save();
        render();
      });

      li.addEventListener("click", () => {
        state.selectedTaskId = task.id;
        save();
        render();
      });

      li.appendChild(checkbox);
      li.appendChild(name);
      li.appendChild(pomos);
      li.appendChild(delBtn);
      els.taskList.appendChild(li);
    });
  }

  function renderHistory() {
    els.historyList.innerHTML = "";
    if (state.history.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-state";
      li.textContent = "No sessions completed yet.";
      els.historyList.appendChild(li);
      return;
    }
    state.history
      .slice()
      .reverse()
      .slice(0, 30)
      .forEach((entry) => {
        const li = document.createElement("li");
        li.className = "history-item";
        const taskSpan = document.createElement("span");
        taskSpan.className = "h-task";
        taskSpan.textContent = `${entry.modeLabel}${entry.task ? " · " + entry.task : ""}`;
        const metaSpan = document.createElement("span");
        metaSpan.className = "h-meta";
        metaSpan.textContent = `${entry.duration} min · ${entry.time}`;
        li.appendChild(taskSpan);
        li.appendChild(metaSpan);
        els.historyList.appendChild(li);
      });
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // audio not available, ignore
    }
  }

  function notify(title, body) {
    playChime();
    if (window.Notification && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  }

  function modeLabel(mode) {
    return mode === "focus" ? "Focus" : mode === "short" ? "Short Break" : "Long Break";
  }

  function switchMode(mode, resetTime = true) {
    state.mode = mode;
    if (resetTime) state.remainingSeconds = totalSecondsForMode(mode);
    save();
    render();
  }

  function completeSession() {
    const finishedMode = state.mode;
    const duration = state.durations[finishedMode];
    const now = new Date();

    if (finishedMode === "focus") {
      state.sessionsToday += 1;
      const task = state.tasks.find((t) => t.id === state.selectedTaskId);
      if (task) task.pomos = (task.pomos || 0) + 1;
      state.history.push({
        modeLabel: "Focus",
        task: task ? task.name : "",
        duration,
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
      notify("Focus session complete", "Time for a break.");
      const nextMode = state.sessionsToday % 4 === 0 ? "long" : "short";
      switchMode(nextMode);
    } else {
      state.history.push({
        modeLabel: modeLabel(finishedMode),
        task: "",
        duration,
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
      notify("Break's over", "Ready for another focus session?");
      switchMode("focus");
    }
    stopTimer();
    save();
    render();
  }

  function tick() {
    if (state.remainingSeconds <= 0) {
      completeSession();
      return;
    }
    state.remainingSeconds -= 1;
    save();
    render();
  }

  function startTimer() {
    if (state.running) return;
    if (window.Notification && Notification.permission === "default") {
      Notification.requestPermission();
    }
    state.running = true;
    save();
    render();
    intervalId = setInterval(tick, 1000);
  }

  function stopTimer() {
    state.running = false;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    save();
  }

  function toggleTimer() {
    if (state.running) {
      stopTimer();
      render();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    stopTimer();
    state.remainingSeconds = totalSecondsForMode(state.mode);
    save();
    render();
  }

  function skipSession() {
    stopTimer();
    completeSession();
  }

  // Event bindings
  els.modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopTimer();
      switchMode(btn.dataset.mode);
    });
  });

  els.startPauseBtn.addEventListener("click", toggleTimer);
  els.resetBtn.addEventListener("click", resetTimer);
  els.skipBtn.addEventListener("click", skipSession);

  els.taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = els.taskInput.value.trim();
    if (!name) return;
    const task = { id: Date.now().toString(36), name, done: false, pomos: 0 };
    state.tasks.push(task);
    if (!state.selectedTaskId) state.selectedTaskId = task.id;
    els.taskInput.value = "";
    save();
    render();
  });

  els.clearHistoryBtn.addEventListener("click", () => {
    if (state.history.length === 0) return;
    state.history = [];
    save();
    render();
  });

  [els.focusDuration, els.shortDuration, els.longDuration].forEach((input) => {
    input.addEventListener("change", () => {
      const map = { focusDuration: "focus", shortDuration: "short", longDuration: "long" };
      const key = map[input.id];
      const value = Math.max(1, Math.min(180, parseInt(input.value, 10) || MODE_DEFAULTS[key]));
      state.durations[key] = value;
      if (state.mode === key && !state.running) {
        state.remainingSeconds = totalSecondsForMode(key);
      }
      save();
      render();
    });
  });

  document.title = "Focus Flow";
  render();
})();
