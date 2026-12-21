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
  const toggle = document.querySelector(".writing-toggle");
  if (!toggle) return;
  const modes = [
    { type: null, label: "All" },
    { type: "essay", label: "Essays & Updates" },
    { type: "fiction", label: "Fiction" }
  ];
  let index = 0;
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    index = (index + 1) % modes.length;
    selectedWritingType = modes[index].type;
    toggle.textContent = modes[index].label;
    const next = modes[(index + 1) % modes.length].label;
    toggle.setAttribute("aria-label", `Showing ${modes[index].label}. Switch to ${next}`);
    searchArticles();
  });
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

const trackerCategories = [["read", "Read"], ["listen", "Listen"], ["watch", "Watch"], ["misc", "Misc"], ["todo", "To-do"]];
let trackerItems = [];
let trackerKey = null;
let trackerSalt = null;
const trackerStorageKey = "justin-hedge-private-tracker-v1";
const trackerPassword = "jazz";

function trackerToBase64(bytes) {
  let binary = "";
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function trackerFromBase64(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function deriveTrackerKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function saveTracker() {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, trackerKey, new TextEncoder().encode(JSON.stringify(trackerItems)));
  localStorage.setItem(trackerStorageKey, JSON.stringify({ salt: trackerToBase64(trackerSalt), iv: trackerToBase64(iv), data: trackerToBase64(new Uint8Array(ciphertext)) }));
}

function renderTracker() {
  const root = document.getElementById("tracker-lists");
  if (!root) return;
  root.replaceChildren();
  trackerCategories.forEach(([category, label]) => {
    const section = document.createElement("section");
    section.className = "tracker-list";
    const heading = document.createElement("h2");
    heading.textContent = label;
    section.appendChild(heading);
    const items = trackerItems.filter(item => item.category === category);
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "tracker-empty";
      empty.textContent = "Nothing here yet.";
      section.appendChild(empty);
    }
    const list = document.createElement("ul");
    items.forEach(item => {
      const row = document.createElement("li");
      row.classList.toggle("is-done", Boolean(item.done));
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(item.done);
      checkbox.setAttribute("aria-label", "Mark item done or not done");
      checkbox.addEventListener("change", async () => { item.done = checkbox.checked; await saveTracker(); renderTracker(); });
      const title = document.createElement("label");
      title.textContent = item.title;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "tracker-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + item.title);
      remove.addEventListener("click", async () => { trackerItems = trackerItems.filter(candidate => candidate.id !== item.id); await saveTracker(); renderTracker(); });
      row.append(checkbox, title, remove);
      list.appendChild(row);
    });
    section.appendChild(list);
    root.appendChild(section);
  });
}

async function setupPrivateTracker() {
  if (document.body.dataset.privateTracker !== "true") return;
  const lock = document.getElementById("tracker-lock");
  const content = document.getElementById("tracker-content");
  const form = document.getElementById("tracker-password-form");
  const passwordInput = document.getElementById("tracker-password");
  const message = document.getElementById("tracker-message");
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(trackerStorageKey) || "null"); } catch { stored = null; }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.textContent = "";
    const password = passwordInput.value;
    try {
      if (!stored) {
        if (password !== trackerPassword) { message.textContent = "That password did not unlock the tracker."; return; }
        trackerSalt = crypto.getRandomValues(new Uint8Array(16));
        trackerKey = await deriveTrackerKey(password, trackerSalt);
        trackerItems = [];
        await saveTracker();
      } else {
        trackerSalt = trackerFromBase64(stored.salt);
        trackerKey = await deriveTrackerKey(password, trackerSalt);
        const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: trackerFromBase64(stored.iv) }, trackerKey, trackerFromBase64(stored.data));
        trackerItems = JSON.parse(new TextDecoder().decode(bytes));
      }
      lock.hidden = true;
      content.hidden = false;
      passwordInput.value = "";
      renderTracker();
    } catch {
      trackerKey = null;
      message.textContent = "That password did not unlock the tracker.";
    }
  });
  document.getElementById("tracker-add-form").addEventListener("submit", async event => {
    event.preventDefault();
    const titleInput = document.getElementById("tracker-item");
    trackerItems.push({ id: crypto.randomUUID(), title: titleInput.value.trim(), category: document.getElementById("tracker-category").value, done: false });
    await saveTracker();
    titleInput.value = "";
    renderTracker();
    titleInput.focus();
  });
  document.getElementById("tracker-lock-button").addEventListener("click", () => {
    trackerItems = [];
    trackerKey = null;
    content.hidden = true;
    lock.hidden = false;
    passwordInput.focus();
  });
}
