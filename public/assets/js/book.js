/* ============================================================
   KAGOJ GHOR — BOOK DETAILS
   ?id=BG-101 · draggable 3D book, excerpt modal, wishlist and
   related shelves.
   ============================================================ */

(function () {
  "use strict";

  const { $, $$, money, esc, starsMarkup, bookCardMarkup, bookBoxMarkup, icon, longDate, truncate } = window.UI;

  let qty = 1;
  let book = null;
  let author = null;
  let excerptTrap = null;
  let excerptLastFocus = null;

  const ROTATE = { ry: -24, rx: 5 };

  function init() {
    const id = new URLSearchParams(window.location.search).get("id") || "";
    book = window.UI.getBook(id);
    if (!book) {
      showNotFound();
      return;
    }
    author = window.UI.authorOf(book);

    document.body.classList.add("has-sticky-bar");
    renderMeta();
    renderBreadcrumbs();
    renderBadges();
    renderBookDetails();
    renderBookBox();
    renderAuthor();
    renderRelated();
    bindQuantity();
    bindActions();
    bindRotation();
    bindExcerpt();
    bindRails();
    updateSticky();
    window.UI.icons();
  }

  function renderMeta() {
    const authorName = author.name;
    document.title = `${book.title} by ${authorName} — ${CONFIG.brandName}`;
    const description = truncate(`${book.title} (${book.titleBn}) by ${authorName}. ${book.summary}`, 156);
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", description);
    const setMeta = (selector, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute("content", value);
    };
    setMeta('meta[property="og:title"]', `${book.title} — ${CONFIG.brandName}`);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:type"]', "book");
    setMeta('meta[name="twitter:title"]', `${book.title} — ${CONFIG.brandName}`);
    setMeta('meta[name="twitter:description"]', description);

    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Book",
          name: book.title,
          alternateName: book.titleBn,
          author: { "@type": "Person", name: authorName },
          isbn: book.isbn,
          numberOfPages: book.pages,
          bookFormat: book.binding === "Hardcover" ? "https://schema.org/Hardcover" : "https://schema.org/Paperback",
          inLanguage: book.language === "Bangla" ? "bn" : "en",
          publisher: { "@type": "Organization", name: book.publisher },
          description: book.summary,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: book.rating,
            reviewCount: book.reviews
          },
          offers: {
            "@type": "Offer",
            price: book.price,
            priceCurrency: "BDT",
            availability: book.preorder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
            url: window.location.href
          }
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "/" },
            { "@type": "ListItem", position: 2, name: "Books", item: "/#shop" },
            { "@type": "ListItem", position: 3, name: book.category, item: `/?category=${encodeURIComponent(book.category)}#shop` },
            { "@type": "ListItem", position: 4, name: book.title }
          ]
        }
      ]
    };
    const script = document.getElementById("book-schema");
    if (script) script.textContent = JSON.stringify(schema);
  }

  function renderBreadcrumbs() {
    const mount = $("#breadcrumbs");
    if (!mount) return;
    mount.innerHTML = `<a href="/">Home</a>
      ${icon("chevron-right")}
      <a href="/#shop">Books</a>
      ${icon("chevron-right")}
      <a href="/?category=${encodeURIComponent(book.category)}#shop">${esc(book.category)}</a>
      ${icon("chevron-right")}
      <span aria-current="page">${esc(book.title)}</span>`;
    window.UI.icons();
  }

  function renderBadges() {
    const mount = $("#detailBadges");
    if (!mount) return;
    const discount = window.UI.discountOf(book);
    const parts = [];
    parts.push(`<span class="pill pill--ink">${esc(book.category)}</span>`);
    parts.push(`<span class="pill">${esc(book.language)}</span>`);
    if (book.bestseller) parts.push(`<span class="sticker">Bestseller</span>`);
    if (book.preorder) parts.push(`<span class="sticker sticker--cobalt">Pre-order</span>`);
    else if (discount) parts.push(`<span class="sticker sticker--tomato">${discount}% off</span>`);
    parts.push(`<span class="pill">${esc(book.binding)}</span>`);
    mount.innerHTML = parts.join("");
    window.UI.icons();
  }

  function renderBookDetails() {
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set("detailTitle", book.title);
    set("detailTitleBn", book.titleBn);
    set("detailPublisher", book.publisher);
    const authorLink = $("#detailAuthorLink");
    if (authorLink) {
      authorLink.textContent = author.name;
      authorLink.href = `/?author=${encodeURIComponent(author.id)}#shop`;
    }

    const rating = $("#detailRating");
    if (rating) {
      rating.innerHTML = `${starsMarkup(book.rating)}
        <strong style="font-size:.9rem">${Number(book.rating).toFixed(1)}</strong>
        <span style="color:var(--muted);font-size:.76rem">${book.reviews} reader reviews</span>
        <span class="divider-dot"></span>
        <span style="color:var(--muted);font-size:.76rem">${book.language} · ${book.pages} pages</span>`;
    }

    set("detailPrice", money(book.price));
    const oldPrice = $("#detailOldPrice");
    if (oldPrice) {
      oldPrice.textContent = money(book.oldPrice || 0);
      oldPrice.hidden = !book.oldPrice;
    }
    const discount = window.UI.discountOf(book);
    const discountEl = $("#detailDiscount");
    if (discountEl) {
      discountEl.textContent = discount ? `${discount}% off` : "New";
      discountEl.hidden = !discount;
    }
    const save = $("#detailSave");
    if (save) {
      const savedAmount = book.oldPrice ? book.oldPrice - book.price : 0;
      save.textContent = money(savedAmount);
      save.closest(".detail-price-box__save").hidden = savedAmount <= 0;
    }

    const preorder = $("#preorderNote");
    const preorderText = $("#preorderText");
    if (book.preorder) {
      if (preorder) preorder.hidden = false;
      if (preorderText) {
        preorderText.textContent = `Reserve this copy now — it releases on ${longDate(book.releaseDate)}. We will message you when it ships.`;
      }
    } else if (preorder) {
      preorder.hidden = true;
    }

    const metaRows = [
      ["Binding", book.binding],
      ["Pages", `${book.pages} pages`],
      ["ISBN", book.isbn],
      ["Edition", book.edition],
      ["Language", book.language === "Bangla" ? "Bangla (বাংলা)" : "English"],
      ["Publisher", book.publisher]
    ];
    const meta = $("#detailMeta");
    if (meta) {
      meta.innerHTML = metaRows
        .map((row) => `<div class="detail-meta__row"><dt>${esc(row[0])}</dt><dd>${esc(row[1])}</dd></div>`)
        .join("");
    }
    set("detailSummary", book.summary);

    const addBtn = $("#addToBag");
    if (addBtn) {
      addBtn.innerHTML = book.preorder
        ? `${icon("calendar-clock")} Pre-order this book`
        : `${icon("shopping-bag")} Add to bag`;
    }
    const stickyAdd = $("#stickyAdd");
    if (stickyAdd) stickyAdd.innerHTML = `${icon("shopping-bag")} ${book.preorder ? "Pre-order" : "Add"}`;

    const wish = $("#wishBtn");
    if (wish) {
      wish.setAttribute("aria-pressed", String(window.Wishlist.has(book.id)));
      wish.setAttribute("aria-label", `${window.Wishlist.has(book.id) ? "Remove" : "Save"} ${book.title} ${window.Wishlist.has(book.id) ? "from" : "to"} wishlist`);
    }
  }

  function renderBookBox() {
    const mount = $("#detailBookMount");
    if (mount) mount.innerHTML = bookBoxMarkup(book);
    const stage = $("#detailBook");
    if (stage) {
      stage.setAttribute("aria-label", `3D book: ${book.title} by ${author.name}. Drag or use the arrow keys to turn it.`);
    }
    applyRotation();
  }

  function renderAuthor() {
    const count = BOOKS.filter((item) => item.authorId === author.id).length;
    const card = $("#authorCard");
    if (card) {
      card.href = `/?author=${encodeURIComponent(author.id)}#shop`;
      const img = card.querySelector("img");
      if (img) {
        img.src = author.photo;
        img.alt = `Portrait of ${author.name}`;
      }
      const name = $("#authorCardName");
      const role = $("#authorCardRole");
      if (name) name.textContent = author.name;
      if (role) role.textContent = `${author.role} · ${count} title${count === 1 ? "" : "s"}`;
    }
    const moreName = $("#moreAuthorName");
    if (moreName) moreName.textContent = author.name;
  }

  function relatedList() {
    const sameCategory = BOOKS.filter((item) => item.id !== book.id && item.category === book.category).sort((a, b) => b.rating - a.rating);
    const extras = BOOKS.filter((item) => item.id !== book.id && !sameCategory.includes(item)).sort((a, b) => Number(b.bestseller) - Number(a.bestseller) || b.rating - a.rating);
    return sameCategory.concat(extras).slice(0, 9);
  }

  function renderRelated() {
    const related = relatedList();
    const rail = $("#relatedRail");
    if (rail) {
      rail.innerHTML = related.map((item, index) => {
        const wrapper = document.createElement("div");
        wrapper.innerHTML = bookCardMarkup(item, { reveal: true });
        const card = wrapper.firstElementChild;
        card.style.setProperty("--d", `${Math.min(index, 6) * 40}ms`);
        return card.outerHTML;
      }).join("");
    }

    const authorBooks = BOOKS.filter((item) => item.id !== book.id && item.authorId === author.id).sort((a, b) => new Date(b.published) - new Date(a.published));
    const authorRail = $("#authorRail");
    const authorSection = $("#authorSection");
    if (authorBooks.length && authorRail) {
      authorRail.innerHTML = authorBooks.map((item, index) => {
        const wrapper = document.createElement("div");
        wrapper.innerHTML = bookCardMarkup(item, { reveal: true });
        const card = wrapper.firstElementChild;
        card.style.setProperty("--d", `${Math.min(index, 6) * 40}ms`);
        return card.outerHTML;
      }).join("");
    } else if (authorSection) {
      authorSection.hidden = true;
    }
    window.UI.icons();
    observeReveals();
  }

  function bindQuantity() {
    const input = $("#qtyInput");
    const minus = $("#qtyMinus");
    const plus = $("#qtyPlus");
    const setQty = (value) => {
      qty = Math.max(1, Math.min(20, Number(value) || 1));
      if (input) input.value = String(qty);
      if (minus) minus.disabled = qty <= 1;
      if (plus) plus.disabled = qty >= 20;
      updateSticky();
    };
    if (minus) minus.addEventListener("click", () => setQty(qty - 1));
    if (plus) plus.addEventListener("click", () => setQty(qty + 1));
    if (input) {
      input.addEventListener("input", () => {
        const value = parseInt(input.value, 10);
        if (!Number.isNaN(value)) {
          qty = Math.max(1, Math.min(20, value));
          updateSticky();
        }
      });
      input.addEventListener("change", () => setQty(input.value));
    }
    setQty(1);
  }

  function updateSticky() {
    const stickyPrice = $("#stickyPrice");
    if (stickyPrice) {
      stickyPrice.textContent = money(book.price * qty);
    }
  }

  function bumpBag() {
    const count = $(".js-bag-count");
    if (!count) return;
    count.classList.remove("is-bumped");
    void count.offsetWidth;
    count.classList.add("is-bumped");
  }

  function addCurrentToBag(announce = true) {
    window.Cart.add(book.id, qty);
    bumpBag();
    window.UI.flyToBag($("#detailBookMount"), book);
    if (announce) {
      window.UI.toast(book.preorder ? "Reserved in your bag" : "Added to your bag", `${qty} × ${book.title}`);
    }
  }

  function bindActions() {
    const add = $("#addToBag");
    if (add) add.addEventListener("click", () => addCurrentToBag(true));
    const stickyAdd = $("#stickyAdd");
    if (stickyAdd) stickyAdd.addEventListener("click", () => addCurrentToBag(true));

    const orderButtons = [$("#orderWhatsapp"), $("#stickyOrder")].filter(Boolean);
    orderButtons.forEach((button) => {
      button.addEventListener("click", () => {
        addCurrentToBag(false);
        window.location.href = "/checkout";
      });
    });

    const wish = $("#wishBtn");
    if (wish) {
      wish.addEventListener("click", () => {
        const saved = window.Wishlist.toggle(book.id);
        wish.setAttribute("aria-pressed", String(saved));
        wish.setAttribute("aria-label", `${saved ? "Remove" : "Save"} ${book.title} ${saved ? "from" : "to"} wishlist`);
        window.UI.syncWishlist();
        window.UI.toast(saved ? "Saved to your wishlist" : "Removed from wishlist", book.title, saved ? "success" : "info");
      });
    }
  }

  function applyRotation() {
    const box = $(".book-box");
    if (!box) return;
    box.style.setProperty("--ry", ROTATE.ry.toFixed(1) + "deg");
    box.style.setProperty("--rx", ROTATE.rx.toFixed(1) + "deg");
  }

  function bindRotation() {
    const stage = $("#detailBook");
    if (!stage) return;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startRy = 0;
    let startRx = 0;

    const onPointerDown = (event) => {
      if (event.button != null && event.button !== 0) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      startRy = ROTATE.ry;
      startRx = ROTATE.rx;
      stage.classList.add("is-dragging");
      stage.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      ROTATE.ry = startRy + dx * 0.55;
      ROTATE.rx = Math.max(-35, Math.min(35, startRx - dy * 0.3));
      applyRotation();
    };

    const onPointerUp = (event) => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      try {
        stage.releasePointerCapture?.(event.pointerId);
      } catch (error) {
        /* pointer already released */
      }
    };

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    stage.addEventListener("pointerleave", onPointerUp);

    stage.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 30 : 15;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        ROTATE.ry -= step;
        applyRotation();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        ROTATE.ry += step;
        applyRotation();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        ROTATE.rx = Math.max(-35, ROTATE.rx - 8);
        applyRotation();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        ROTATE.rx = Math.min(35, ROTATE.rx + 8);
        applyRotation();
      } else if (event.key === "Home") {
        event.preventDefault();
        ROTATE.ry = -24;
        ROTATE.rx = 5;
        applyRotation();
      }
    });

    $$("[data-rotate-y]").forEach((button) => {
      button.addEventListener("click", () => {
        ROTATE.ry += Number(button.dataset.rotateY);
        applyRotation();
      });
    });
    const reset = $("#resetRotate");
    if (reset) {
      reset.addEventListener("click", () => {
        ROTATE.ry = -24;
        ROTATE.rx = 5;
        applyRotation();
      });
    }
  }

  function bindExcerpt() {
    const modal = $("#excerptModal");
    const openBtn = $("#readLittle");
    if (!modal || !openBtn) return;

    const open = () => {
      excerptLastFocus = document.activeElement;
      const kicker = $("#excerptKicker");
      const title = $("#excerptBookTitle");
      const text = $("#excerptText");
      const authorEl = $("#excerptAuthor");
      if (kicker) kicker.textContent = `${book.title} · Chapter one`;
      if (title) title.textContent = book.title;
      if (text) text.textContent = book.firstPageExcerpt;
      if (authorEl) authorEl.textContent = author.name;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      excerptTrap = window.UI.trapFocus(modal);
      const closeBtn = $(".js-excerpt-close", modal);
      window.setTimeout(() => {
        if (closeBtn && modal.classList.contains("is-open")) closeBtn.focus();
      }, 80);
      window.UI.icons();
    };

    const close = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("no-scroll");
      if (excerptTrap) {
        excerptTrap();
        excerptTrap = null;
      } else if (excerptLastFocus && excerptLastFocus.focus) {
        excerptLastFocus.focus();
      }
    };

    openBtn.addEventListener("click", open);
    $$(".js-excerpt-close", modal).forEach((button) => button.addEventListener("click", close));
    modal.addEventListener("click", (event) => {
      if (event.target === modal) close();
    });
    modal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.classList.contains("is-open")) {
        event.stopPropagation();
        close();
      }
    });
  }

  function bindRails() {
    ["relatedRail", "authorRail"].forEach((id) => {
      const rail = document.getElementById(id);
      if (!rail) return;
      const prev = document.querySelector(`[data-rail-prev="${id}"]`);
      const next = document.querySelector(`[data-rail-next="${id}"]`);
      const update = () => {
        if (prev) prev.disabled = rail.scrollLeft <= 4;
        if (next) next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      };
      if (prev) prev.addEventListener("click", () => rail.scrollBy({ left: -Math.max(240, rail.clientWidth * 0.8), behavior: "smooth" }));
      if (next) next.addEventListener("click", () => rail.scrollBy({ left: Math.max(240, rail.clientWidth * 0.8), behavior: "smooth" }));
      rail.addEventListener("scroll", update, { passive: true });
      window.setTimeout(update, 80);
      window.addEventListener("resize", update, { passive: true });
    });
  }

  let revealObserver = null;
  function observeReveals() {
    if (!("IntersectionObserver" in window) || window.UI.prefersReducedMotion()) {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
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
        { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
      );
    }
    $$(".reveal").forEach((el) => {
      if (!el.classList.contains("is-visible")) revealObserver.observe(el);
    });
    $$(".marker").forEach((el) => el.classList.add("is-visible"));
  }

  function showNotFound() {
    document.title = `Book not found — ${CONFIG.brandName}`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "This book is not on the shelf. Browse the Kagoj Ghor catalogue or ask us on WhatsApp and we will find it for you.");
    const robots = document.createElement("meta");
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex");
    document.head.appendChild(robots);

    const content = $("#bookContent");
    if (content) content.hidden = true;
    const related = $("#relatedSection");
    if (related) related.hidden = true;
    const authorSection = $("#authorSection");
    if (authorSection) authorSection.hidden = true;
    const sticky = $("#detailSticky");
    if (sticky) sticky.hidden = true;
    const notFound = $("#bookNotFound");
    if (notFound) notFound.hidden = false;
    const breadcrumbs = $("#breadcrumbs");
    if (breadcrumbs) {
      breadcrumbs.innerHTML = `<a href="/">Home</a>${icon("chevron-right")}<a href="/#shop">Books</a>${icon("chevron-right")}<span aria-current="page">Not found</span>`;
      window.UI.icons();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
