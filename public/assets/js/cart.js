/* ============================================================
   KAGOJ GHOR — SHARED SHELL
   Header, footer, bag drawer, search, WhatsApp bubble, toasts,
   wishlist, formatting helpers and 3D book markup.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- small helpers ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const esc = (value) =>
    String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const moneyFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  const money = (amount) => CONFIG.currency + moneyFormatter.format(Math.round(Number(amount) || 0));

  const getBook = (id) => BOOKS.find((book) => book.id === id);
  const getAuthor = (id) => AUTHORS.find((author) => author.id === id);
  const authorOf = (book) => getAuthor(book.authorId) || { name: "Kagoj Ghor", id: "", photo: "" };
  const discountOf = (book) =>
    book.oldPrice && book.oldPrice > book.price
      ? Math.round(((book.oldPrice - book.price) / book.oldPrice) * 100)
      : 0;

  const shortDate = (iso) => {
    if (!iso) return "";
    const date = new Date(iso + "T00:00:00");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };
  const longDate = (iso) => {
    if (!iso) return "";
    const date = new Date(iso + "T00:00:00");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  const truncate = (text, length) => {
    const clean = String(text || "").trim();
    return clean.length > length ? clean.slice(0, length).replace(/\s+\S*$/, "") + "…" : clean;
  };

  const coverInk = (hex) => {
    const clean = String(hex || "#E8553D").replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const channels = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
    const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    return luminance > 0.2 ? "#151515" : "#FBF7EE";
  };

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed == null ? fallback : parsed;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        /* private mode / file restrictions */
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        /* ignore */
      }
    }
  };

  /* ---------- SVG / cover helpers ---------- */
  const icon = (name, cls = "") => `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ""} aria-hidden="true"></i>`;

  function coverMarkup(book, options = {}) {
    const mini = Boolean(options.mini);
    const ink = coverInk(book.cover && book.cover.color);
    const color = (book.cover && book.cover.color) || "#E8553D";
    const pattern = (book.cover && book.cover.pattern) || "sun";
    const attrs = `style="--cover:${esc(color)};--cover-ink:${esc(ink)}"`;

    if (book.cover && book.cover.image) {
      return `<div class="cover-design cover-design--photo" ${attrs}>
        <img class="cover-design__img" src="${esc(book.cover.image)}" alt="Cover of ${esc(book.title)}" loading="lazy" width="400" height="600" onerror="this.onerror=null;this.src='/assets/img/fallback-cover.svg'">
      </div>`;
    }

    const initials = CONFIG.brandName
      .split(/\s+/)
      .map((word) => word.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return `<div class="cover-design${mini ? " cover-design--mini" : ""}" data-pattern="${esc(pattern)}" ${attrs}>
      <div class="cover-design__inner">
        <div class="cd-top"><span>${esc(book.category)}</span><span>${esc(book.language)}</span></div>
        <div>
          <div class="cd-rule"></div>
          <div class="cd-title">${esc(book.title)}</div>
          <div class="cd-author">${esc(authorOf(book).name)}</div>
        </div>
        <div class="cd-bottom">
          <span class="cd-publisher">${esc(book.publisher)}</span>
          <span class="cd-mark">${esc(initials)}</span>
        </div>
      </div>
    </div>`;
  }

  function cardBookMarkup(book) {
    return `<div class="book3d">
      <div class="book3d__body">
        <div class="book3d__page">
          <span class="page-kicker">First page</span>
          <p class="page-text">${esc(truncate(book.firstPageExcerpt, 118))}</p>
          <span class="page-more">Read a little →</span>
        </div>
        <div class="book3d__cover">${coverMarkup(book)}</div>
        <div class="book3d__spine"></div>
        <div class="book3d__edges"></div>
      </div>
    </div>`;
  }

  function bookBoxMarkup(book) {
    const ink = coverInk(book.cover && book.cover.color);
    return `<div class="book-box" style="--cover:${esc(book.cover.color)};--cover-ink:${esc(ink)}">
      <div class="book-box__body">
        <div class="book-box__face bb-back">
          <span class="bb-back__kicker">${esc(book.publisher)} · ${esc(book.category)}</span>
          <p class="bb-back__title">${esc(book.title)}</p>
          <p class="bb-back__text">${esc(book.summary)}</p>
          <div class="bb-back__foot">
            <span>${esc(book.language)} · ${esc(book.binding)}</span>
            <span class="bb-back__barcode" aria-hidden="true"></span>
            <span class="bb-back__price">${money(book.price)}</span>
          </div>
        </div>
        <div class="book-box__face bb-spine"><span>${esc(book.title)} · ${esc(authorOf(book).name)}</span></div>
        <div class="book-box__face bb-pages"></div>
        <div class="book-box__face bb-top"></div>
        <div class="book-box__face bb-bottom"></div>
        <div class="book-box__face bb-front">${coverMarkup(book)}</div>
      </div>
    </div>`;
  }

  function shelfBookMarkup(book) {
    const ink = coverInk(book.cover && book.cover.color);
    const badge = book.preorder ? `<span class="shelf-book__badge">Pre-order</span>` : "";
    return `<button class="shelf-book" type="button" data-shelf-book="${esc(book.id)}" style="--spine:${esc(book.cover.color)};--spine-ink:${esc(ink)}" aria-label="View ${esc(book.title)}">
      ${badge}
      <span class="shelf-book__body">
        <span class="shelf-book__face shelf-book__front">${coverMarkup(book, { mini: true })}</span>
        <span class="shelf-book__face shelf-book__spine"><span>${esc(book.title)}</span></span>
        <span class="shelf-book__face shelf-book__pages"></span>
        <span class="shelf-book__face shelf-book__top"></span>
      </span>
    </button>`;
  }

  function stickersMarkup(book) {
    const items = [];
    if (book.preorder) items.push(`<span class="sticker sticker--cobalt">Pre-order</span>`);
    else if (book.bestseller) items.push(`<span class="sticker">Bestseller</span>`);
    const discount = discountOf(book);
    if (discount >= 20) items.push(`<span class="sticker sticker--paper">${discount}% off</span>`);
    return items.slice(0, 2).join("");
  }

  function starsMarkup(rating) {
    return `<span class="stars" style="--rating:${Number(rating) || 5}" role="img" aria-label="${Number(rating) || 5} out of 5 stars"></span>`;
  }

  function bookCardMarkup(book, options = {}) {
    const author = authorOf(book);
    const discount = discountOf(book);
    const saved = Wishlist.has(book.id);
    const addLabel = book.preorder ? "Pre-order" : "Add";
    return `<article class="book-card${options.reveal ? " reveal" : ""}" data-book-card="${esc(book.id)}">
      <div class="book-card__stage">
        <div class="book-card__stickers">${stickersMarkup(book)}</div>
        <button class="book-card__wish" type="button" data-wish="${esc(book.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove" : "Save"} ${esc(book.title)} ${saved ? "from" : "to"} wishlist">${icon("heart")}</button>
        <a class="book-card__link" href="/book?id=${encodeURIComponent(book.id)}" aria-label="View ${esc(book.title)} by ${esc(author.name)}">
          ${cardBookMarkup(book)}
        </a>
        <button class="book-card__quick" type="button" data-add="${esc(book.id)}" aria-label="Add ${esc(book.title)} to bag">${icon("plus")}</button>
      </div>
      <div class="book-card__info">
        <p class="book-card__meta">${esc(book.category)}<span class="dot"></span>${esc(book.language)}</p>
        <h3 class="book-card__title"><a href="/book?id=${encodeURIComponent(book.id)}">${esc(book.title)}</a></h3>
        <p class="book-card__author">by <a href="/?author=${encodeURIComponent(book.authorId)}#shop">${esc(author.name)}</a></p>
        <div class="book-card__rating">${starsMarkup(book.rating)}<span class="text-muted" style="font-size:.66rem">${Number(book.rating).toFixed(1)} · ${book.reviews}</span></div>
        <div class="book-card__foot">
          <div class="book-card__price">
            <strong>${money(book.price)}</strong>
            ${discount ? `<s class="price--old">${money(book.oldPrice)}</s>` : ""}
          </div>
          <button class="btn btn--ink book-card__add" type="button" data-add="${esc(book.id)}">
            ${icon(book.preorder ? "calendar-clock" : "shopping-bag")}<span>${addLabel}</span>
          </button>
        </div>
      </div>
    </article>`;
  }

  function preorderCardMarkup(book) {
    const author = authorOf(book);
    return `<article class="preorder-card">
      <div class="preorder-card__stage">
        <div class="preorder-card__book">${cardBookMarkup(book)}</div>
      </div>
      <p class="preorder-card__date">${shortDate(book.releaseDate)}</p>
      <h3 class="preorder-card__title"><a href="/book?id=${encodeURIComponent(book.id)}">${esc(book.title)}</a></h3>
      <p class="preorder-card__author">${esc(author.name)}</p>
      <div class="preorder-card__foot">
        <span class="preorder-card__price">${money(book.price)}</span>
        <button class="preorder-card__add" type="button" data-add="${esc(book.id)}" aria-label="Pre-order ${esc(book.title)}">${icon("plus")}</button>
      </div>
    </article>`;
  }

  /* ---------- wishlist + cart ---------- */
  const Wishlist = {
    list() {
      const value = store.get(CONFIG.storageKeys.wishlist, []);
      return Array.isArray(value) ? value.filter((id) => getBook(id)) : [];
    },
    has(id) {
      return this.list().includes(id);
    },
    toggle(id) {
      const list = this.list();
      const next = list.includes(id) ? list.filter((item) => item !== id) : list.concat(id);
      store.set(CONFIG.storageKeys.wishlist, next);
      document.dispatchEvent(new CustomEvent("wishlist:change", { detail: { id } }));
      return next.includes(id);
    }
  };

  const Cart = {
    items() {
      const value = store.get(CONFIG.storageKeys.cart, []);
      if (!Array.isArray(value)) return [];
      return value
        .filter((line) => line && getBook(line.id))
        .map((line) => ({ id: line.id, qty: Math.max(1, Math.min(20, parseInt(line.qty, 10) || 1)) }));
    },
    save(lines, reason = "update") {
      store.set(CONFIG.storageKeys.cart, lines);
      document.dispatchEvent(new CustomEvent("cart:change", { detail: { reason, count: this.count() } }));
    },
    count() {
      return this.items().reduce((total, line) => total + line.qty, 0);
    },
    add(id, qty = 1) {
      if (!getBook(id)) return;
      const lines = this.items();
      const existing = lines.find((line) => line.id === id);
      if (existing) existing.qty = Math.min(20, existing.qty + qty);
      else lines.push({ id, qty: Math.max(1, Math.min(20, qty)) });
      this.save(lines, "add");
    },
    setQty(id, qty) {
      const lines = this.items();
      const line = lines.find((item) => item.id === id);
      if (!line) return;
      if (qty <= 0) {
        this.save(lines.filter((item) => item.id !== id), "remove");
        return;
      }
      line.qty = Math.min(20, qty);
      this.save(lines, "update");
    },
    remove(id) {
      this.save(this.items().filter((line) => line.id !== id), "remove");
    },
    clear() {
      this.save([], "clear");
    },
    detailed() {
      return this.items().map((line) => {
        const book = getBook(line.id);
        return {
          book,
          qty: line.qty,
          total: book.price * line.qty,
          saved: discountOf(book) ? (book.oldPrice - book.price) * line.qty : 0
        };
      });
    },
    subtotal() {
      return this.detailed().reduce((total, line) => total + line.total, 0);
    },
    savings() {
      return this.detailed().reduce((total, line) => total + line.saved, 0);
    },
    hasPreorder() {
      return this.detailed().some((line) => line.book.preorder);
    }
  };

  /* ---------- focus + scroll locking ---------- */
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function trapFocus(container) {
    const previous = document.activeElement;
    const onKey = (event) => {
      if (event.key !== "Tab") return;
      const items = $$(FOCUSABLE, container).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    container.addEventListener("keydown", onKey);
    return () => {
      container.removeEventListener("keydown", onKey);
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }

  /* ---------- WhatsApp ---------- */
  function whatsappUrl(message) {
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function buildOrderMessage(order) {
    const lines = [];
    lines.push("📚 NEW BOOK ORDER");
    lines.push("");
    lines.push(`👤 Name: ${order.name}`);
    lines.push(`📞 Phone: ${order.phone}`);
    lines.push(`📍 Address: ${order.address}${order.area ? ", " + order.area : ""}, ${order.district}`);
    lines.push(`🚚 Delivery: ${order.zoneLabel} (${money(order.delivery)})`);
    if (order.note) lines.push(`📝 Note: ${order.note}`);
    lines.push("");
    lines.push("📖 Books:");
    order.lines.forEach((line, index) => {
      const preorder = line.book.preorder
        ? ` (PRE-ORDER, releases ${shortDate(line.book.releaseDate)})`
        : "";
      lines.push(
        `${index + 1}. ${line.book.title} — ${authorOf(line.book).name} [ID: ${line.book.id}]${preorder} × ${line.qty} = ${money(line.total)}`
      );
    });
    lines.push("");
    lines.push(`Subtotal: ${money(order.subtotal)}`);
    lines.push(`Delivery: ${money(order.delivery)}`);
    lines.push(`Total: ${money(order.total)}`);
    lines.push("Payment: Cash on Delivery");
    lines.push(`Order time: ${order.time}`);
    return lines.join("\n");
  }

  /* ---------- toasts ---------- */
  function toast(title, message = "", type = "success") {
    const stack = $("#toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    el.setAttribute("role", "status");
    const iconName = type === "error" ? "alert-circle" : type === "info" ? "info" : "check-circle-2";
    el.innerHTML = `<span class="toast__icon">${icon(iconName)}</span>
      <span class="toast__body"><strong>${esc(title)}</strong>${message ? `<span>${esc(message)}</span>` : ""}</span>
      <button class="toast__close" type="button" aria-label="Dismiss notification">${icon("x")}</button>`;
    stack.appendChild(el);
    UI.icons();
    window.requestAnimationFrame(() => el.classList.add("is-in"));
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      el.classList.remove("is-in");
      el.classList.add("is-out");
      window.setTimeout(() => el.remove(), 320);
    };
    el.querySelector(".toast__close").addEventListener("click", remove);
    window.setTimeout(remove, 3600);
  }

  /* ---------- fly to bag ---------- */
  function flyToBag(source, book) {
    if (prefersReducedMotion() || !source) return;
    const target = $(".js-bag-open");
    if (!target) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const node = document.createElement("div");
    node.className = "flying-book";
    node.style.left = `${from.left + from.width / 2 - 23}px`;
    node.style.top = `${from.top + from.height / 2 - 34}px`;
    node.style.background = book.cover.color;
    document.body.appendChild(node);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const animation = node.animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.45 - 40}px) scale(0.72) rotate(-8deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(14deg)`, opacity: 0.15 }
      ],
      { duration: 680, easing: "cubic-bezier(.22,1,.36,1)" }
    );
    animation.onfinish = () => node.remove();
  }

  /* ---------- markup: header / footer / overlays ---------- */
  function headerMarkup(activePage) {
    const navItems = [
      { key: "books", label: "Books", href: "/#shop" },
      { key: "bangla", label: "Bangla", href: "/?language=Bangla#shop" },
      { key: "english", label: "English", href: "/?language=English#shop" },
      { key: "preorder", label: "Pre-orders", href: "/#preorder" },
      { key: "authors", label: "Authors", href: "/#authors" },
      { key: "publishers", label: "Publishers", href: "/#shop", focus: "publisher" }
    ];
    return `<header class="site-header" data-header>
      <div class="container nav">
        <a class="brand" href="/" aria-label="${esc(CONFIG.brandName)} — home">
          <span class="brand__mark"><img src="/assets/img/logo.svg" alt="" width="42" height="42"></span>
          <span class="brand__text">
            <span class="brand__name">${esc(CONFIG.brandName)}</span>
            <span class="brand__sub">${esc(CONFIG.brandNameBn)} · Books, Dhaka</span>
          </span>
        </a>
        <nav class="nav__links" aria-label="Main navigation">
          ${navItems
            .map(
              (item) =>
                `<a class="nav__link${activePage === item.key ? " is-active" : ""}" href="${item.href}"${item.focus ? ` data-focus-filter="${item.focus}"` : ""}>${item.label}</a>`
            )
            .join("")}
        </nav>
        <div class="nav__actions">
          <button class="icon-btn icon-btn--ghost js-search-open" type="button" aria-label="Search books">${icon("search")}</button>
          <span class="nav__sep" aria-hidden="true"></span>
          <button class="icon-btn bag-btn js-bag-open" type="button" aria-label="Open bag, 0 items" aria-haspopup="dialog">
            ${icon("shopping-bag")}
            <span class="bag-count js-bag-count" data-count="0" aria-live="polite">0</span>
          </button>
          <button class="icon-btn menu-toggle js-menu-open" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu">${icon("menu")}</button>
        </div>
      </div>
    </header>`;
  }

  function mobileMenuMarkup() {
    const links = [
      ["Books", "/#shop"],
      ["Bangla", "/?language=Bangla#shop"],
      ["English", "/?language=English#shop"],
      ["Pre-orders", "/#preorder"],
      ["Authors", "/#authors"],
      ["Publishers", "/#shop"]
    ];
    const cats = ["Fiction", "Non-fiction", "Islamic", "Academic", "Children", "Self-help"];
    return `<div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden="true">
      <div class="mobile-menu__top">
        <a class="brand" href="/" aria-label="${esc(CONFIG.brandName)} — home">
          <span class="brand__mark"><img src="/assets/img/logo.svg" alt="" width="42" height="42"></span>
          <span class="brand__text"><span class="brand__name">${esc(CONFIG.brandName)}</span></span>
        </a>
        <button class="icon-btn js-menu-close" type="button" aria-label="Close menu">${icon("x")}</button>
      </div>
      <nav class="mobile-menu__links" aria-label="Mobile navigation">
        ${links
          .map(
            (link, index) =>
              `<a class="mobile-menu__link" href="${link[1]}" style="--i:${index}">${link[0]}<span>0${index + 1}</span></a>`
          )
          .join("")}
      </nav>
      <div class="mobile-menu__cats" aria-label="Browse categories">
        ${cats.map((cat) => `<a class="pill" href="/?category=${encodeURIComponent(cat)}#shop">${cat}</a>`).join("")}
      </div>
      <div class="mobile-menu__foot">
        <a class="btn btn--wa btn--block" href="${whatsappUrl("Hi, I am looking for a book")}" target="_blank" rel="noopener">${icon("message-circle")} Ask us on WhatsApp</a>
        <p class="mobile-menu__note">${esc(CONFIG.message.serviceNote)}</p>
      </div>
    </div>`;
  }

  function searchMarkup() {
    const suggestions = ["Fiction", "Islamic", "Children", "Academic", "Self-help"];
    return `<div class="search-overlay" id="search-overlay" role="dialog" aria-modal="true" aria-label="Search the bookshop" aria-hidden="true">
      <div class="search-panel">
        <div class="search-top">
          <span class="search-label">Search ${esc(CONFIG.brandName)}</span>
          <button class="icon-btn js-search-close" type="button" aria-label="Close search">${icon("x")}</button>
        </div>
        <form class="search-form" role="search" id="search-form">
          <label class="search-label" for="global-search" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search by title, author or ISBN</label>
          <input class="search-input" id="global-search" type="search" name="q" placeholder="Title, author or ISBN…" autocomplete="off" spellcheck="false">
          <button class="search-submit" type="submit" aria-label="Submit search">${icon("arrow-right")}</button>
        </form>
        <p class="search-hint">Try a book title, an author, a publisher or an ISBN. <kbd>Esc</kbd> to close.</p>
        <div class="search-results" id="search-results" aria-live="polite"></div>
        <div class="search-suggest">
          ${suggestions.map((item) => `<button class="pill" type="button" data-search-suggest="${item}">${item}</button>`).join("")}
        </div>
      </div>
    </div>`;
  }

  function drawerMarkup() {
    return `<div class="overlay js-drawer-overlay" aria-hidden="true"></div>
      <div class="drawer" id="bag-drawer" role="dialog" aria-modal="true" aria-label="Your bag" aria-hidden="true">
        <div class="drawer__head">
          <h2 class="drawer__title">Your bag <span class="drawer__count js-drawer-count">0 items</span></h2>
          <button class="icon-btn js-drawer-close" type="button" aria-label="Close bag">${icon("x")}</button>
        </div>
        <div class="drawer__body">
          <div class="drawer__items js-drawer-items"></div>
        </div>
        <div class="drawer__foot js-drawer-foot">
          <div class="drawer__row"><span>Subtotal</span><strong class="js-drawer-subtotal">${money(0)}</strong></div>
          <div class="drawer__row drawer__row--save js-drawer-save-row" hidden><span>You save</span><span class="js-drawer-save">${money(0)}</span></div>
          <div class="drawer__row drawer__row--total"><span>Total</span><span class="js-drawer-total">${money(0)}</span></div>
          <p class="drawer__note">${icon("message-circle")} Delivery is calculated at checkout · Cash on delivery</p>
          <a class="btn btn--ink btn--block js-drawer-checkout" href="/checkout">Checkout ${icon("arrow-right")}</a>
        </div>
      </div>`;
  }

  function footerMarkup() {
    const categories = ["Fiction", "Non-fiction", "Islamic", "Academic", "Children", "Self-help"];
    const featuredAuthors = AUTHORS.slice(0, 3);
    const publisherLinks = ["Nilkantha Press", "Shomoy Prokash", "Bakul Books"];
    return `<footer class="site-footer">
      <div class="footer-strip">
        <div class="container footer-strip__inner">
          <div class="footer-step"><span class="footer-step__num">1</span><div><strong>Pick your books</strong><span>Browse Bangla and English shelves.</span></div></div>
          <div class="footer-step"><span class="footer-step__num">2</span><div><strong>Order on WhatsApp</strong><span>Send your address — we confirm manually.</span></div></div>
          <div class="footer-step"><span class="footer-step__num">3</span><div><strong>Pay on delivery</strong><span>Books arrive wrapped and protected.</span></div></div>
        </div>
      </div>
      <div class="container">
        <div class="footer-main">
          <div class="footer-brand">
            <a class="footer-brand__logo" href="/" aria-label="${esc(CONFIG.brandName)} — home">
              <span class="brand__mark"><img src="/assets/img/logo.svg" alt="" width="42" height="42"></span>
              <span class="footer-brand__name">${esc(CONFIG.brandName)}<span>${esc(CONFIG.brandNameBn)} · Est. 2016</span></span>
            </a>
            <p class="footer-about">An independent bookshop for Bangla and English readers. We hand-pick every title, wrap every parcel, and answer every message ourselves.</p>
            <div class="footer-social">
              <a href="${esc(CONFIG.social.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon("facebook")}</a>
              <a href="${esc(CONFIG.social.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon("instagram")}</a>
              <a href="${esc(CONFIG.social.youtube)}" target="_blank" rel="noopener" aria-label="YouTube">${icon("youtube")}</a>
              <a href="${esc(CONFIG.social.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${icon("music-2")}</a>
              <a href="${whatsappUrl("Hi, I am looking for a book")}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("message-circle")}</a>
            </div>
          </div>
          <div class="footer-col">
            <h3 class="footer-col__title">Shop</h3>
            <div class="footer-links">
              ${categories.map((cat) => `<a href="/?category=${encodeURIComponent(cat)}#shop">${cat}</a>`).join("")}
              <a href="/?language=Bangla#shop">Bangla books</a>
              <a href="/?language=English#shop">English books</a>
              <a href="/#preorder">Pre-orders</a>
            </div>
          </div>
          <div class="footer-col">
            <h3 class="footer-col__title">Authors & publishers</h3>
            <div class="footer-links">
              <a href="/#authors">Meet the authors</a>
              ${featuredAuthors.map((author) => `<a href="/?author=${encodeURIComponent(author.id)}#shop">${esc(author.name)}</a>`).join("")}
              ${publisherLinks.map((publisher) => `<a href="/?publisher=${encodeURIComponent(publisher)}#shop">${esc(publisher)}</a>`).join("")}
            </div>
          </div>
          <div class="footer-col footer-col--help">
            <h3 class="footer-col__title">Help</h3>
            <div class="footer-links">
              <a href="/policy#delivery">How to order</a>
              <a href="/policy#delivery">Delivery: inside Dhaka ${money(CONFIG.delivery.insideDhaka)}</a>
              <a href="/policy#delivery">Delivery: outside Dhaka ${money(CONFIG.delivery.outsideDhaka)}</a>
              <a href="/policy#refund">Damaged book replacement</a>
              <a href="/#faq">FAQ</a>
              <a href="/policy#privacy">Privacy</a>
            </div>
          </div>
          <div class="footer-col">
            <h3 class="footer-col__title">Talk to a human</h3>
            <div class="footer-contact">
              <p class="footer-contact__item">${icon("message-circle")}<a href="${whatsappUrl("Hi, I am looking for a book")}" target="_blank" rel="noopener">WhatsApp ${esc(CONFIG.contact.phoneDisplay)}</a></p>
              <p class="footer-contact__item">${icon("phone")}<a href="tel:${esc(CONFIG.contact.phoneDisplay.replace(/\s/g, ""))}">${esc(CONFIG.contact.phoneDisplay)}</a></p>
              <p class="footer-contact__item">${icon("mail")}<a href="mailto:${esc(CONFIG.contact.email)}">${esc(CONFIG.contact.email)}</a></p>
              <p class="footer-contact__item">${icon("map-pin")}<span>${esc(CONFIG.contact.address)}</span></p>
              <p class="footer-contact__item">${icon("clock")}<span>${esc(CONFIG.contact.hours)}<br><span class="footer-contact__hours">${esc(CONFIG.contact.hoursNote)}</span></span></p>
            </div>
            <div class="footer-cta" style="margin-top:1.1rem">
              <div class="footer-cta__copy"><strong>Get offers on WhatsApp</strong><span>New arrivals, pre-orders and shop news. No spam.</span></div>
              <a class="btn btn--wa btn--sm" href="${whatsappUrl("Hi, please add me to the Kagoj Ghor offers list")}" target="_blank" rel="noopener">${icon("message-circle")} Join</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <div class="footer-bottom__left">
            <span>© <span data-year>2026</span> ${esc(CONFIG.brandName)}. All rights reserved.</span>
            <div class="footer-bottom__links">
              <a href="/policy#privacy">Privacy</a>
              <a href="/policy#terms">Terms</a>
              <a href="/policy#refund">Refund & return</a>
              <a href="/policy#delivery">Delivery</a>
            </div>
          </div>
          <div class="footer-chips">
            <span class="footer-chip">Cash on delivery</span>
            <span class="footer-chip">Nationwide delivery</span>
            <span class="footer-chip">7-day replacement</span>
          </div>
          <button class="footer-top-btn js-footer-top" type="button">Back to top ${icon("arrow-up")}</button>
        </div>
      </div>
    </footer>`;
  }

  function floatingMarkup() {
    const whatsappGlyph = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19.11 17.2c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51-.17 0-.37-.01-.57-.01-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35z"/><path fill="currentColor" d="M16.02 3C8.83 3 3 8.82 3 16c0 2.29.6 4.53 1.75 6.5L3 29l6.67-1.75A13 13 0 0 0 16.02 29C23.2 29 29 23.18 29 16S23.2 3 16.02 3zm0 23.67c-2.06 0-4.08-.55-5.84-1.6l-.42-.25-3.96 1.04 1.06-3.86-.28-.44a11.6 11.6 0 0 1-1.78-6.18c0-6.42 5.22-11.64 11.64-11.64S28.08 9.58 28.08 16 22.44 26.67 16.02 26.67z"/></svg>`;
    return `<aside class="floating-ui" aria-label="Quick contact and navigation">
      <div class="toast-stack" id="toast-stack" aria-live="polite" aria-atomic="false"></div>
      <a class="wa-bubble" href="${whatsappUrl("Hi, I am looking for a book")}" target="_blank" rel="noopener" aria-label="Chat with ${esc(CONFIG.brandName)} on WhatsApp">
        ${whatsappGlyph}
        <span class="wa-tip" id="wa-tip" aria-hidden="true">Looking for a book? Ask us on WhatsApp.</span>
      </a>
      <button class="back-to-top js-back-to-top" type="button" aria-label="Back to top">${icon("arrow-up")}</button>
    </aside>`;
  }

  /* ---------- shell state ---------- */
  const Shell = {
    searchTrap: null,
    menuTrap: null,
    drawerTrap: null,
    lastFocus: null,

    icons() {
      if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
      }
    },

    fillConfig() {
      $$("[data-brand]").forEach((el) => (el.textContent = CONFIG.brandName));
      $$("[data-brand-bn]").forEach((el) => (el.textContent = CONFIG.brandNameBn));
      $$("[data-tagline]").forEach((el) => (el.textContent = CONFIG.tagline));
      $$("[data-phone]").forEach((el) => (el.textContent = CONFIG.contact.phoneDisplay));
      $$("[data-email]").forEach((el) => (el.textContent = CONFIG.contact.email));
      $$("[data-address]").forEach((el) => (el.textContent = CONFIG.contact.address));
      $$("[data-hours]").forEach((el) => (el.textContent = CONFIG.contact.hours));
      $$("[data-hours-note]").forEach((el) => (el.textContent = CONFIG.contact.hoursNote));
      $$("[data-delivery-inside]").forEach((el) => (el.textContent = money(CONFIG.delivery.insideDhaka)));
      $$("[data-delivery-outside]").forEach((el) => (el.textContent = money(CONFIG.delivery.outsideDhaka)));
      $$("[data-wa-number]").forEach((el) => (el.textContent = "+" + CONFIG.whatsappNumber));
      $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
      $$("[data-phone-link]").forEach((el) => (el.href = "tel:" + CONFIG.contact.phoneDisplay.replace(/\s/g, "")));
      $$("[data-email-link]").forEach((el) => (el.href = "mailto:" + CONFIG.contact.email));
      $$("[data-wa-link]").forEach((el) => (el.href = whatsappUrl(el.dataset.waMessage || "Hi, I am looking for a book")));
      $$("[data-wa-message]").forEach((el) => {
        if (el.tagName === "A") {
          el.href = whatsappUrl(el.dataset.waMessage);
          el.target = "_blank";
          el.rel = "noopener";
        } else {
          el.addEventListener("click", () => window.open(whatsappUrl(el.dataset.waMessage), "_blank", "noopener"));
        }
      });
    },

    render() {
      const active = document.body.dataset.page || "";
      const headerMount = $("#site-header");
      if (headerMount) headerMount.innerHTML = headerMarkup(active);
      const footerMount = $("#site-footer");
      if (footerMount) footerMount.innerHTML = footerMarkup();

      document.body.insertAdjacentHTML("beforeend", [mobileMenuMarkup(), searchMarkup(), drawerMarkup(), floatingMarkup()].join(""));

      this.fillConfig();
      this.icons();
      this.bindHeader();
      this.bindSearch();
      this.bindDrawer();
      this.bindMobileMenu();
      this.bindFloating();
      this.bindGlobal();
      this.renderBag();
      this.initPolicy();
      this.initImageFade();
      this.initWhatsAppTip();
    },

    bindHeader() {
      document.addEventListener("scroll", () => {
        const header = $("[data-header]");
        if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
      }, { passive: true });

      $$("[data-focus-filter]").forEach((link) => {
        link.addEventListener("click", () => {
          const select = $("select[data-filter='" + link.dataset.focusFilter + "']");
          window.setTimeout(() => {
            if (select && typeof select.focus === "function") select.focus({ preventScroll: true });
          }, 650);
        });
      });
    },

    bindGlobal() {
      document.addEventListener("click", (event) => {
        const shelfBook = event.target.closest("[data-shelf-book]");
        if (shelfBook) {
          window.location.href = `/book?id=${encodeURIComponent(shelfBook.dataset.shelfBook)}`;
          return;
        }

        const add = event.target.closest("[data-add]");
        if (add) {
          event.preventDefault();
          const id = add.dataset.add;
          const book = getBook(id);
          if (!book) return;
          const qty = Math.max(1, parseInt(add.dataset.qty, 10) || 1);
          Cart.add(id, qty);
          flyToBag(add.closest(".book-card__stage") || add.closest(".preorder-card") || add, book);
          const count = $(".js-bag-count");
          if (count) {
            count.classList.remove("is-bumped");
            void count.offsetWidth;
            count.classList.add("is-bumped");
          }
          toast(book.preorder ? "Added to bag as a pre-order" : "Added to your bag", book.title);
          const label = add.querySelector("span");
          if (label) {
            const original = label.textContent;
            label.textContent = "Added";
            window.setTimeout(() => {
              label.textContent = original;
            }, 1200);
          }
          return;
        }

        const wish = event.target.closest("[data-wish]");
        if (wish) {
          event.preventDefault();
          const id = wish.dataset.wish;
          const book = getBook(id);
          if (!book) return;
          const saved = Wishlist.toggle(id);
          toast(saved ? "Saved to your wishlist" : "Removed from wishlist", book.title, saved ? "success" : "info");
          this.syncWishlist();
        }
      });

      document.addEventListener("wishlist:change", () => this.syncWishlist());
      document.addEventListener("cart:change", () => this.renderBag());
    },

    syncWishlist() {
      $$("[data-wish]").forEach((button) => {
        const saved = Wishlist.has(button.dataset.wish);
        button.setAttribute("aria-pressed", String(saved));
        const book = getBook(button.dataset.wish);
        button.setAttribute(
          "aria-label",
          `${saved ? "Remove" : "Save"} ${book ? book.title : "book"} ${saved ? "from" : "to"} wishlist`
        );
      });
    },

    bindSearch() {
      const overlay = $("#search-overlay");
      const input = $("#global-search");
      const results = $("#search-results");
      if (!overlay || !input || !results) return;

      const open = () => {
        this.lastFocus = document.activeElement;
        overlay.classList.add("is-open");
        overlay.setAttribute("aria-hidden", "false");
        document.body.classList.add("no-scroll");
        this.searchTrap = trapFocus(overlay);
        window.setTimeout(() => input.focus(), 120);
        renderResults("");
      };
      const close = () => {
        overlay.classList.remove("is-open");
        overlay.setAttribute("aria-hidden", "true");
        document.body.classList.remove("no-scroll");
        if (this.searchTrap) {
          this.searchTrap();
          this.searchTrap = null;
        }
      };

      $$(".js-search-open").forEach((btn) => btn.addEventListener("click", open));
      $$(".js-search-close", overlay).forEach((btn) => btn.addEventListener("click", close));
      overlay.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && overlay.classList.contains("is-open")) close();
      });

      const renderResults = (query) => {
        const term = query.trim().toLowerCase();
        if (!term) {
          results.innerHTML = `<p class="search-label" style="margin-bottom:.55rem">Most loved right now</p>
            ${BOOKS.filter((book) => book.bestseller).slice(0, 5).map(resultMarkup).join("")}`;
          this.icons();
          return;
        }
        const matches = BOOKS.filter((book) => {
          const author = authorOf(book);
          return [book.title, book.titleBn, book.isbn, book.publisher, author.name, author.nameBn, book.category, book.language]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(term));
        }).slice(0, 8);
        if (!matches.length) {
          results.innerHTML = `<div class="search-empty">
            <div class="search-empty__icon">${icon("search-x")}</div>
            <h3 class="display-sm">No shelf match for “${esc(query.trim())}”</h3>
            <p>Try a shorter title, an author surname, or one of these shelves.</p>
            <div class="search-suggest">
              ${["Fiction", "Islamic", "Children", "Academic"].map((cat) => `<button class="pill" type="button" data-search-suggest="${cat}">${cat}</button>`).join("")}
              <a class="pill" href="${whatsappUrl("Hi, can you look for this book for me: " + query.trim())}" target="_blank" rel="noopener">Ask on WhatsApp</a>
            </div>
          </div>`;
        } else {
          results.innerHTML = `<p class="search-label" style="margin-bottom:.55rem">${matches.length} result${matches.length === 1 ? "" : "s"} for “${esc(query.trim())}”</p>
            ${matches.map(resultMarkup).join("")}
            <a class="link-arrow" style="margin-top:1rem" href="/?q=${encodeURIComponent(query.trim())}#shop">See all results in the shop ${icon("arrow-right")}</a>`;
        }
        this.icons();
      };

      const resultMarkup = (book) => `<a class="search-result" href="/book?id=${encodeURIComponent(book.id)}">
        <span class="search-result__cover">${coverMarkup(book, { mini: true })}</span>
        <span>
          <span class="search-result__title">${esc(book.title)}</span>
          <span class="search-result__meta">${esc(authorOf(book).name)} · ${esc(book.category)} · ${esc(book.language)}</span>
        </span>
        <span class="search-result__price">${money(book.price)}</span>
      </a>`;

      input.addEventListener("input", () => renderResults(input.value));
      $("#search-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const query = input.value.trim();
        if (!query) return;
        window.location.href = `/?q=${encodeURIComponent(query)}#shop`;
      });

      overlay.addEventListener("click", (event) => {
        const suggest = event.target.closest("[data-search-suggest]");
        if (suggest) {
          input.value = suggest.dataset.searchSuggest;
          input.focus();
          renderResults(input.value);
        }
      });

      window.addEventListener("hashchange", () => {
        if (window.location.hash === "#search") open();
      });
      if (window.location.hash === "#search") open();
    },

    bindDrawer() {
      const drawer = $("#bag-drawer");
      const overlay = $(".js-drawer-overlay");
      if (!drawer || !overlay) return;

      const open = () => {
        this.lastFocus = document.activeElement;
        drawer.classList.add("is-open");
        overlay.classList.add("is-open");
        drawer.setAttribute("aria-hidden", "false");
        document.body.classList.add("no-scroll");
        this.drawerTrap = trapFocus(drawer);
        const closeBtn = $(".js-drawer-close", drawer);
        window.setTimeout(() => {
          if (closeBtn && drawer.classList.contains("is-open")) closeBtn.focus();
        }, 140);
      };
      const close = () => {
        drawer.classList.remove("is-open");
        overlay.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        document.body.classList.remove("no-scroll");
        if (this.drawerTrap) {
          this.drawerTrap();
          this.drawerTrap = null;
        }
      };
      this.openDrawer = open;
      this.closeDrawer = close;

      $$(".js-bag-open").forEach((btn) => btn.addEventListener("click", open));
      $$(".js-drawer-close").forEach((btn) => btn.addEventListener("click", close));
      overlay.addEventListener("click", close);
      drawer.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && drawer.classList.contains("is-open")) close();
      });

      drawer.addEventListener("click", (event) => {
        const remove = event.target.closest("[data-cart-remove]");
        if (remove) {
          Cart.remove(remove.dataset.cartRemove);
          return;
        }
        const step = event.target.closest("[data-cart-step]");
        if (step) {
          const id = step.dataset.cartStep;
          const direction = parseInt(step.dataset.step, 10);
          const line = Cart.items().find((item) => item.id === id);
          if (!line) return;
          Cart.setQty(id, line.qty + direction);
        }
      });

      drawer.addEventListener("click", (event) => {
        if (event.target.closest(".js-drawer-empty-shop")) close();
      });
    },

    renderBag() {
      const count = Cart.count();
      $$(".js-bag-count").forEach((el) => {
        el.textContent = String(count);
        el.dataset.count = String(count);
      });
      $$(".js-bag-open").forEach((el) => el.setAttribute("aria-label", `Open bag, ${count} item${count === 1 ? "" : "s"}`));
      const drawer = $("#bag-drawer");
      if (!drawer) return;
      const items = Cart.detailed();
      const container = $(".js-drawer-items", drawer);
      const foot = $(".js-drawer-foot", drawer);
      const countEl = $(".js-drawer-count", drawer);
      if (countEl) countEl.textContent = `${count} item${count === 1 ? "" : "s"}`;

      if (!items.length) {
        container.innerHTML = `<div class="drawer__empty">
          <span class="drawer__empty-icon">${icon("book-open")}</span>
          <h3>Your bag is empty</h3>
          <p>Good books are waiting. Start with a bestseller or a pre-order.</p>
          <a class="btn btn--ink js-drawer-empty-shop" href="/#shop">Browse the shelves ${icon("arrow-right")}</a>
        </div>`;
        if (foot) foot.hidden = true;
      } else {
        container.innerHTML = items
          .map(
            (line) => `<div class="drawer-line">
              <a class="drawer-line__cover" href="/book?id=${encodeURIComponent(line.book.id)}" tabindex="-1" aria-hidden="true">${coverMarkup(line.book, { mini: true })}</a>
              <div>
                <h3 class="drawer-line__title"><a href="/book?id=${encodeURIComponent(line.book.id)}">${esc(line.book.title)}</a></h3>
                <p class="drawer-line__author">${esc(authorOf(line.book).name)}</p>
                <div class="drawer-line__meta">
                  ${line.book.preorder ? `<span class="pill pill--preorder">Pre-order · ${shortDate(line.book.releaseDate)}</span>` : `<span class="pill">${esc(line.book.binding)}</span>`}
                  <span class="drawer-line__price-inline">${money(line.book.price)} each</span>
                </div>
                <div class="drawer-line__stepper">
                  <div class="stepper">
                    <button type="button" data-cart-step="${esc(line.book.id)}" data-step="-1" aria-label="Decrease quantity of ${esc(line.book.title)}">${icon("minus")}</button>
                    <output aria-label="Quantity">${line.qty}</output>
                    <button type="button" data-cart-step="${esc(line.book.id)}" data-step="1" aria-label="Increase quantity of ${esc(line.book.title)}">${icon("plus")}</button>
                  </div>
                </div>
              </div>
              <div class="drawer-line__price">
                <strong>${money(line.total)}</strong>
                <button class="drawer-line__remove" type="button" data-cart-remove="${esc(line.book.id)}" aria-label="Remove ${esc(line.book.title)} from bag">Remove</button>
              </div>
            </div>`
          )
          .join("");
        if (foot) foot.hidden = false;
      }

      const subtotal = Cart.subtotal();
      const savings = Cart.savings();
      $$(".js-drawer-subtotal").forEach((el) => (el.textContent = money(subtotal)));
      $$(".js-drawer-total").forEach((el) => (el.textContent = money(subtotal)));
      $$(".js-drawer-save").forEach((el) => (el.textContent = money(savings)));
      const saveRow = $(".js-drawer-save-row", drawer);
      if (saveRow) saveRow.hidden = savings <= 0;
      const checkout = $(".js-drawer-checkout", drawer);
      if (checkout) checkout.setAttribute("aria-disabled", items.length ? "false" : "true");
      this.icons();
    },

    bindMobileMenu() {
      const menu = $("#mobile-menu");
      if (!menu) return;
      const openBtn = $(".js-menu-open");
      const closeBtn = $(".js-menu-close", menu);
      const open = () => {
        this.lastFocus = document.activeElement;
        menu.classList.add("is-open");
        menu.setAttribute("aria-hidden", "false");
        document.body.classList.add("no-scroll");
        if (openBtn) openBtn.setAttribute("aria-expanded", "true");
        this.menuTrap = trapFocus(menu);
        window.setTimeout(() => closeBtn && closeBtn.focus(), 100);
      };
      const close = () => {
        menu.classList.remove("is-open");
        menu.setAttribute("aria-hidden", "true");
        document.body.classList.remove("no-scroll");
        if (openBtn) openBtn.setAttribute("aria-expanded", "false");
        if (this.menuTrap) {
          this.menuTrap();
          this.menuTrap = null;
        }
      };
      if (openBtn) openBtn.addEventListener("click", open);
      if (closeBtn) closeBtn.addEventListener("click", close);
      menu.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menu.classList.contains("is-open")) close();
      });
      $$(".mobile-menu__link, .mobile-menu__cats a, .mobile-menu__foot a", menu).forEach((link) =>
        link.addEventListener("click", close)
      );
    },

    bindFloating() {
      const top = $(".js-back-to-top");
      if (top) {
        const update = () => {
          top.classList.toggle("is-visible", window.scrollY > 520);
        };
        window.addEventListener("scroll", update, { passive: true });
        update();
        top.addEventListener("click", () => {
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
        });
      }
      $$(".js-footer-top").forEach((btn) =>
        btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" }))
      );
    },

    initWhatsAppTip() {
      const tip = $("#wa-tip");
      if (!tip) return;
      const key = CONFIG.storageKeys.whatsappTip;
      if (!store.get(key, false)) {
        window.setTimeout(() => {
          tip.classList.add("is-visible");
          window.setTimeout(() => tip.classList.remove("is-visible"), 5200);
          store.set(key, true);
        }, 4000);
      }
      const bubble = tip.closest(".wa-bubble");
      if (bubble) {
        bubble.addEventListener("mouseenter", () => tip.classList.add("is-visible"));
        bubble.addEventListener("mouseleave", () => tip.classList.remove("is-visible"));
        bubble.addEventListener("focus", () => tip.classList.add("is-visible"));
        bubble.addEventListener("blur", () => tip.classList.remove("is-visible"));
      }
    },

    initImageFade() {
      $$("img.imgfade").forEach((img) => {
        if (img.complete && img.naturalWidth > 0) img.classList.add("is-loaded");
        else {
          img.addEventListener("load", () => img.classList.add("is-loaded"), { once: true });
          img.addEventListener("error", () => img.classList.add("is-loaded"), { once: true });
        }
      });
    },

    initPolicy() {
      const nav = $(".policy-nav");
      if (!nav) return;
      const tabs = $$(".policy-tab", nav);
      const panels = $$(".policy-panel");
      if (!tabs.length || !panels.length) return;

      const activate = (id, options = {}) => {
        const exists = panels.some((panel) => panel.id === id);
        const target = exists ? id : panels[0].id;
        tabs.forEach((tab) => {
          const active = tab.getAttribute("href") === "#" + target;
          tab.classList.toggle("is-active", active);
          if (active) tab.setAttribute("aria-current", "true");
          else tab.removeAttribute("aria-current");
        });
        panels.forEach((panel) => {
          const active = panel.id === target;
          panel.classList.toggle("is-active", active);
          panel.hidden = !active;
        });
        const activeTab = tabs.find((tab) => tab.getAttribute("href") === "#" + target);
        if (activeTab && nav.scrollWidth > nav.clientWidth + 4) {
          const left = activeTab.offsetLeft - nav.clientWidth / 2 + activeTab.offsetWidth / 2;
          nav.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
        if (options.scroll) {
          const heading = panels.find((panel) => panel.id === target);
          const y = heading.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 76) - 24;
          window.scrollTo({ top: Math.max(0, y), behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener("click", (event) => {
          event.preventDefault();
          const id = tab.getAttribute("href").slice(1);
          try {
            history.replaceState(null, "", "#" + id);
          } catch (error) {
            /* hash-only changes still work through the active panel */
          }
          activate(id, { scroll: true });
          tab.focus();
        });
        tab.addEventListener("keydown", (event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          const direction = event.key === "ArrowDown" ? 1 : -1;
          const next = tabs[(index + direction + tabs.length) % tabs.length];
          next.focus();
          next.click();
        });
      });

      window.addEventListener("hashchange", () => activate(window.location.hash.slice(1) || panels[0].id, { scroll: false }));
      activate(window.location.hash.slice(1) || panels[0].id, { scroll: false });
    }
  };

  /* ---------- expose shared API ---------- */
  const UI = {
    $,
    $$,
    esc,
    money,
    getBook,
    getAuthor,
    authorOf,
    discountOf,
    shortDate,
    longDate,
    truncate,
    coverInk,
    coverMarkup,
    cardBookMarkup,
    bookBoxMarkup,
    shelfBookMarkup,
    bookCardMarkup,
    preorderCardMarkup,
    stickersMarkup,
    starsMarkup,
    icon,
    store,
    trapFocus,
    whatsappUrl,
    buildOrderMessage,
    toast,
    flyToBag,
    prefersReducedMotion,
    icons: () => Shell.icons(),
    syncWishlist: () => Shell.syncWishlist(),
    renderBag: () => Shell.renderBag(),
    openDrawer: () => Shell.openDrawer && Shell.openDrawer(),
    closeDrawer: () => Shell.closeDrawer && Shell.closeDrawer()
  };

  window.UI = UI;
  window.Cart = Cart;
  window.Wishlist = Wishlist;
  window.Shell = Shell;

  document.addEventListener("DOMContentLoaded", () => Shell.render());
})();
