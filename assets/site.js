function toggleSearch() {
  const box = document.getElementById("search-box");
  box.classList.toggle("open");
  if (box.classList.contains("open")) document.getElementById("search-input").focus();
}

function searchArticles() {
  const query = document.getElementById("search-input").value.toLowerCase().trim();
  document.querySelectorAll("[data-date]").forEach(article => {
    article.style.display = article.innerText.toLowerCase().includes(query) ? "" : "none";
  });
}

function searchBooks() {
  const query = document.getElementById("book-search").value.toLowerCase().trim();
  document.querySelectorAll("#all-books-view .book-entry").forEach(book => {
    book.style.display = book.innerText.toLowerCase().includes(query) ? "" : "none";
  });
}

function showBookView(view) {
  const showAll = view === "all";
  document.getElementById("recommended-books-view").hidden = showAll;
  document.getElementById("all-books-view").hidden = !showAll;
  if (showAll) document.getElementById("book-search").focus();
}

function generateNavigation() {
  const grouped = {};
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  document.querySelectorAll("[data-date]").forEach(article => {
    const date = new Date(article.dataset.date + "T12:00:00");
    if (Number.isNaN(date.getTime())) return;
    const year = date.getFullYear();
    const month = date.toLocaleString("en-US", { month: "long" });
    (grouped[year] ??= {})[month] ??= [];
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

document.addEventListener("DOMContentLoaded", generateNavigation);
