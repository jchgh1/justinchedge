(() => {
  "use strict";

  function setupFilter(bar, onChange, closeDelay = 2000) {
    const current = bar.querySelector(".expanding-filter-current");
    const options = bar.querySelector(".expanding-filter-options");
    const choices = Array.from(options.querySelectorAll("[data-choice]"));
    let selected = 0;
    let timer;
    let hovered = false;

    function resetTimer() {
      clearTimeout(timer);
      if (!hovered && bar.classList.contains("is-expanded")) {
        timer = setTimeout(() => expand(false), closeDelay);
      }
    }

    function expand(open) {
      if (!open && options.contains(document.activeElement)) current.focus({ preventScroll: true });
      bar.classList.toggle("is-expanded", open);
      current.setAttribute("aria-expanded", String(open));
      options.setAttribute("aria-hidden", String(!open));
      options.toggleAttribute("inert", !open);
      resetTimer();
    }

    function select(index) {
      selected = index;
      current.textContent = choices[index].textContent;
      choices.forEach((choice, i) => choice.setAttribute("aria-pressed", String(i === index)));
      onChange(choices[index].dataset.choice, current.textContent);
    }

    // Watch the whole bar so crossing between choices never starts the timer.
    function trackHover(event) {
      if (event.pointerType === "touch") return;
      hovered = event.type === "pointerenter";
      resetTimer();
    }
    bar.addEventListener("pointerenter", trackHover);
    bar.addEventListener("pointerleave", trackHover);
    bar.addEventListener("pointercancel", trackHover);
    current.addEventListener("click", () => {
      if (bar.hasAttribute("data-writing-filter") || bar.classList.contains("is-expanded")) {
        select((selected + 1) % choices.length);
      }
      expand(true);
    });
    choices.forEach((choice, index) => choice.addEventListener("click", () => {
      select(index);
      expand(true);
    }));
    bar.addEventListener("keydown", event => {
      if (event.key === "Escape") expand(false);
      else resetTimer();
    });
    const defaultIndex = choices.findIndex(choice => choice.dataset.choice === "all");
    select(defaultIndex);
    bar.hidden = false;
    return () => {
      expand(false);
      select(defaultIndex);
    };
  }

  function setupTracker() {
    const form = document.querySelector("#tracker-password-form");
    const input = document.querySelector("#tracker-password");
    const content = document.querySelector("#tracker-content");
    const bar = content.querySelector("[data-tracker-filter]");
    const panels = content.querySelectorAll("[data-panel]");
    const empty = content.querySelector("#tracker-all-empty");
    setupFilter(bar, key => {
      const all = key === "all";
      panels.forEach(panel => {
        panel.hidden = all ? !panel.querySelector(".tracker-static-item") : panel.dataset.panel !== key;
      });
      empty.hidden = !all || Boolean(content.querySelector(".tracker-static-item"));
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

  function setupShortcut(resetHome) {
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
      if (clicks === 1) resetHome();
      timer = setTimeout(() => { clicks = 0; }, 650);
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
    if (!year) {
      rest = rest.replace(/\b(\d{4})\b/, (_, value) => {
        year = Number(value);
        return " ";
      });
    }
    return { month, day, year, keywords: rest.trim(), terms: termsOf(rest) };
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

  function setupArchive(input, entries, update) {
    const toggle = document.querySelector("#archive-toggle");
    const dates = document.querySelector("#archive-dates");
    const years = new Map();
    let browsingByChoice = false;
    const monthName = month => new Date(2000, month - 1, 1).toLocaleString("en-US", { month: "long" });

    function setOpen(open) {
      dates.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }

    function makePeriod(parent, year, month) {
      const button = document.createElement("button");
      const count = document.createElement("span");
      const label = month ? monthName(month) + " " + year : String(year);
      button.type = "button";
      button.append(month ? monthName(month) : String(year), " ", count);
      parent.appendChild(button);
      button.addEventListener("click", () => {
        const { keywords } = parseQuery(input.value);
        const selected = button.getAttribute("aria-pressed") === "true";
        const date = selected ? (month ? String(year) : "") : label;
        browsingByChoice = !date;
        input.value = [date, keywords].filter(Boolean).join(" ");
        update();
      });
      return { button, count, label, total: 0 };
    }

    // Jekyll supplies the posts newest first. Keep the same order in the calendar.
    for (const item of entries) {
      const { year, month } = item;
      if (!years.has(year)) {
        const row = document.createElement("div");
        row.className = "archive-year";
        const period = makePeriod(row, year);
        const list = document.createElement("div");
        list.className = "archive-months";
        row.appendChild(list);
        dates.appendChild(row);
        years.set(year, { row, period, list, months: new Map() });
      }
      const group = years.get(year);
      if (!group.months.has(month)) group.months.set(month, makePeriod(group.list, year, month));
      item.periods = [group.period, group.months.get(month)];
    }

    function showPeriod(period, selected) {
      const { button, count, label, total } = period;
      button.hidden = !total;
      count.textContent = "(" + total + ")";
      button.setAttribute("aria-label", label + ", " + total + (total === 1 ? " post" : " posts"));
      button.setAttribute("aria-pressed", String(selected));
      period.total = 0;
    }

    toggle.hidden = !years.size;
    toggle.addEventListener("click", () => {
      browsingByChoice = dates.hidden;
      setOpen(browsingByChoice);
      update();
    });
    input.closest(".search-box").addEventListener("keydown", event => {
      if (event.key === "Escape" && !dates.hidden) {
        event.preventDefault();
        if (dates.contains(document.activeElement)) toggle.focus();
        browsingByChoice = false;
        setOpen(false);
        update();
      }
    });

    return {
      onSearch(search) {
        if (!input.value.trim() || search.year) browsingByChoice = false;
        setOpen(browsingByChoice || (!search.day && years.has(search.year)));
      },
      get open() { return !dates.hidden; },
      render(search) {
        for (const [year, group] of years) {
          group.row.hidden = !group.period.total;
          showPeriod(group.period, search.year === year && !search.month);
          for (const [month, period] of group.months) {
            showPeriod(period, search.year === year && search.month === month && !search.day);
          }
        }
      }
    };
  }

  function setupHome() {
    const input = document.querySelector("#search-input");
    const suggestions = document.querySelector("#date-suggestions");
    const pinned = document.querySelector(".pinned-group");
    const heading = document.querySelector("#all-posts-label");
    const empty = document.querySelector("#search-empty");
    const entries = Array.from(document.querySelectorAll("[data-post]"), entry => {
      const [year, month, day] = entry.dataset.date.split("-").map(Number);
      const date = year ? new Date(year, month - 1, day).toLocaleDateString("en-US",
        { month: "long", day: "numeric", year: "numeric" }) : "";
      const text = normalize([entry.dataset.search, date, entry.dataset.date].join(" "));
      return { entry, year, month, day, date, text };
    });
    let category;
    const archive = setupArchive(input, entries, update);
    const clear = bindSearch(input, () => {
      const search = parseQuery(input.value.trim());
      archive.onSearch(search);
      update(search);
    });

    function update(search = parseQuery(input.value.trim())) {
      const query = input.value.trim();
      const browsing = archive.open || Boolean(query);
      const inCategory = entry => category === "all" || entry.dataset.type === category;
      if (pinned) pinned.hidden = browsing || category !== "all";
      let posts = 0;
      suggestions.replaceChildren();
      for (const { entry, year, month, day, date, text, periods } of entries) {
        const relevant = inCategory(entry) && matches(text, search.terms);
        // Counts ignore the selected date so other months stay available.
        if (relevant) periods.forEach(period => period.total++);
        const correctDate = (!search.month || search.month === month) && (!search.day || search.day === day)
          && (!search.year || search.year === year);
        const excluded = !browsing && entry.hasAttribute("data-pinned");
        entry.hidden = excluded || !relevant || !correctDate;
        if (entry.hidden) continue;
        posts++;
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
      archive.render(search);
      heading.hidden = !posts;
      clear.hidden = !query;
      document.querySelector("#search-status").textContent = query ? posts + (posts === 1 ? " result" : " results") : "";
      empty.hidden = posts > 0;
      empty.textContent = query ? "No matches." : category === "fiction" ? "No fiction yet." : category === "travel" ? "No travel posts yet." : category === "essay" ? "No essays yet." : "No posts yet.";
    }

    input.addEventListener("keydown", event => {
      if (event.key === "Escape") suggestions.hidden = true;
    });
    const resetFilter = setupFilter(document.querySelector("[data-writing-filter]"), (key, label) => {
      category = key;
      heading.textContent = key === "all" ? "All posts" : label;
      update();
    }, 1700);
    setupShortcut(() => {
      input.value = "";
      archive.onSearch(parseQuery(""));
      resetFilter();
      if (location.search || location.hash) history.replaceState(null, "", location.pathname);
      window.scrollTo(0, 0);
    });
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

    // Author links can filter the books already on this page.
    list.addEventListener("click", event => {
      const link = event.target.closest("a.book-author");
      if (!link || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.href !== location.href) {
        history.replaceState({ shelf, query: input.value, author }, "", location.href);
        history.pushState(null, "", link.href);
      }
      author = link.dataset.author;
      shelf = "all";
      input.value = author;
      update();
      window.scrollTo(0, 0);
    });

    window.addEventListener("popstate", event => {
      author = event.state?.author ?? new URLSearchParams(location.search).get("author");
      shelf = event.state?.shelf || (author || location.hash ? "all" : "recommended");
      input.value = event.state?.query ?? author ?? "";
      update();
    });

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
    if (sort.value !== "title") reorder();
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

  function setupQuotes() {
    for (const group of document.querySelectorAll(".quote-author-group")) {
      const extra = group.querySelectorAll("blockquote + blockquote");
      if (!extra.length) continue;

      const author = group.querySelector(".quote-author-name");
      const button = document.createElement("button");
      button.type = "button";
      button.className = author.className;
      button.textContent = author.textContent;
      const panel = document.createElement("div");
      panel.className = "quote-extras";
      panel.id = group.id + "-extras";
      const contents = document.createElement("div");
      contents.append(...extra);
      panel.append(contents);
      button.setAttribute("aria-controls", panel.id);

      function setExpanded(open) {
        panel.toggleAttribute("inert", !open);
        button.setAttribute("aria-expanded", String(open));
      }

      button.addEventListener("click", () => setExpanded(panel.hasAttribute("inert")));
      setExpanded(false);
      author.replaceWith(panel, button);
    }

    async function openLinkedQuote() {
      const quote = document.getElementById(location.hash.slice(1));
      const panel = quote?.closest(".quote-extras[inert]");
      if (!panel) return;
      panel.nextElementSibling.click();
      await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
      if (!panel.hasAttribute("inert") && location.hash.slice(1) === quote.id) {
        quote.scrollIntoView({ block: "center" });
      }
    }
    openLinkedQuote();
    window.addEventListener("hashchange", openLinkedQuote);
  }

  if (document.querySelector(".home-page")) setupHome();
  if (document.querySelector("#private-tracker")) setupTracker();
  if (document.querySelector(".reading-page")) setupBooks();
  if (document.querySelector(".quotes-page")) setupQuotes();
  if (document.querySelector("#post-body")) setupPost();
})();
