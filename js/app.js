const STORAGE_KEYS = {
  TASKS: "life_dashboard_tasks_v1",
  LINKS: "life_dashboard_links_v1",
  THEME: "life_dashboard_theme_v1",
  USERNAME: "life_dashboard_username_v1",
  TIMER_MINUTES: "life_dashboard_timer_minutes_v1",
};

// --- DOM Elements ---
const currentTimeEl = document.getElementById("current-time");
const currentDateEl = document.getElementById("current-date");
const greetingTextEl = document.getElementById("greeting-text");
const customNameInput = document.getElementById("custom-name-input");
const saveNameBtn = document.getElementById("save-name-btn");
const themeToggleBtn = document.getElementById("theme-toggle");

const timerDisplayEl = document.getElementById("timer-display");
const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const resetBtn = document.getElementById("reset-btn");
const customMinutesInput = document.getElementById("custom-minutes");
const setTimerBtn = document.getElementById("set-timer-btn");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskListEl = document.getElementById("task-list");

const linkForm = document.getElementById("link-form");
const linkNameInput = document.getElementById("link-name-input");
const linkUrlInput = document.getElementById("link-url-input");
const linksListEl = document.getElementById("links-list");

// --- State ---
let tasks = loadFromStorage(STORAGE_KEYS.TASKS, []);
let links = loadFromStorage(STORAGE_KEYS.LINKS, []);
let userName = loadFromStorage(STORAGE_KEYS.USERNAME, "");
let defaultMinutes = Number(loadFromStorage(STORAGE_KEYS.TIMER_MINUTES, 25)) || 25;
let remainingSeconds = defaultMinutes * 60;
let timerIntervalId = null;

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// --- Greeting & Clock ---
function getTimeGreeting(hour) {
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
}

function updateClockAndGreeting() {
  const now = new Date();
  currentTimeEl.textContent = now.toLocaleTimeString("en-GB", { hour12: false });
  currentDateEl.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const baseGreeting = getTimeGreeting(now.getHours());
  greetingTextEl.textContent = userName ? `${baseGreeting}, ${userName}` : baseGreeting;
}

function initGreeting() {
  if (userName) {
    customNameInput.value = userName;
  }

  saveNameBtn.addEventListener("click", () => {
    userName = customNameInput.value.trim();
    saveToStorage(STORAGE_KEYS.USERNAME, userName);
    updateClockAndGreeting();
  });

  updateClockAndGreeting();
  setInterval(updateClockAndGreeting, 1000);
}

// --- Light / Dark Mode ---
function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  themeToggleBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
}

function initTheme() {
  const savedTheme = loadFromStorage(STORAGE_KEYS.THEME, "light");
  applyTheme(savedTheme === "dark");

  themeToggleBtn.addEventListener("click", () => {
    const isDarkNow = !document.body.classList.contains("dark-mode");
    applyTheme(isDarkNow);
    saveToStorage(STORAGE_KEYS.THEME, isDarkNow ? "dark" : "light");
  });
}

// --- Focus Timer ---
function formatSeconds(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderTimer() {
  timerDisplayEl.textContent = formatSeconds(remainingSeconds);
}

function stopTimer() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function initTimer() {
  customMinutesInput.value = defaultMinutes;
  renderTimer();

  startBtn.addEventListener("click", () => {
    if (timerIntervalId !== null) return;
    if (remainingSeconds <= 0) {
      remainingSeconds = defaultMinutes * 60;
      renderTimer();
    }
    timerIntervalId = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        renderTimer();
      } else {
        stopTimer();
      }
    }, 1000);
  });

  stopBtn.addEventListener("click", stopTimer);

  resetBtn.addEventListener("click", () => {
    stopTimer();
    remainingSeconds = defaultMinutes * 60;
    renderTimer();
  });

  setTimerBtn.addEventListener("click", () => {
    const parsed = Number(customMinutesInput.value);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 120) return;
    stopTimer();
    defaultMinutes = Math.floor(parsed);
    remainingSeconds = defaultMinutes * 60;
    customMinutesInput.value = defaultMinutes;
    saveToStorage(STORAGE_KEYS.TIMER_MINUTES, defaultMinutes);
    renderTimer();
  });
}

// --- Tasks ---
function renderTasks() {
  taskListEl.innerHTML = "";

  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " completed" : ""}`;

    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
    });

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;

    left.append(checkbox, span);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-light btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      const updated = prompt("Edit task:", task.text);
      if (updated === null) return;
      const trimmed = updated.trim();
      if (!trimmed) return;
      task.text = trimmed;
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-secondary btn-sm";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      tasks = tasks.filter((item) => item.id !== task.id);
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
    });

    actions.append(editBtn, deleteBtn);
    li.append(left, actions);
    taskListEl.appendChild(li);
  });
}

function initTasks() {
  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    tasks.push({
      id: Date.now(),
      text,
      completed: false,
    });
    saveToStorage(STORAGE_KEYS.TASKS, tasks);
    taskInput.value = "";
    renderTasks();
  });

  renderTasks();
}

// --- Quick Links ---
function normalizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function renderLinks() {
  linksListEl.innerHTML = "";

  links.forEach((link) => {
    const chip = document.createElement("div");
    chip.className = "link-chip";

    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = link.name;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "link-delete";
    delBtn.setAttribute("aria-label", `Delete ${link.name}`);
    delBtn.textContent = "×";
    delBtn.addEventListener("click", () => {
      links = links.filter((item) => item.id !== link.id);
      saveToStorage(STORAGE_KEYS.LINKS, links);
      renderLinks();
    });

    chip.append(anchor, delBtn);
    linksListEl.appendChild(chip);
  });
}

function initLinks() {
  linkForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = linkNameInput.value.trim();
    const url = normalizeUrl(linkUrlInput.value);
    if (!name || !url) return;

    links.push({
      id: Date.now(),
      name,
      url,
    });
    saveToStorage(STORAGE_KEYS.LINKS, links);
    linkNameInput.value = "";
    linkUrlInput.value = "";
    renderLinks();
  });

  renderLinks();
}

// --- Initialize App ---
initTheme();
initGreeting();
initTimer();
initTasks();
initLinks();