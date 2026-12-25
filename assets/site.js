(() => {
  "use strict";

  function setupFilter(bar, onChange) {
    const indicator = bar.querySelector(".filter-indicator");
    const current = bar.querySelector(".expanding-filter-current");
    const options = bar.querySelector(".expanding-filter-options");
    const choices = Array.from(options.querySelectorAll("[data-choice]"));
    const all = choices.find(choice => choice.dataset.choice === "all");
    const search = bar.querySelector("#open-search");
    const tools = bar.nextElementSibling;
    const input = tools.querySelector("#search-input");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected = all;
    let slots;
    let expanded = false;
    let hovered = false;
    let gesture = null;
    let dragged = false;
    let idleTimer, glideTimer;

    function moveTo(slot) {
      bar.style.setProperty("--offset", slot * 100 + "%");
    }

    function resetTimer() {
      clearTimeout(idleTimer);
      if (expanded && !hovered && !gesture && !glideTimer) {
        idleTimer = setTimeout(close, 2000);
      }
    }

    function restoreLabel() {
      bar.classList.remove("is-returning");
      indicator.textContent = "";
    }
    indicator.addEventListener("transitionend", event => {
      if (event.propertyName === "transform" && !expanded) restoreLabel();
    });

    function expand() {
      // Keep the selected label at the origin and show each other category once.
      slots = [selected, ...choices.filter(choice => choice !== selected)];
      for (const choice of choices) {
        choice.hidden = choice === selected;
        choice.removeAttribute("data-landing");
      }
      moveTo(0);
      expanded = true;
      restoreLabel();
      bar.classList.add("is-expanded");
      current.setAttribute("aria-expanded", "true");
      options.setAttribute("aria-hidden", "false");
      options.inert = search.inert = false;
      tools.inert = true;
      resetTimer();
    }

    function close() {
      clearTimeout(idleTimer);
      clearTimeout(glideTimer);
      glideTimer = null;
      gesture = null;
      bar.classList.remove("is-dragging");
      if (!expanded) return;
      expanded = false;
      if (options.contains(document.activeElement) || document.activeElement === search) {
        current.focus({ preventScroll: true });
      }
      if (selected !== slots[0]) {
        // Carry the label inside the indicator until it reaches the first cell.
        indicator.textContent = current.textContent = selected.textContent;
        bar.classList.add("is-returning");
      }
      bar.classList.remove("is-expanded");
      current.setAttribute("aria-expanded", "false");
      options.setAttribute("aria-hidden", "true");
      options.inert = search.inert = true;
      tools.inert = false;
      if (reducedMotion.matches) restoreLabel();
    }

    function confirm(slot) {
      if (!expanded || glideTimer) return;
      if (slot === 0) return close();
      selected = slots[slot];
      clearTimeout(idleTimer);
      selected.setAttribute("data-landing", "");
      moveTo(slot);
      onChange(selected.dataset.choice);
      if (reducedMotion.matches) close();
      else glideTimer = setTimeout(close, 220);
    }

    current.addEventListener("click", event => {
      if (event.detail && dragged) return;
      if (expanded) close();
      else expand();
    });
    choices.forEach(choice => choice.addEventListener("click", event => {
      if (expanded && !(event.detail && dragged)) confirm(slots.indexOf(choice));
    }));
    search.addEventListener("click", () => {
      close();
      input.focus({ preventScroll: true });
    });

    // Capture from the original press, so a swipe can start on the closed button.
    bar.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || glideTimer) return;
      dragged = false;
      const button = event.target.closest("button");
      if (!button || button === search) return;
      const { left, width } = bar.getBoundingClientRect();
      gesture = { id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY, left, width };
      button.setPointerCapture(event.pointerId);
      resetTimer();
    });

    function drag(event) {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.x;
      if (!dragged) {
        const dy = event.clientY - gesture.y;
        if (gesture.type === "touch") {
          if (Math.hypot(dx, dy) < 5) return;
        } else if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
        if (!expanded && dx < 0) return;
        dragged = true;
        if (!expanded) expand();
        bar.classList.add("is-dragging");
      }
      const position = (event.clientX - gesture.left) / gesture.width - .5;
      const slot = Math.max(0, Math.min(slots.length - 1, position));
      // Follow the pointer continuously and snap to an option only on release.
      moveTo(slot);
      return slot;
    }

    bar.addEventListener("pointermove", drag);
    bar.addEventListener("pointerup", event => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const slot = drag(event);
      gesture = null;
      bar.classList.remove("is-dragging");
      if (dragged) confirm(Math.round(slot));
      else resetTimer();
    });
    function cancelDrag(event) {
      if (!gesture || event.pointerId !== gesture.id) return;
      gesture = null;
      bar.classList.remove("is-dragging");
      moveTo(0);
      resetTimer();
    }
    bar.addEventListener("pointercancel", cancelDrag);
    bar.addEventListener("lostpointercapture", cancelDrag);
    function trackHover(event) {
      if (event.pointerType === "touch") return;
      hovered = event.type === "pointerenter";
      resetTimer();
    }
    bar.addEventListener("pointerenter", trackHover);
    bar.addEventListener("pointerleave", trackHover);
    bar.addEventListener("focusin", resetTimer);
    bar.addEventListener("keydown", event => {
      if (!expanded || glideTimer) return;
      resetTimer();
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const buttons = [current, ...slots.slice(1)];
        const step = event.key === "ArrowRight" ? 1 : -1;
        const slot = (buttons.indexOf(event.target) + step + buttons.length) % buttons.length;
        buttons[slot].focus({ preventScroll: true });
        moveTo(slot);
      }
    });
    function dismiss(event) {
      if (expanded && !bar.contains(event.target)) close();
    }
    document.addEventListener("focusin", dismiss);
    document.addEventListener("click", dismiss);

    function reset() {
      close();
      restoreLabel();
      selected = all;
      current.textContent = all.textContent;
      onChange(all.dataset.choice);
    }
    reset();
    bar.hidden = false;
    return reset;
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
        location.assign(new URL("secret/", name.href));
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
    const clear = input.closest(".search-row").querySelector(".search-clear");
    input.addEventListener("input", update);
    clear.addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    return clear;
  }

  function setupArchive(input, entries, update) {
    const dates = document.querySelector("#archive-dates");
    const years = new Map();
    const monthName = month => new Date(2000, month - 1, 1).toLocaleString("en-US", { month: "long" });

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
        if (!date) {
          dates.hidden = true;
          input.focus({ preventScroll: true });
        }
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

    input.closest(".search-box").addEventListener("keydown", event => {
      if (event.key === "Escape" && !dates.hidden) {
        event.preventDefault();
        if (dates.contains(document.activeElement)) input.focus();
        dates.hidden = true;
        update();
      }
    });

    return {
      onSearch(search) {
        dates.hidden = Boolean(search.day) || !years.has(search.year);
      },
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

  function prefetchCollections() {
    if (HTMLScriptElement.supports?.("speculationrules") || navigator.connection?.saveData) return;
    for (const link of document.querySelectorAll(".collections a")) {
      const hint = document.createElement("link");
      hint.rel = "prefetch";
      hint.href = link.href;
      document.head.append(hint);
    }
  }

  function setupHome() {
    prefetchCollections();
    const input = document.querySelector("#search-input");
    const suggestions = document.querySelector("#date-suggestions");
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
      const inCategory = entry => category === "all" || entry.dataset.type === category;
      let posts = 0;
      suggestions.replaceChildren();
      for (const { entry, year, month, day, date, text, periods } of entries) {
        const relevant = inCategory(entry) && matches(text, search.terms);
        // Counts ignore the selected date so other months stay available.
        if (relevant) periods.forEach(period => period.total++);
        const correctDate = (!search.month || search.month === month) && (!search.day || search.day === day)
          && (!search.year || search.year === year);
        entry.hidden = !relevant || !correctDate;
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
      clear.hidden = !query;
      document.querySelector("#search-status").textContent = query ? posts + (posts === 1 ? " result" : " results") : "";
      empty.hidden = posts > 0;
      empty.textContent = query ? "No matches." : category === "fiction" ? "No fiction yet." : category === "travel" ? "No travel posts yet." : category === "essay" ? "No essays yet." : "No posts yet.";
    }

    input.addEventListener("keydown", event => {
      if (event.key === "Escape") suggestions.hidden = true;
    });
    const resetFilter = setupFilter(document.querySelector("[data-writing-filter]"), key => {
      category = key;
      update();
    });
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
    // Place a series by its own title without changing the individual book IDs.
    for (const series of list.querySelectorAll(".book-series")) {
      const title = series.querySelector(".book-title").textContent;
      const next = [...list.children].find(item => item.querySelector(".book-title").textContent > title);
      list.insertBefore(series, next || null);
    }
    const books = Array.from(list.children);
    const input = document.querySelector("#book-search");
    const sort = document.querySelector("#book-sort");
    const buttons = document.querySelectorAll("[data-shelf]");
    const bookSection = document.querySelector("#reading-books");
    const articleSection = document.querySelector("#reading-articles");
    const articles = Array.from(document.querySelectorAll("#reading-articles .book-entry"));
    const filters = document.querySelector("#reading-filters");
    const status = document.querySelector("#book-status");
    let kind = "both";
    let author = new URLSearchParams(location.search).get("author");
    let shelf = author || location.hash ? "all" : "recommended";
    input.value = author || "";
    const clear = bindSearch(input, () => {
      author = null;
      if (location.search || location.hash) history.replaceState(null, "", location.pathname);
      update();
    });

    function countLabel(n, noun) {
      return n + " " + noun + (n === 1 ? "" : "s");
    }

    function readDate(book) {
      return orders[order].direction > 0 && book.dataset.firstRead ? book.dataset.firstRead : book.dataset.read;
    }

    function updateYearHeadings() {
      list.querySelectorAll(".book-year").forEach(heading => heading.remove());
      if (shelf !== "all" || orders[order].direction === 0) return;

      // Use the visible books in their current sort order so searches skip empty years.
      let previousYear;
      for (const book of list.querySelectorAll(".book-entry:not([hidden])")) {
        const year = readDate(book).slice(0, 4) || "Undated";
        if (year === previousYear) continue;
        const heading = document.createElement("h2");
        heading.className = "book-year feed-section-label";
        heading.textContent = year;
        book.before(heading);
        previousYear = year;
      }
    }

    function update() {
      const terms = termsOf(input.value);
      const mixed = shelf === "recommended" && articles.length > 0;
      const showBooks = !mixed || kind !== "articles";
      const showArticles = mixed && kind !== "books";
      let count = 0;
      let seriesDateChanged = false;
      buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.shelf === shelf)));
      for (const book of books) {
        const writer = book.querySelector(".book-author").dataset.author;
        const title = book.querySelector(".book-title").textContent;
        const onShelf = shelf === "recommended" ? book.dataset.recommend === "true" : !book.hasAttribute("data-volume");
        book.hidden = !onShelf || (author !== null && writer !== author);
        if (book.hidden) continue;
        const volumes = book.querySelectorAll("li");
        const text = normalize(title + " " + writer);
        if (volumes.length) {
          const dates = [];
          for (const volume of volumes) {
            volume.hidden = !matches(text + " " + normalize(volume.firstElementChild.textContent), terms);
            if (!volume.hidden) dates.push(volume.querySelector("time").dateTime);
          }
          book.hidden = !dates.length;
          if (book.hidden) continue;
          count += dates.length;
          // A search for one volume should use that volume's own year.
          const previous = readDate(book);
          dates.sort();
          book.dataset.firstRead = dates[0];
          book.dataset.read = dates[dates.length - 1];
          if (previous !== readDate(book)) seriesDateChanged = true;
        } else {
          book.hidden = !matches(text, terms);
          if (!book.hidden) count++;
        }
      }
      let articleCount = 0;
      for (const article of articles) {
        article.hidden = !matches(normalize(article.textContent), terms);
        if (!article.hidden) articleCount++;
      }
      if (articleSection) articleSection.hidden = !showArticles || !articleCount;
      bookSection.hidden = !showBooks || !count;
      const heading = bookSection.querySelector(":scope > h2");
      if (heading) heading.hidden = !mixed;
      if (seriesDateChanged && orders[order].direction) sortBooks();
      updateYearHeadings();
      sort.hidden = !showBooks;
      clear.hidden = !input.value;
      if (filters) {
        filters.hidden = !mixed;
        for (const button of filters.querySelectorAll("[data-kind]")) {
          const isArticle = button.dataset.kind === "articles";
          const active = button.dataset.kind === kind;
          const label = isArticle ? countLabel(articleCount, "article") : countLabel(count, "book");
          button.textContent = label;
          button.title = active ? "Show both" : "Show only " + button.dataset.kind;
          button.setAttribute("aria-pressed", String(active));
          button.setAttribute("aria-label", label + ". " + button.title);
        }
      }
      status.textContent = countLabel(count, "book");
      status.hidden = mixed;
      const empty = document.querySelector("#books-empty");
      empty.hidden = (showBooks && count > 0) || (showArticles && articleCount > 0);
      empty.textContent = !showBooks ? "No matching articles." : !showArticles ? "No matching books." : "No matching recommendations.";
    }

    // Author links can filter the books already on this page.
    list.addEventListener("click", event => {
      const link = event.target.closest("a.book-author");
      if (!link || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.href !== location.href) {
        history.replaceState({ shelf, query: input.value, author, kind }, "", location.href);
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
      kind = event.state?.kind || "both";
      shelf = event.state?.shelf || (author || location.hash ? "all" : "recommended");
      input.value = event.state?.query ?? author ?? "";
      update();
    });

    const orders = [
      { label: "A–Z", direction: 0 },
      { label: "Last read", direction: -1 },
      { label: "First read", direction: 1 }
    ];
    let order = 0;
    function cycleSort() {
      order = (order + 1) % orders.length;
      const { label } = orders[order];
      const next = orders[(order + 1) % orders.length].label;
      sort.textContent = label;
      sort.setAttribute("aria-label", "Sort books: " + label + ". Switch to " + next);
      sortBooks();
      updateYearHeadings();
    }

    function sortBooks() {
      const { direction } = orders[order];
      const byDate = direction !== 0;
      const ordered = books.slice();
      if (byDate) ordered.sort((a, b) => {
        const left = readDate(a), right = readDate(b);
        if (!left || !right) return Number(!left) - Number(!right);
        // Keep year-only entries after exact dates within their year in either direction.
        if (left.slice(0, 4) === right.slice(0, 4) && left.length !== right.length) {
          return right.length - left.length;
        }
        return left.localeCompare(right) * direction;
      });
      for (const book of ordered) {
        for (const time of book.querySelectorAll("time")) time.hidden = !byDate;
        list.appendChild(book);
      }
    }
    document.querySelectorAll("[data-kind]").forEach(button => button.addEventListener("click", () => {
      kind = kind === button.dataset.kind ? "both" : button.dataset.kind;
      update();
    }));
    buttons.forEach(button => button.addEventListener("click", () => {
      shelf = button.dataset.shelf;
      kind = "both";
      update();
    }));
    sort.addEventListener("click", cycleSort);
    document.querySelector("#book-tools").hidden = false;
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
    let expandedPanel = null;

    function setExpanded(panel, open) {
      panel.toggleAttribute("inert", !open);
      panel.nextElementSibling.setAttribute("aria-expanded", String(open));
    }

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

      author.replaceWith(panel, button);
      setExpanded(panel, false);
      button.addEventListener("click", () => {
        if (expandedPanel) setExpanded(expandedPanel, false);
        expandedPanel = expandedPanel === panel ? null : panel;
        if (expandedPanel) setExpanded(expandedPanel, true);
      });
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
  if (document.querySelector(".reading-page")) setupBooks();
  if (document.querySelector(".quotes-page")) setupQuotes();
  if (document.querySelector("#post-body")) setupPost();
})();
