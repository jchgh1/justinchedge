function parseSearchDate(value) {
  const input = value.trim().toLowerCase().replace(/[,.]/g, " ").replace(/\s+/g, " ");
  let match;
  if ((match = input.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))) {
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  }
  if ((match = input.match(/\b(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{2,4}))?\b/))) {
    let year = match[3] ? Number(match[3]) : null;
    if (year !== null && year < 100) year += year < 50 ? 2000 : 1900;
    return { month: Number(match[1]), day: Number(match[2]), year };
  }
  const months = { jan:1, january:1, feb:2, february:2, mar:3, march:3, apr:4, april:4, may:5, jun:6, june:6, jul:7, july:7, aug:8, august:8, sep:9, sept:9, september:9, oct:10, october:10, nov:11, november:11, dec:12, december:12 };
  const monthMatch = input.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\s*(\d{1,2})(?:\s+(\d{4}))?\b/)
    || input.match(/\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b(?:\s+(\d{4}))?/);
  if (monthMatch) {
    const reversed = /^\d/.test(monthMatch[1]);
    return { month: months[(reversed ? monthMatch[2] : monthMatch[1]).slice(0,4)] || months[(reversed ? monthMatch[2] : monthMatch[1]).slice(0,3)], day: Number(reversed ? monthMatch[1] : monthMatch[2]), year: Number(reversed ? monthMatch[3] : monthMatch[3]) || null };
  }
  return null;
}

