/* ============================================================
   KAGOJ GHOR — LANDING PAGE
   Hero shelf, categories, rails, pre-orders, filters, authors,
   book of the month, FAQ and gentle motion.
   ============================================================ */

(function () {
  "use strict";

  const { $, $$, money, getBook, getAuthor, authorOf, bookCardMarkup, preorderCardMarkup, shelfBookMarkup, icon, esc } = window.UI;

  const CATEGORY_META = {
    Fiction: { color: "#E8553D", ink: "#151515", label: "Stories" },
    "Non-fiction": { color: "#2747D8", ink: "#FBF7EE", label: "True stories" },
    Islamic: { color: "#6CC3A0", ink: "#151515", label: "Reflection" },
    Academic: { color: "#F2B33D", ink: "#151515", label: "Study" },
    Children: { color: "#151515", ink: "#FBF7EE", label: "Little readers" },
    "Self-help": { color: "#F3EAD8", ink: "#151515", label: "Slow growth" }
  };

  const LANGUAGES = ["Bangla", "English"];
  const PUBLISHERS = [...new Set(BOOKS.map((book) => book.publisher))].sort();
  const MAX_PRICE = Math.ceil(Math.max(...BOOKS.map((book) => book.price)) / 50) * 50;
  const PAGE_SIZE = 12;

  const state = {
    q: "",
    language: "",
    category: "",
    author: "",
    publisher: "",
    maxPrice: MAX_PRICE,
    preorderOnly: false,
    sort: "bestselling",
    visible: PAGE_SIZE
  };

  const reduced = window.UI.prefersReducedMotion();

  /* ---------- render: hero ---------- */
  function renderHero() {
    const shelf = $("#heroShelf");
    if (!shelf) return;
    const picks = BOOKS.filter((book) => book.bestseller).slice(0, 7);
    shelf.innerHTML = picks.map(shelfBookMarkup).join("");
    const titles = $("#statTitles");
    if (titles) titles.textContent = String(BOOKS.length);
    const authors = $("#statAuthors");
    if (authors) authors.textContent = String(AUTHORS.length).padStart(2, "0");
    const ratings = BOOKS.map((book) => Number(book.rating) || 0);
    const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    const ratingEl = $("#statRating");
    if (ratingEl) ratingEl.innerHTML = `${average.toFixed(1)}<em>/5</em>`;
    const reviewsAverage = $("#reviewsAverage");
    if (reviewsAverage) reviewsAverage.textContent = average.toFixed(1);
    const reviewsStars = $("#reviewsStars");
    if (reviewsStars) {
      reviewsStars.style.setProperty("--rating", average.toFixed(1));
      reviewsStars.setAttribute("aria-label", `${average.toFixed(1)} out of 5 stars`);
    }
    window.UI.icons();
  }

  function initShelfParallax() {
    const stage = $("#heroStage");
    const tilt = $("#shelfTilt");
    if (!stage || !tilt || reduced) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let frame = 0;
    let nextX = 4;
    let nextY = -4;

    const apply = () => {
      tilt.style.setProperty("--tilt-x", nextX.toFixed(2) + "deg");
      tilt.style.setProperty("--tilt-y", nextY.toFixed(2) + "deg");
      frame = 0;
    };

    stage.addEventListener("pointermove", (event) => {
      const rect = stage.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      nextY = nx * 11;
      nextX = 4 - ny * 9;
      if (!frame) frame = window.requestAnimationFrame(apply);
    });

    stage.addEventListener("pointerleave", () => {
      nextX = 4;
      nextY = -4;
      if (!frame) frame = window.requestAnimationFrame(apply);
    });
  }

  /* ---------- render: categories ---------- */
  function renderCategories() {
    const mount = $("#categoryGrid");
    if (!mount) return;
    const counts = {};
    BOOKS.forEach((book) => {
      counts[book.category] = (counts[book.category] || 0) + 1;
    });
    mount.innerHTML = Object.keys(CATEGORY_META)
      .map((category, index) => {
        const meta = CATEGORY_META[category];
        const count = counts[category] || 0;
        return `<button class="cat-spine reveal" type="button" data-category-filter="${esc(category)}" style="--cat:${meta.color};--cat-ink:${meta.ink};--d:${index * 55}ms" aria-label="Browse ${esc(category)} books, ${count} titles">
          <span class="cat-spine__top">0${index + 1} · ${esc(meta.label)}</span>
          <span class="cat-spine__title">${esc(category)}</span>
          <span class="cat-spine__bottom">
            <span class="cat-spine__count">${String(count).padStart(2, "0")}</span>
            <span class="cat-spine__count"><small>titles</small></span>
          </span>
        </button>`;
      })
      .join("");
  }

  /* ---------- render: rails ---------- */
  function renderRails() {
    const bestsellerRail = $("#bestsellerRail");
    if (bestsellerRail) {
      const books = BOOKS.filter((book) => book.bestseller).sort((a, b) => b.rating - a.rating).slice(0, 10);
      bestsellerRail.innerHTML = books
        .map((book, index) => {
          const card = document.createElement("div");
          card.innerHTML = bookCardMarkup(book, { reveal: true });
          const el = card.firstElementChild;
          el.style.setProperty("--d", `${Math.min(index, 5) * 45}ms`);
          return el.outerHTML;
        })
        .join("");
    }

    const newRail = $("#newRail");
    if (newRail) {
      const books = BOOKS.filter((book) => !book.preorder)
        .sort((a, b) => new Date(b.published) - new Date(a.published))
        .slice(0, 10);
      newRail.innerHTML = books
        .map((book, index) => {
          const card = document.createElement("div");
          card.innerHTML = bookCardMarkup(book, { reveal: true });
          const el = card.firstElementChild;
          el.style.setProperty("--d", `${Math.min(index, 5) * 45}ms`);
          return el.outerHTML;
        })
        .join("");
    }
    window.UI.icons();
    bindRails();
  }

  function scrollRail(rail, direction) {
    rail.scrollBy({ left: direction * Math.max(240, rail.clientWidth * 0.8), behavior: reduced ? "auto" : "smooth" });
  }

  function bindRails() {
    ["bestsellerRail", "newRail"].forEach((id) => {
      const rail = document.getElementById(id);
      if (!rail) return;
      const prev = document.querySelector(`[data-rail-prev="${id}"]`);
      const next = document.querySelector(`[data-rail-next="${id}"]`);
      const update = () => {
        if (prev) prev.disabled = rail.scrollLeft <= 4;
        if (next) next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      };
      if (prev) prev.onclick = () => scrollRail(rail, -1);
      if (next) next.onclick = () => scrollRail(rail, 1);
      rail.onscroll = update;
      window.setTimeout(update, 60);
      window.addEventListener("resize", update, { passive: true });
    });
  }

  /* ---------- render: pre-orders ---------- */
  function renderPreorders() {
    const books = BOOKS.filter((book) => book.preorder).sort((a, b) => new Date(a.releaseDate) - new Date(b.releaseDate));
    const releases = $("#preorderReleases");
    if (releases) {
      releases.innerHTML = books
        .slice(0, 4)
        .map(
          (book) => `<div class="preorder__release">
            <span class="preorder__date">${window.UI.shortDate(book.releaseDate)}</span>
            <span>${esc(book.title)}</span>
            <strong>${money(book.price)}</strong>
          </div>`
        )
        .join("");
    }
    const cards = $("#preorderCards");
    if (cards) {
      cards.innerHTML = books.slice(0, 3).map(preorderCardMarkup).join("");
      window.UI.icons();
    }
  }

  /* ---------- render: authors ---------- */
  function renderAuthors() {
    const mount = $("#authorsGrid");
    if (!mount) return;
    const colors = ["#F2B33D", "#E8553D", "#6CC3A0", "#2747D8", "#F3EAD8", "#151515"];
    mount.innerHTML = AUTHORS.map((author, index) => {
      const count = BOOKS.filter((book) => book.authorId === author.id).length;
      return `<button class="author-card reveal" type="button" data-author-filter="${esc(author.id)}" style="--author-color:${colors[index % colors.length]};--d:${index * 55}ms" aria-label="Browse ${count} books by ${esc(author.name)}">
        <span class="author-card__top"><span>Author ${String(index + 1).padStart(2, "0")}</span><span>${String(count).padStart(2, "0")} books</span></span>
        <span class="author-card__body">
          <span class="author-card__photo">
            <img class="imgfade" src="${esc(author.photo)}" alt="Portrait of ${esc(author.name)}" width="640" height="640" loading="lazy" onload="this.classList.add('is-loaded')" onerror="this.onerror=null;this.src='/assets/img/fallback-avatar.svg';this.classList.add('is-loaded')">
          </span>
          <span>
            <span class="author-card__name">${esc(author.name)}</span>
            <span class="author-card__role">${esc(author.role)}</span>
            <span class="author-card__bio">${esc(author.bio)}</span>
          </span>
        </span>
        <span class="author-card__foot">
          <span class="author-card__books">${icon("library")} ${count} title${count === 1 ? "" : "s"} on the shelf</span>
          <span class="author-card__arrow">${icon("arrow-up-right")}</span>
        </span>
      </button>`;
    }).join("");
    window.UI.icons();
  }

  /* ---------- render: book of the month ---------- */
  function renderBookOfMonth() {
    const book = getBook("BG-101");
    if (!book) return;
    const author = authorOf(book);
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set("botmTitle", book.title);
    set("botmTitleBn", book.titleBn);
    set("botmAuthor", author.name);
    set("botmMeta", `${book.category} · ${book.pages} pages`);
    set("botmSummary", book.summary);
    set("botmQuote", `“${window.UI.truncate(book.firstPageExcerpt, 155)}”`);
    set("botmLeftExcerpt", window.UI.truncate(book.firstPageExcerpt, 185));
    set("botmPrice", money(book.price));
    const old = document.getElementById("botmOldPrice");
    if (old) {
      old.textContent = money(book.oldPrice);
      old.hidden = !book.oldPrice;
    }
    const link = document.getElementById("botmLink");
    if (link) link.href = `/book?id=${encodeURIComponent(book.id)}`;
    const stars = document.getElementById("botmStars");
    if (stars) {
      stars.style.setProperty("--rating", book.rating);
      stars.setAttribute("aria-label", `${book.rating} out of 5 stars`);
    }
  }

  /* ---------- shop: setup ---------- */
  function populateSelects() {
    const authorSelect = $("#authorFilter");
    if (authorSelect) {
      authorSelect.innerHTML =
        `<option value="">All authors</option>` +
        AUTHORS.map((author) => {
          const count = BOOKS.filter((book) => book.authorId === author.id).length;
          return `<option value="${esc(author.id)}">${esc(author.name)} (${count})</option>`;
        }).join("");
    }
    const publisherSelect = $("#publisherFilter");
    if (publisherSelect) {
      publisherSelect.innerHTML =
        `<option value="">All publishers</option>` +
        PUBLISHERS.map((publisher) => `<option value="${esc(publisher)}">${esc(publisher)}</option>`).join("");
    }
    const total = $("#shopTotal");
    if (total) total.textContent = String(BOOKS.length);
    const resultTotal = $("#resultTotal");
    if (resultTotal) resultTotal.textContent = String(BOOKS.length);

    const categories = ["", ...Object.keys(CATEGORY_META)];
    $$("[data-cat-count]").forEach((el) => {
      const category = el.dataset.catCount;
      el.textContent = category ? String(BOOKS.filter((book) => book.category === category).length) : String(BOOKS.length);
    });
    void categories;

    const range = $("#priceRange");
    if (range) {
      range.max = String(MAX_PRICE);
      range.value = String(MAX_PRICE);
      updateRangeFill();
    }
  }

  function updateRangeFill() {
    const range = $("#priceRange");
    if (!range) return;
    const min = Number(range.min) || 0;
    const max = Number(range.max) || 100;
    const value = Number(range.value);
    const percent = ((value - min) / (max - min)) * 100;
    range.style.setProperty("--fill", percent + "%");
    const label = $("#priceValue");
    if (label) label.textContent = `Up to ${money(value)}`;
  }

  function setLanguageUI(language) {
    $$("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    });
  }

  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const language = params.get("language") || "";
    const category = params.get("category") || "";
    const author = params.get("author") || "";
    const publisher = params.get("publisher") || "";
    const sort = params.get("sort") || "bestselling";
    const preorder = params.get("preorder") === "1";

    state.q = q;
    state.language = LANGUAGES.includes(language) ? language : "";
    state.category = category in CATEGORY_META ? category : "";
    state.author = AUTHORS.some((item) => item.id === author) ? author : "";
    state.publisher = PUBLISHERS.includes(publisher) ? publisher : "";
    state.preorderOnly = preorder;
    state.sort = ["bestselling", "newest", "price-low", "price-high", "rating"].includes(sort) ? sort : "bestselling";
    state.visible = PAGE_SIZE;

    const search = $("#filterSearch");
    if (search) search.value = state.q;
    setLanguageUI(state.language);
    const categoryRadio = document.querySelector(`input[name="category"][value="${CSS.escape(state.category)}"]`);
    if (categoryRadio) categoryRadio.checked = true;
    const authorSelect = $("#authorFilter");
    if (authorSelect) authorSelect.value = state.author;
    const publisherSelect = $("#publisherFilter");
    if (publisherSelect) publisherSelect.value = state.publisher;
    const preorderOnly = $("#preorderOnly");
    if (preorderOnly) preorderOnly.checked = state.preorderOnly;
    const sortSelect = $("#sortSelect");
    if (sortSelect) sortSelect.value = state.sort;
    const range = $("#priceRange");
    if (range) {
      state.maxPrice = MAX_PRICE;
      range.value = String(MAX_PRICE);
      updateRangeFill();
    }
  }

  function activeFilterCount() {
    let count = 0;
    if (state.q) count += 1;
    if (state.language) count += 1;
    if (state.category) count += 1;
    if (state.author) count += 1;
    if (state.publisher) count += 1;
    if (state.maxPrice < MAX_PRICE) count += 1;
    if (state.preorderOnly) count += 1;
    return count;
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.language) params.set("language", state.language);
    if (state.category) params.set("category", state.category);
    if (state.author) params.set("author", state.author);
    if (state.publisher) params.set("publisher", state.publisher);
    if (state.preorderOnly) params.set("preorder", "1");
    if (state.sort !== "bestselling") params.set("sort", state.sort);
    const query = params.toString();
    const url = window.location.pathname + (query ? "?" + query : "") + "#shop";
    try {
      window.history.replaceState(null, "", url);
    } catch (error) {
      /* some browsers restrict history changes on file:// — filters still work */
    }
  }

  function filteredBooks() {
    const term = state.q.trim().toLowerCase();
    let list = BOOKS.filter((book) => {
      const author = authorOf(book);
      if (state.language && book.language !== state.language) return false;
      if (state.category && book.category !== state.category) return false;
      if (state.author && book.authorId !== state.author) return false;
      if (state.publisher && book.publisher !== state.publisher) return false;
      if (book.price > state.maxPrice) return false;
      if (state.preorderOnly && !book.preorder) return false;
      if (term) {
        const haystack = [book.title, book.titleBn, book.isbn, book.publisher, book.category, book.language, author.name, author.nameBn]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    if (state.sort === "bestselling") {
      list = list.sort((a, b) => Number(b.bestseller) - Number(a.bestseller) || b.rating - a.rating);
    } else if (state.sort === "newest") {
      list = list.sort((a, b) => new Date(b.published) - new Date(a.published));
    } else if (state.sort === "price-low") {
      list = list.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-high") {
      list = list.sort((a, b) => b.price - a.price);
    } else if (state.sort === "rating") {
      list = list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }

  function activeChipsMarkup() {
    const chips = [];
    const chip = (label, key) => `<span class="chip">${esc(label)}<button type="button" data-clear-filter="${key}" aria-label="Remove ${esc(label)} filter">${icon("x")}</button></span>`;
    if (state.q) chips.push(chip(`“${state.q}”`, "q"));
    if (state.language) chips.push(chip(state.language, "language"));
    if (state.category) chips.push(chip(state.category, "category"));
    if (state.author) {
      const author = getAuthor(state.author);
      if (author) chips.push(chip(author.name, "author"));
    }
    if (state.publisher) chips.push(chip(state.publisher, "publisher"));
    if (state.maxPrice < MAX_PRICE) chips.push(chip(`Under ${money(state.maxPrice)}`, "price"));
    if (state.preorderOnly) chips.push(chip("Pre-orders only", "preorder"));
    return chips.join("");
  }

  function renderShop() {
    const grid = $("#shopGrid");
    if (!grid) return;
    const list = filteredBooks();
    const shown = list.slice(0, state.visible);

    $("#resultCount").textContent = String(list.length);
    $("#filterCount").textContent = String(activeFilterCount());
    $("#activeChips").innerHTML = activeChipsMarkup();

    if (!shown.length) {
      grid.innerHTML = `<div class="shop-empty">
        <span class="shop-empty__icon">${icon("search-x")}</span>
        <h3>No books on this shelf yet</h3>
        <p>Try a different category, language or price — or let us find the title for you on WhatsApp.</p>
        <div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center">
          <button class="btn btn--ink btn--sm" type="button" data-reset-filters>Clear filters</button>
          <a class="btn btn--wa btn--sm" href="${window.UI.whatsappUrl("Hi, I am looking for a book that is not on your website.")}" target="_blank" rel="noopener">${icon("message-circle")} Ask us</a>
        </div>
      </div>`;
    } else {
      grid.innerHTML = shown.map((book) => bookCardMarkup(book)).join("");
    }

    const loadMore = $("#loadMore");
    if (loadMore) {
      const remaining = list.length - shown.length;
      loadMore.hidden = remaining <= 0;
      loadMore.disabled = remaining <= 0;
      loadMore.innerHTML = remaining > 0 ? `Load more books (${remaining} left) ${icon("chevron-down")}` : "All books shown";
    }

    window.UI.icons();
  }

  /* ---------- shop events ---------- */
  function bindShop() {
    const search = $("#filterSearch");
    if (search) {
      let timer = 0;
      search.addEventListener("input", () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          state.q = search.value;
          state.visible = PAGE_SIZE;
          renderShop();
          syncUrl();
        }, 130);
      });
    }

    $$("[data-language]").forEach((button) => {
      button.addEventListener("click", () => {
        state.language = button.dataset.language;
        state.visible = PAGE_SIZE;
        setLanguageUI(state.language);
        renderShop();
        syncUrl();
      });
    });

    $$('input[name="category"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.category = radio.value;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
      });
    });

    const authorSelect = $("#authorFilter");
    if (authorSelect) {
      authorSelect.addEventListener("change", () => {
        state.author = authorSelect.value;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
      });
    }

    const publisherSelect = $("#publisherFilter");
    if (publisherSelect) {
      publisherSelect.addEventListener("change", () => {
        state.publisher = publisherSelect.value;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
      });
    }

    const range = $("#priceRange");
    if (range) {
      range.addEventListener("input", () => {
        state.maxPrice = Number(range.value);
        state.visible = PAGE_SIZE;
        updateRangeFill();
        renderShop();
        syncUrl();
      });
    }

    const preorderOnly = $("#preorderOnly");
    if (preorderOnly) {
      preorderOnly.addEventListener("change", () => {
        state.preorderOnly = preorderOnly.checked;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
      });
    }

    const sortSelect = $("#sortSelect");
    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
      });
    }

    const reset = $("#resetFilters");
    if (reset) reset.addEventListener("click", clearFilters);

    const loadMore = $("#loadMore");
    if (loadMore) {
      loadMore.addEventListener("click", () => {
        state.visible += PAGE_SIZE;
        renderShop();
      });
    }

    const filterToggle = $("#filterToggle");
    const filters = $("#shopFilters");
    if (filterToggle && filters) {
      filterToggle.addEventListener("click", () => {
        const open = filters.classList.toggle("is-open");
        filterToggle.setAttribute("aria-expanded", String(open));
      });
    }

    document.addEventListener("click", (event) => {
      const clear = event.target.closest("[data-clear-filter]");
      if (!clear) return;
      const key = clear.dataset.clearFilter;
      if (key === "q") {
        state.q = "";
        if (search) search.value = "";
      }
      if (key === "language") {
        state.language = "";
        setLanguageUI("");
      }
      if (key === "category") {
        state.category = "";
        const all = document.querySelector('input[name="category"][value=""]');
        if (all) all.checked = true;
      }
      if (key === "author") {
        state.author = "";
        if (authorSelect) authorSelect.value = "";
      }
      if (key === "publisher") {
        state.publisher = "";
        if (publisherSelect) publisherSelect.value = "";
      }
      if (key === "price") {
        state.maxPrice = MAX_PRICE;
        if (range) range.value = String(MAX_PRICE);
        updateRangeFill();
      }
      if (key === "preorder") {
        state.preorderOnly = false;
        if (preorderOnly) preorderOnly.checked = false;
      }
      state.visible = PAGE_SIZE;
      renderShop();
      syncUrl();
    });

    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-reset-filters]")) clearFilters();
    });

    document.addEventListener("click", (event) => {
      const categoryButton = event.target.closest("[data-category-filter]");
      if (categoryButton) {
        state.category = categoryButton.dataset.categoryFilter;
        const radio = document.querySelector(`input[name="category"][value="${CSS.escape(state.category)}"]`);
        if (radio) radio.checked = true;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
        scrollToShop();
        return;
      }
      const authorButton = event.target.closest("[data-author-filter]");
      if (authorButton) {
        state.author = authorButton.dataset.authorFilter;
        if (authorSelect) authorSelect.value = state.author;
        state.visible = PAGE_SIZE;
        renderShop();
        syncUrl();
        scrollToShop();
      }
    });
  }

  function clearFilters() {
    state.q = "";
    state.language = "";
    state.category = "";
    state.author = "";
    state.publisher = "";
    state.maxPrice = MAX_PRICE;
    state.preorderOnly = false;
    state.sort = "bestselling";
    state.visible = PAGE_SIZE;

    const search = $("#filterSearch");
    if (search) search.value = "";
    setLanguageUI("");
    const all = document.querySelector('input[name="category"][value=""]');
    if (all) all.checked = true;
    const authorSelect = $("#authorFilter");
    if (authorSelect) authorSelect.value = "";
    const publisherSelect = $("#publisherFilter");
    if (publisherSelect) publisherSelect.value = "";
    const range = $("#priceRange");
    if (range) range.value = String(MAX_PRICE);
    updateRangeFill();
    const preorderOnly = $("#preorderOnly");
    if (preorderOnly) preorderOnly.checked = false;
    const sortSelect = $("#sortSelect");
    if (sortSelect) sortSelect.value = "bestselling";
    renderShop();
    syncUrl();
    window.UI.toast("Filters cleared", "The whole shelf is back.", "info");
  }

  function scrollToShop() {
    const shop = $("#shop");
    if (!shop) return;
    shop.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  /* ---------- FAQ ---------- */
  function bindFaq() {
    const items = $$(".faq__item");
    if (!items.length) return;
    const buttons = items.map((item) => $(".faq__q", item));
    const closeAll = () => {
      items.forEach((item) => {
        item.classList.remove("is-open");
        const button = $(".faq__q", item);
        if (button) button.setAttribute("aria-expanded", "false");
      });
    };
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const item = button.closest(".faq__item");
        const willOpen = !item.classList.contains("is-open");
        closeAll();
        if (willOpen) {
          item.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
        }
      });
    });
    if (items[0]) {
      items[0].classList.add("is-open");
      const first = $(".faq__q", items[0]);
      if (first) first.setAttribute("aria-expanded", "true");
    }
  }

  /* ---------- reveals + markers ---------- */
  let revealObserver = null;
  function observeReveals() {
    if (!("IntersectionObserver" in window) || reduced) {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
      $$(".marker").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
    }
    $$(".reveal").forEach((el) => {
      if (!el.classList.contains("is-visible")) revealObserver.observe(el);
    });
    const markers = $$(".marker");
    if (!markers.length) return;
    if (!window.__markerObserver) {
      window.__markerObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            window.__markerObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.8 }
      );
    }
    markers.forEach((marker) => {
      if (!marker.classList.contains("is-visible")) window.__markerObserver.observe(marker);
    });
  }

  /* ---------- init ---------- */
  function init() {
    renderHero();
    renderCategories();
    renderRails();
    renderPreorders();
    renderAuthors();
    renderBookOfMonth();
    populateSelects();
    readUrl();
    renderShop();
    bindShop();
    bindFaq();
    initShelfParallax();
    observeReveals();
    window.UI.icons();

    window.addEventListener("resize", () => {
      window.setTimeout(observeReveals, 120);
    }, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
