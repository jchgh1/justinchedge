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
    const match = dateQuery ? dateMatch : terms.every(term => haystack.includes(term));
    entry.hidden = !match;
    if (match) matching.push(entry);
  });

  const status = document.getElementById("search-status");
  const empty = document.getElementById("search-empty");
  const clear = document.querySelector(".search-clear");
  const suggestions = document.getElementById("date-suggestions");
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

function generateArticleToc() {
  const body = document.getElementById("post-body");
  const toc = document.getElementById("article-toc");
  const list = document.getElementById("article-toc-list");
  if (!body || !toc || !list) return;
  const sectionLabels = body.querySelectorAll("p > strong:only-child, p > b:only-child");
  const sections = [];
  sectionLabels.forEach((label, index) => {
    const title = label.textContent.trim();
    if (!title) return;
    const section = label.parentElement;
    const id = "post-section-" + (index + 1);
    section.id = id;
    section.classList.add("post-section-label");
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + id;
    link.textContent = title;
    link.className = "article-toc-link";
    link.addEventListener("click", () => setActiveTocLink(link));
    item.appendChild(link);
    list.appendChild(item);
    sections.push({ section, link });
  });
  if (list.children.length) {
    toc.hidden = false;
    const toggle = document.getElementById("article-toc-toggle");
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(expanded));
        list.hidden = !expanded;
        toc.classList.toggle("is-open", expanded);
      });
    }
    setActiveTocLink(sections[0].link);
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        const active = sections.find(item => item.section === visible[0].target);
        if (active) setActiveTocLink(active.link);
      }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
      sections.forEach(item => observer.observe(item.section));
    }
  }
}

function setActiveTocLink(link) {
  const list = document.getElementById("article-toc-list");
  if (!list) return;
  list.querySelectorAll("a").forEach(item => {
    const active = item === link;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "location");
    else item.removeAttribute("aria-current");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  generateArticleToc();
  estimateReadingTime();
  searchArticles();
});