function formatEntryDate(iso) {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

let selectedWritingType = null;

function setupWritingToggle() {
  const group = document.querySelector("[data-writing-filter]");
  const current = group?.querySelector(".expanding-filter-current");
  const options = group?.querySelector(".expanding-filter-options");
  if (!group || !current || !options) return;
  const modes = [
    { type: null, label: "All", key: "all" },
    { type: "essay", label: "Essays & Updates", key: "essay" },
    { type: "fiction", label: "Fiction", key: "fiction" }
  ];
  let index = 0;
  let timer;
  function selectMode(next) {
    index = next;
    selectedWritingType = modes[index].type;
    current.textContent = modes[index].label;
    current.setAttribute("aria-label", `Showing ${modes[index].label}. Click to cycle filters`);
    options.querySelectorAll("[data-writing-option]").forEach(button => {
      const active = button.dataset.writingOption === modes[index].key;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    searchArticles();
    if (group.classList.contains("is-expanded")) fitOpenBar();
  }
  function fitOpenBar() {
    const buttons = [...options.querySelectorAll("button")];
    const border = parseFloat(getComputedStyle(group).borderLeftWidth) + parseFloat(getComputedStyle(group).borderRightWidth);
    const probe = current.cloneNode(false);
    probe.removeAttribute("id");
    probe.setAttribute("aria-hidden", "true");
    probe.style.position = "absolute";
    probe.style.left = "-10000px";
    probe.style.visibility = "hidden";
    probe.style.width = "auto";
    probe.style.flex = "0 0 auto";
    group.appendChild(probe);
    const maxCurrent = Math.max(...[current.textContent, ...buttons.map(button => button.textContent)].map(label => {
      probe.textContent = label;
      return probe.offsetWidth;
    }));
    probe.remove();
    const optionWidth = buttons.reduce((total, button) => total + button.offsetWidth + parseFloat(getComputedStyle(button).marginLeft || "0"), 0);
    const fullWidth = maxCurrent + optionWidth + border;
    group.style.width = fullWidth + "px";
    options.style.flexBasis = Math.max(0, fullWidth - current.offsetWidth - border) + "px";
  }
  function expand(value) {
    group.classList.toggle("is-expanded", value);
    current.setAttribute("aria-expanded", String(value));
    options.setAttribute("aria-hidden", String(!value));
    options.querySelectorAll("button").forEach(button => button.tabIndex = value && !button.hidden ? 0 : -1);
    if (value) {
      fitOpenBar();
    } else {
      options.style.flexBasis = "0px";
      const border = parseFloat(getComputedStyle(group).borderLeftWidth) + parseFloat(getComputedStyle(group).borderRightWidth);
      group.style.width = current.offsetWidth ? current.offsetWidth + border + "px" : "";
    }
  }
  function restartTimer() {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => expand(false), 5000);
  }
  current.addEventListener("click", () => {
    if (group.classList.contains("is-expanded")) {
      window.clearTimeout(timer);
      expand(false);
      return;
    }
    expand(true);
    restartTimer();
  });
  options.querySelectorAll("[data-writing-option]").forEach(button => button.addEventListener("click", () => {
    const next = modes.findIndex(mode => mode.key === button.dataset.writingOption);
    if (next >= 0) selectMode(next);
    restartTimer();
  }));
  group.addEventListener("keydown", event => {
    if (event.key === "Escape" && group.classList.contains("is-expanded")) {
      window.clearTimeout(timer);
      expand(false);
      current.focus();
    }
  });
  window.addEventListener("resize", () => { if (group.classList.contains("is-expanded")) fitOpenBar(); });
  selectMode(0);
  expand(false);
}

function searchArticles() {
  const input = document.getElementById("search-input");
  if (!input) return;
  const query = input.value.trim();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const dateQuery = parseSearchDate(query);
  const entries = [...document.querySelectorAll("#articles article[data-search]")];
  const matching = [];

  entries.forEach(entry => {
    const [year, month, day] = entry.dataset.date.split("-").map(Number);
    const dateMatch = dateQuery && month === dateQuery.month && day === dateQuery.day && (!dateQuery.year || year === dateQuery.year);
    const haystack = [entry.dataset.search, entry.dataset.date, entry.innerText].join(" ").toLowerCase();
    const typeMatch = !selectedWritingType || entry.dataset.type === selectedWritingType;
    const match = typeMatch && (dateQuery ? dateMatch : terms.every(term => haystack.includes(term)));
    entry.hidden = !match;
    if (match) matching.push(entry);
  });

  const status = document.getElementById("search-status");
  const empty = document.getElementById("search-empty");
  const clear = document.querySelector(".search-clear");
  const suggestions = document.getElementById("date-suggestions");
  const articles = document.getElementById("articles");
  if (articles) articles.classList.toggle("searching", Boolean(query));
  const pinnedLabel = document.querySelector(".pinned-reading .feed-section-label");
  if (pinnedLabel) pinnedLabel.hidden = Boolean(query);
  const allPostsLabel = document.getElementById("all-posts-label");
  if (allPostsLabel) allPostsLabel.hidden = !entries.some(entry => !entry.classList.contains("pinned-reading") && !entry.hidden);
  const typeEmpty = document.getElementById("type-empty");
  if (typeEmpty) {
    const hasTypePosts = entries.some(entry => (!selectedWritingType || entry.dataset.type === selectedWritingType) && !entry.classList.contains("pinned-reading"));
    typeEmpty.hidden = Boolean(query) || hasTypePosts;
    typeEmpty.textContent = selectedWritingType === "fiction" ? "No fiction yet." : selectedWritingType === "essay" ? "No essays yet." : "No posts yet.";
  }
  if (status) status.textContent = query ? `${matching.length} ${matching.length === 1 ? "result" : "results"}` : "";
  if (empty) empty.hidden = !query || matching.length > 0;
  if (clear) clear.hidden = !query;
  if (suggestions) {
    suggestions.replaceChildren();
    suggestions.hidden = !dateQuery;
    if (dateQuery) {
      if (matching.length) {
        matching.forEach(entry => {
          const option = document.createElement("button");
          option.type = "button";
          option.className = "date-suggestion";
          option.setAttribute("role", "option");
          const date = document.createElement("span");
          date.textContent = formatEntryDate(entry.dataset.date);
          const title = document.createElement("span");
          title.textContent = entry.querySelector(".article-title")?.textContent.trim() || "Reading recommendations";
          option.append(date, title);
          option.addEventListener("click", () => {
            entry.scrollIntoView({ behavior: "smooth", block: "center" });
            entry.classList.add("search-result-focus");
            window.setTimeout(() => entry.classList.remove("search-result-focus"), 1400);
            suggestions.hidden = true;
          });
          suggestions.appendChild(option);
        });
      } else {
        const none = document.createElement("div");
        none.className = "date-suggestion-empty";
        none.textContent = "No posts on that date";
        suggestions.appendChild(none);
      }
    }
  }
}

function clearArticleSearch() {
  const input = document.getElementById("search-input");
  if (!input) return;
  input.value = "";
  searchArticles();
  input.focus();
}

function estimateReadingTime() {
  const body = document.getElementById("post-body");
  const output = document.getElementById("reading-time");
  if (!body || !output) return;
  const words = (body.innerText || body.textContent || "").trim().split(/\s+/).filter(Boolean).length;
  if (!words) return;
  const minutes = Math.max(1, Math.ceil(words / 200));
  output.textContent = `~${minutes} min read`;
  output.dataset.wordCount = String(words);
}

document.addEventListener("DOMContentLoaded", () => {
  estimateReadingTime();
  setupWritingToggle();
  searchArticles();
  setupTripleClickSecretLink();
  setupPrivateTracker();
});

function setupTripleClickSecretLink() {
  const nameLink = document.querySelector(".corner-name");
  if (!nameLink) return;
  let clicks = 0;
  let clickTimer;
  nameLink.addEventListener("click", event => {
    event.preventDefault();
    clicks += 1;
    if (clicks >= 3) {
      window.clearTimeout(clickTimer);
      window.location.href = "/private-tracker/";
      return;
    }
    window.clearTimeout(clickTimer);
    clickTimer = window.setTimeout(() => {
      clicks = 0;
      window.location.href = nameLink.href;
    }, 650);
  });
}

function setupPrivateTracker() {
  if (document.body.dataset.privateTracker !== "true") return;
  const lock = document.getElementById("tracker-lock");
  const content = document.getElementById("tracker-content");
  const form = document.getElementById("tracker-password-form");
  const passwordInput = document.getElementById("tracker-password");
  if (!lock || !content || !form || !passwordInput) return;

  // Bind the category tabs during page initialization, before the panel is unlocked.
  setupTrackerTabs(content);

  function unlockIfCorrect() {
    if (passwordInput.value === "jazz") {
      lock.hidden = true;
      content.hidden = false;
      passwordInput.value = "";
    }
  }

  passwordInput.addEventListener("input", unlockIfCorrect);
  form.addEventListener("submit", event => {
    event.preventDefault();
    unlockIfCorrect();
  });
}


function setupTrackerTabs(content) {
  const group = content.querySelector("[data-tracker-filter]");
  const current = group?.querySelector("[data-tracker-current]");
  const options = group?.querySelector(".expanding-filter-options");
  if (!group || !current || !options) return;
  const keys = ["read", "listen", "watch", "misc", "todo"];
  const tabs = [...group.querySelectorAll("[data-tracker-option]")];
  const panels = [...content.querySelectorAll('[role="tabpanel"]')];
  let index = 0;
  let timer;
  function activate(key) {
    index = keys.indexOf(key);
    if (index < 0) return;
    const active = tabs.find(tab => tab.dataset.trackerOption === key);
    current.textContent = active.textContent.trim();
    current.dataset.trackerCurrent = key;
    current.setAttribute("aria-controls", active.getAttribute("aria-controls"));
    current.setAttribute("aria-selected", "true");
    panels.forEach(panel => {
      const selected = panel.id === active.getAttribute("aria-controls");
      panel.hidden = !selected;
      if (selected) panel.setAttribute("aria-labelledby", current.id);
    });
    tabs.forEach(tab => {
      const selected = tab === active;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? -1 : (group.classList.contains("is-expanded") ? 0 : -1);
    });
    if (group.classList.contains("is-expanded")) fitOpenBar();
  }
  function fitOpenBar() {
    const buttons = [...options.querySelectorAll("button")];
    const border = parseFloat(getComputedStyle(group).borderLeftWidth) + parseFloat(getComputedStyle(group).borderRightWidth);
    const probe = current.cloneNode(false);
    probe.removeAttribute("id");
    probe.setAttribute("aria-hidden", "true");
    probe.style.position = "absolute";
    probe.style.left = "-10000px";
    probe.style.visibility = "hidden";
    probe.style.width = "auto";
    probe.style.flex = "0 0 auto";
    group.appendChild(probe);
    const maxCurrent = Math.max(...[current.textContent, ...buttons.map(button => button.textContent)].map(label => {
      probe.textContent = label;
      return probe.offsetWidth;
    }));
    probe.remove();
    const optionWidth = buttons.reduce((total, button) => total + button.offsetWidth + parseFloat(getComputedStyle(button).marginLeft || "0"), 0);
    const fullWidth = maxCurrent + optionWidth + border;
    group.style.width = fullWidth + "px";
    options.style.flexBasis = Math.max(0, fullWidth - current.offsetWidth - border) + "px";
  }
  function expand(value) {
    group.classList.toggle("is-expanded", value);
    current.setAttribute("aria-expanded", String(value));
    options.setAttribute("aria-hidden", String(!value));
    options.querySelectorAll("button").forEach(button => button.tabIndex = value && !button.hidden ? 0 : -1);
    if (value) {
      fitOpenBar();
    } else {
      options.style.flexBasis = "0px";
      const border = parseFloat(getComputedStyle(group).borderLeftWidth) + parseFloat(getComputedStyle(group).borderRightWidth);
      group.style.width = current.offsetWidth ? current.offsetWidth + border + "px" : "";
    }
  }
  function restartTimer() {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => expand(false), 5000);
  }
  current.addEventListener("click", () => {
    if (group.classList.contains("is-expanded")) {
      window.clearTimeout(timer);
      expand(false);
      return;
    }
    expand(true);
    restartTimer();
  });
  options.querySelectorAll("[data-tracker-option]").forEach(button => button.addEventListener("click", () => {
    activate(button.dataset.trackerOption);
    restartTimer();
  }));
  group.addEventListener("keydown", event => {
    if (event.key === "Escape" && group.classList.contains("is-expanded")) {
      window.clearTimeout(timer);
      expand(false);
      current.focus();
    }
  });
  window.addEventListener("resize", () => { if (group.classList.contains("is-expanded")) fitOpenBar(); });
  activate("read");
  expand(false);
}


