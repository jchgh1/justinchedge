function toggleSearch(forceOpen) {
  const box = document.getElementById("search-box");
  const input = document.getElementById("search-input");
  const button = document.getElementById("search-toggle");
  if (!box || !input || !button) return;
  const open = typeof forceOpen === "boolean" ? forceOpen : !box.classList.contains("open");
  box.classList.toggle("open", open);
  button.setAttribute("aria-expanded", String(open));
  if (open) input.focus();
  else {
    input.value = "";
    searchArticles();
  }
}

function searchArticles() {
  const input = document.getElementById("search-input");
  if (!input) return;
  const query = input.value.toLowerCase().trim();
  const terms = query.split(/\s+/).filter(Boolean);
  const entries = [...document.querySelectorAll("#articles article[data-search]")];
  let matches = 0;

  entries.forEach(entry => {
    const haystack = [entry.dataset.search, entry.dataset.date, entry.innerText].join(" ").toLowerCase();
    const match = terms.every(term => haystack.includes(term));
    entry.hidden = !match;
    if (match) matches += 1;
  });

  const status = document.getElementById("search-status");
  const empty = document.getElementById("search-empty");
  const clear = document.querySelector(".search-clear");
  if (status) status.textContent = query ? `${matches} ${matches === 1 ? "result" : "results"}` : "";
  if (empty) empty.hidden = !query || matches > 0;
  if (clear) clear.hidden = !query;
}

function clearArticleSearch() {
  const input = document.getElementById("search-input");
  if (!input) return;
  input.value = "";
  searchArticles();
  input.focus();
}


function generateNavigation() {
  const grouped = {};
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  document.querySelectorAll("[data-date]").forEach(article => {
    const date = new Date(article.dataset.date + "T12:00:00");
    if (Number.isNaN(date.getTime())) return;
    const year = date.getFullYear();
    const month = date.toLocaleString("en-US", { month: "long" });
    if (!grouped[year]) grouped[year] = {};
    if (!grouped[year][month]) grouped[year][month] = [];
    grouped[year][month].push({ day: date.getDate(), id: article.id });
  });

  const navigation = document.getElementById("year-navigation");
  if (!navigation) return;

  Object.keys(grouped).sort((a, b) => b - a).forEach(year => {
    const yearElement = document.createElement("div");
    yearElement.className = "year";
    yearElement.tabIndex = 0;
    yearElement.textContent = year;

    const monthMenu = document.createElement("div");
    monthMenu.className = "month-menu";

    Object.entries(grouped[year])
      .sort((a, b) => monthNames.indexOf(a[0]) - monthNames.indexOf(b[0]))
      .forEach(([month, days]) => {
        const monthElement = document.createElement("div");
        monthElement.className = "month";
        monthElement.tabIndex = 0;
        monthElement.textContent = month;

        const dayMenu = document.createElement("div");
        dayMenu.className = "day-menu";
        days.sort((a, b) => a.day - b.day).forEach(item => {
          const dayLink = document.createElement("a");
          dayLink.className = "day";
          dayLink.textContent = item.day;
          dayLink.href = "#" + item.id;
          dayMenu.appendChild(dayLink);
        });

        monthElement.appendChild(dayMenu);
        monthMenu.appendChild(monthElement);
      });

    yearElement.appendChild(monthMenu);
    navigation.appendChild(yearElement);
  });
}

function generateArticleToc() {
  const body = document.getElementById("post-body");
  const toc = document.getElementById("article-toc");
  const list = document.getElementById("article-toc-list");
  if (!body || !toc || !list) return;

  const sectionLabels = body.querySelectorAll("p > strong:only-child, p > b:only-child");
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
    item.appendChild(link);
    list.appendChild(item);
  });

  if (list.children.length) toc.hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  generateNavigation();
  generateArticleToc();
  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("keydown", event => {
      if (event.key === "Escape") toggleSearch(false);
    });
  }
});
