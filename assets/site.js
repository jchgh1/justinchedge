(() => {
  "use strict";

  function setupFilter(bar, onChange) {
    const current = bar.querySelector(".expanding-filter-current");
    const options = bar.querySelector(".expanding-filter-options");
    const choices = Array.from(options.querySelectorAll("[data-choice]"));
    let selected = 0;
    let timer;

    function expand(open) {
      clearTimeout(timer);
      if (!open && options.contains(document.activeElement)) current.focus({ preventScroll: true });
      bar.classList.toggle("is-expanded", open);
      current.setAttribute("aria-expanded", String(open));
      options.setAttribute("aria-hidden", String(!open));
      options.toggleAttribute("inert", !open);
      if (open) timer = setTimeout(() => expand(false), 5000);
    }

    function select(index) {
      selected = index;
      current.textContent = choices[index].textContent;
      choices.forEach((choice, i) => choice.setAttribute("aria-pressed", String(i === index)));
      onChange(choices[index].dataset.choice, current.textContent);
    }

    current.addEventListener("click", () => {
      if (bar.classList.contains("is-expanded")) select((selected + 1) % choices.length);
      expand(true);
    });
    choices.forEach((choice, index) => choice.addEventListener("click", () => {
      select(index);
      expand(true);
    }));
    bar.addEventListener("keydown", event => {
      if (event.key === "Escape") expand(false);
      else if (bar.classList.contains("is-expanded")) expand(true);
    });
    select(0);
    bar.hidden = false;
  }

  function setupTracker() {
    const form = document.querySelector("#tracker-password-form");
    const input = document.querySelector("#tracker-password");
    const content = document.querySelector("#tracker-content");
    const bar = content.querySelector("[data-tracker-filter]");
    setupFilter(bar, key => {
      content.querySelectorAll("[data-panel]").forEach(panel => {
        panel.hidden = panel.dataset.panel !== key;
      });
    });
    function unlock() {
      if (input.value !== "jazz") return;
      input.value = "";
      form.hidden = true;
      content.hidden = false;
      bar.querySelector(".expanding-filter-current").focus({ preventScroll: true });
    }
    input.addEventListener("input", unlock);
    form.addEventListener("submit", event => {
      event.preventDefault();
      unlock();
    });
    window.addEventListener("pagehide", () => {
      input.value = "";
      form.hidden = false;
      content.hidden = true;
    });
  }

  function setupShortcut() {
    const name = document.querySelector(".corner-name");
    let clicks = 0;
    let timer;
    name.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.detail === 0) return;
      event.preventDefault();
      clearTimeout(timer);
      if (++clicks === 3) {
        clicks = 0;
        location.assign(new URL("private-tracker/", name.href));
        return;
      }
      timer = setTimeout(() => {
        clicks = 0;
        location.assign(name.href);
      }, 650);
    });
  }

  const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘']/g, "").replace(/\s+/g, " ").trim();
  const termsOf = text => normalize(text).split(" ").filter(Boolean);
  const matches = (text, terms) => terms.every(term => text.includes(term));

  function parseQuery(value) {
    let month, day, year;
    const numeric = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b|\b(\d{1,2})\s*[./-]\s*(\d{1,2})(?:\s*[./-]\s*(\d{2,4}))?\b/;
    const named = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?/i;
    let rest = value.replace(numeric, (_, y, m, d, usMonth, usDay, usYear) => {
      month = Number(m || usMonth);
      day = Number(d || usDay);
      year = Number(y || usYear) || null;
      if (year && year < 100) year += year < 50 ? 2000 : 1900;
      return " ";
    });
    const match = !month && rest.match(named);
    if (match) {
      const before = rest.slice(0, match.index);
      const after = rest.slice(match.index + match[0].length);
      const leading = before.match(/\b(\d{1,2})\s+$/);
      const trailing = after.match(/^\s+(\d{1,2})\b/);
      const date = leading || trailing;
      const suffix = after.slice(!leading && trailing ? trailing[0].length : 0);
      const fullYear = suffix.match(/^[,\s]+(\d{4})\b/);
      if (date || fullYear) {
        month = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf(match[1].slice(0, 3).toLowerCase()) + 1;
        day = date && Number(date[1]);
        year = fullYear && Number(fullYear[1]);
        rest = before.slice(0, leading ? leading.index : before.length) + " " + suffix.slice(fullYear ? fullYear[0].length : 0);
      }
    }
    return { month, day, year, terms: termsOf(rest) };
  }

  function bindSearch(input, update) {
    const clear = input.parentElement.querySelector(".search-clear");
    input.addEventListener("input", update);
    clear.addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    return clear;
  }

  function setupHome() {
    const input = document.querySelector("#search-input");
    const suggestions = document.querySelector("#date-suggestions");
    const pinned = document.querySelector(".pinned-group");
    const heading = document.querySelector("#all-posts-label");
    const empty = document.querySelector("#search-empty");
    const library = document.querySelector("#library-results");
    const links = Array.from(library.querySelectorAll("[data-library-entry]"), link =>
      ({ link, text: normalize(link.textContent) }));
    const entries = Array.from(document.querySelectorAll(".archive-entry"), entry => {
      const [year, month, day] = entry.dataset.date.split("-").map(Number);
      const date = year ? new Date(year, month - 1, day).toLocaleDateString("en-US",
        { month: "long", day: "numeric", year: "numeric" }) : "";
      const text = normalize([entry.dataset.search, date, entry.dataset.date].join(" "));
      return { entry, year, month, day, date, text };
    });
    let category;
    const clear = bindSearch(input, update);

    function update() {
      const query = input.value.trim();
      const search = parseQuery(query);
      let posts = 0, pins = 0, extras = 0;
      suggestions.replaceChildren();
      for (const { entry, year, month, day, date, text } of entries) {
        const correctDate = (!search.month || search.month === month) && (!search.day || search.day === day)
          && (!search.year || search.year === year);
        entry.hidden = (category !== "all" && entry.dataset.type !== category) || !correctDate || !matches(text, search.terms);
        if (entry.hidden) continue;
        if (entry.classList.contains("pinned-reading")) pins++;
        else posts++;
        if (search.day) {
          const option = document.createElement("button");
          option.type = "button";
          const link = entry.querySelector("a");
          const title = link.querySelector(".article-title") || link;
          option.textContent = date + " · " + title.textContent.trim();
          option.addEventListener("click", () => {
            suggestions.hidden = true;
            link.focus({ preventScroll: true });
            entry.scrollIntoView({ block: "center" });
          });
          suggestions.appendChild(option);
        }
      }
      suggestions.hidden = !suggestions.childElementCount;
      for (const { link, text } of links) {
        link.hidden = !query || category !== "all" || !!search.month || !matches(text, search.terms);
        if (!link.hidden) extras++;
      }
      library.hidden = !extras;
      if (pinned) pinned.hidden = !pins;
      heading.hidden = !posts;
      const total = posts + pins + extras;
      clear.hidden = !query;
      document.querySelector("#search-status").textContent = query ? total + (total === 1 ? " result" : " results") : "";
      empty.hidden = total > 0;
      empty.textContent = query ? "No matches." : category === "fiction" ? "No fiction yet." : "No posts yet.";
    }

    input.addEventListener("keydown", event => {
      if (event.key === "Escape") suggestions.hidden = true;
    });
    setupFilter(document.querySelector("[data-writing-filter]"), (key, label) => {
      category = key;
      heading.textContent = key === "all" ? "All posts" : label;
      update();
    });
    setupShortcut();
  }

  function setupBooks() {
    const list = document.querySelector("#all-books");
    const books = Array.from(list.children);
    const input = document.querySelector("#book-search");
    const sort = document.querySelector("#book-sort");
    const buttons = document.querySelectorAll("[data-shelf]");
    let author = new URLSearchParams(location.search).get("author");
    let shelf = author || location.hash ? "all" : "recommended";
    input.value = author || "";
    const clear = bindSearch(input, () => {
      author = null;
      if (location.search || location.hash) history.replaceState(null, "", location.pathname);
      update();
    });

    function update() {
      const terms = termsOf(input.value);
      let count = 0;
      buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.shelf === shelf)));
      for (const book of books) {
        const writer = book.querySelector(".book-author").dataset.author;
        const title = book.querySelector(".book-title").textContent;
        book.hidden = (shelf === "recommended" && book.dataset.recommend !== "true") ||
          (author ? writer !== author : !matches(normalize(title + " " + writer), terms));
        if (!book.hidden) count++;
      }
      clear.hidden = !input.value;
      document.querySelector("#books-empty").hidden = count > 0;
      document.querySelector("#book-status").textContent = count + (count === 1 ? " book" : " books");
    }

    function reorder() {
      const byDate = sort.value !== "title";
      const ordered = books.slice();
      if (byDate) ordered.sort((a, b) => {
        const left = a.dataset.read, right = b.dataset.read;
        if (!left || !right) return Number(!left) - Number(!right);
        return left.localeCompare(right) * (sort.value === "recent" ? -1 : 1);
      });
      for (const book of ordered) {
        const time = book.querySelector("time");
        if (time) time.hidden = !byDate;
        list.appendChild(book);
      }
    }
    buttons.forEach(button => button.addEventListener("click", () => {
      shelf = button.dataset.shelf;
      update();
    }));
    sort.addEventListener("change", reorder);
    document.querySelector("#book-tools").hidden = false;
    reorder();
    update();
  }

  function setupPost() {
    const body = document.querySelector("#post-body");
    const progress = document.querySelector(".reading-progress");
    const minutes = Math.ceil(body.textContent.trim().split(/\s+/).length / 200);
    document.querySelector("#reading-time").textContent = "~" + minutes + " min read";

    function measure() {
      const rect = body.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      progress.hidden = distance <= 0;
      if (!progress.hidden) progress.style.transform = "scaleX(" + Math.min(1, Math.max(0, -rect.top / distance)) + ")";
    }
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(body);
    measure();

    const refs = body.querySelectorAll("a.footnote");
    refs.forEach((ref, index) => {
      const note = document.getElementById(decodeURIComponent(ref.hash.slice(1)));
      if (!note) return;
      const aside = document.createElement("aside");
      aside.id = "note-preview-" + index;
      aside.className = "note-preview";
      aside.hidden = true;
      aside.append(...note.cloneNode(true).childNodes);
      aside.querySelectorAll(".reversefootnote").forEach(link => link.remove());
      aside.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      const block = ref.closest("p, li, blockquote") || ref.parentElement;
      block.after(aside);
      ref.setAttribute("aria-expanded", "false");
      ref.setAttribute("aria-controls", aside.id);
      ref.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        aside.hidden = !aside.hidden;
        ref.setAttribute("aria-expanded", String(!aside.hidden));
        measure();
      });
    });
  }

  function openQuote() {
    const quote = document.getElementById(location.hash.slice(1));
    const group = quote?.closest("details");
    if (group) {
      group.open = true;
      quote.scrollIntoView({ block: "center" });
    }
  }

  if (document.querySelector(".home-page")) setupHome();
  if (document.querySelector("#private-tracker")) setupTracker();
  if (document.querySelector(".reading-page")) setupBooks();
  if (document.querySelector(".quotes-page")) {
    openQuote();
    window.addEventListener("hashchange", openQuote);
  }
  if (document.querySelector("#post-body")) setupPost();
})();
