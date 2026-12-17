/* ============================================================
   KAGOJ GHOR — CHECKOUT
   Address persistence, delivery zones, validation and the
   WhatsApp order hand-off.
   ============================================================ */

(function () {
  "use strict";

  const { $, $$, money, esc, coverMarkup, toast, whatsappUrl, buildOrderMessage } = window.UI;

  const DISTRICTS = {
    Dhaka: ["Dhaka", "Faridpur", "Gazipur", "Gopalganj", "Kishoreganj", "Madaripur", "Manikganj", "Munshiganj", "Narayanganj", "Narsingdi", "Rajbari", "Shariatpur", "Tangail"],
    Chattogram: ["Bandarban", "Brahmanbaria", "Chandpur", "Chattogram", "Cox's Bazar", "Cumilla", "Feni", "Khagrachhari", "Lakshmipur", "Noakhali", "Rangamati"],
    Rajshahi: ["Bogura", "Chapainawabganj", "Joypurhat", "Naogaon", "Natore", "Pabna", "Rajshahi", "Sirajganj"],
    Khulna: ["Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Khulna", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira"],
    Barishal: ["Barguna", "Barishal", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur"],
    Sylhet: ["Habiganj", "Moulvibazar", "Sunamganj", "Sylhet"],
    Rangpur: ["Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Rangpur", "Thakurgaon"],
    Mymensingh: ["Jamalpur", "Mymensingh", "Netrokona", "Sherpur"]
  };

  const form = $("#checkoutForm");
  let isSuccess = false;
  let savedAddress = null;

  function init() {
    if (!form) return;
    populateDistricts();
    loadSavedAddress();
    bindForm();
    updateZoneUI();
    updateNoteCount();
    renderSummary();
    window.UI.icons();
  }

  function populateDistricts() {
    const select = $("#district");
    if (!select) return;
    select.innerHTML =
      `<option value="">Choose district</option>` +
      Object.keys(DISTRICTS)
        .map(
          (division) =>
            `<optgroup label="${esc(division)}">${DISTRICTS[division]
              .map((district) => `<option value="${esc(district)}">${esc(district)}</option>`)
              .join("")}</optgroup>`
        )
        .join("");
  }

  function loadSavedAddress() {
    const saved = window.UI.store.get(CONFIG.storageKeys.address, null);
    if (!saved || typeof saved !== "object") return;
    savedAddress = saved;
    const setValue = (id, value) => {
      const el = document.getElementById(id);
      if (el && typeof value === "string") el.value = value;
    };
    setValue("fullName", saved.name);
    setValue("phone", saved.phone);
    setValue("address", saved.address);
    setValue("area", saved.area);
    setValue("note", saved.note);
    const district = $("#district");
    if (district && saved.district) {
      const exists = Array.from(district.options).some((option) => option.value === saved.district);
      if (exists) district.value = saved.district;
    }
    if (saved.zone === "outside") setZone("outside");
    else if (saved.zone === "inside") setZone("inside");
    else if (saved.district) setZone(saved.district === "Dhaka" ? "inside" : "outside");
    const banner = $("#savedBanner");
    if (banner) banner.hidden = false;
    updateNoteCount();
  }

  function bindForm() {
    const district = $("#district");
    if (district) {
      district.addEventListener("change", () => {
        if (!district.value) return;
        setZone(district.value === "Dhaka" ? "inside" : "outside");
      });
    }

    $$('input[name="zone"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        updateZoneUI();
        renderTotals();
      });
    });

    const note = $("#note");
    if (note) note.addEventListener("input", updateNoteCount);

    const clear = $("#clearSaved");
    if (clear) {
      clear.addEventListener("click", () => {
        window.UI.store.remove(CONFIG.storageKeys.address);
        savedAddress = null;
        const banner = $("#savedBanner");
        if (banner) banner.hidden = true;
        toast("Saved details cleared", "This device no longer remembers your address.", "info");
      });
    }

    form.addEventListener("input", (event) => {
      const input = event.target;
      if (input && input.id) clearError(input);
    });

    form.addEventListener("submit", submitOrder);
  }

  function setZone(zone) {
    const radio = document.querySelector(`input[name="zone"][value="${zone === "outside" ? "outside" : "inside"}"]`);
    if (radio) radio.checked = true;
    updateZoneUI();
    if (!isSuccess) renderTotals();
  }

  function updateZoneUI() {
    $$(".zone-card").forEach((card) => {
      const input = card.querySelector('input[name="zone"]');
      card.classList.toggle("is-selected", Boolean(input && input.checked));
    });
  }

  function currentZone() {
    const checked = document.querySelector('input[name="zone"]:checked');
    return checked && checked.value === "outside" ? "outside" : "inside";
  }

  function deliveryCharge() {
    return currentZone() === "outside" ? CONFIG.delivery.outsideDhaka : CONFIG.delivery.insideDhaka;
  }

  function zoneLabel() {
    return currentZone() === "outside" ? "Outside Dhaka" : "Inside Dhaka";
  }

  function updateNoteCount() {
    const note = $("#note");
    const count = $("#noteCount");
    if (note && count) count.textContent = String(note.value.length);
  }

  function renderSummary() {
    const grid = $("#checkoutGrid");
    const empty = $("#checkoutEmpty");
    const success = $("#orderSuccess");
    const lines = window.Cart.detailed();
    const count = window.Cart.count();

    if (!lines.length) {
      if (grid) grid.hidden = true;
      if (empty) empty.hidden = isSuccess;
      if (success) success.hidden = !isSuccess;
      const banner = $("#savedBanner");
      if (banner) banner.hidden = true;
      renderTotals();
      return;
    }

    if (isSuccess) return;
    if (grid) grid.hidden = false;
    if (empty) empty.hidden = true;
    if (success) success.hidden = true;
    const banner = $("#savedBanner");
    if (banner) banner.hidden = !savedAddress;

    const items = $("#summaryItems");
    if (items) {
      items.innerHTML = lines
        .map((line) => {
          const price = money(line.total);
          return `<div class="summary-line">
            <span class="summary-line__cover">${coverMarkup(line.book, { mini: true })}</span>
            <span>
              <span class="summary-line__title">${esc(line.book.title)}</span>
              <span class="summary-line__meta">${esc(window.UI.authorOf(line.book).name)}</span>
              <span class="summary-line__meta">${line.book.preorder ? `<span class="pill pill--preorder" style="font-size:.55rem;padding:.15rem .35rem">Pre-order · ${window.UI.shortDate(line.book.releaseDate)}</span>` : `${line.qty} × ${money(line.book.price)}`}</span>
            </span>
            <span class="summary-line__price">${price}${line.qty > 1 && !line.book.preorder ? `<span>${line.qty} copies</span>` : ""}</span>
          </div>`;
        })
        .join("");
    }

    const summaryCount = $("#summaryCount");
    if (summaryCount) summaryCount.textContent = `${count} item${count === 1 ? "" : "s"}`;

    const preorderNote = $("#summaryPreorderNote");
    if (preorderNote) preorderNote.hidden = !window.Cart.hasPreorder();
    const checkoutPreorder = $("#checkoutPreorderNote");
    if (checkoutPreorder) checkoutPreorder.hidden = !window.Cart.hasPreorder();
    renderTotals();
    window.UI.icons();
  }

  function renderTotals() {
    const subtotal = window.Cart.subtotal();
    const savings = window.Cart.savings();
    const delivery = subtotal > 0 ? deliveryCharge() : 0;
    const total = subtotal + delivery;

    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set("summarySubtotal", money(subtotal));
    set("summarySave", money(savings));
    set("summaryDelivery", money(delivery));
    set("summaryTotal", money(total));
    set("summaryZoneLabel", `· ${zoneLabel()}`);

    const saveRow = $("#summarySaveRow");
    if (saveRow) saveRow.hidden = savings <= 0;
  }

  function clearError(input) {
    const field = input.closest(".field");
    if (!field) return;
    field.classList.remove("has-error");
    input.removeAttribute("aria-invalid");
  }

  function setError(fieldId, input, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.classList.add("has-error");
    if (input) input.setAttribute("aria-invalid", "true");
    const error = field.querySelector(".field__error");
    if (error) {
      error.innerHTML = `${window.UI.icon("alert-circle")} ${esc(message)}`;
    }
  }

  function validate() {
    let valid = true;
    let firstInvalid = null;

    const name = $("#fullName");
    const phone = $("#phone");
    const address = $("#address");
    const area = $("#area");
    const district = $("#district");

    const fail = (fieldId, input, message) => {
      setError(fieldId, input, message);
      if (!firstInvalid) firstInvalid = input;
      valid = false;
    };

    if (!name || name.value.trim().length < 3) {
      fail("field-name", name, "Please enter your full name (at least 3 letters).");
    }
    const cleanPhone = phone ? phone.value.replace(/[\s-]/g, "") : "";
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      fail("field-phone", phone, "Use a valid Bangladeshi mobile number, e.g. 01812345678.");
    }
    if (!address || address.value.trim().length < 10) {
      fail("field-address", address, "Add your house, road and area so the courier can find you.");
    }
    if (!area || area.value.trim().length < 2) {
      fail("field-area", area, "Add your area or thana.");
    }
    if (!district || !district.value) {
      fail("field-district", district, "Choose your district.");
    }

    if (!valid) {
      window.UI.icons();
      if (firstInvalid) {
        firstInvalid.focus();
        const card = firstInvalid.closest(".form-card");
        if (card) {
          const y = card.getBoundingClientRect().top + window.scrollY - 110;
          window.scrollTo({ top: Math.max(0, y), behavior: window.UI.prefersReducedMotion() ? "auto" : "smooth" });
        }
      }
      toast("A few details are missing", "Check the highlighted fields and try again.", "error");
    }
    return { valid, firstInvalid };
  }

  function saveCustomer() {
    const checkbox = $("#saveDetails");
    if (checkbox && !checkbox.checked) {
      if (savedAddress) {
        window.UI.store.remove(CONFIG.storageKeys.address);
        savedAddress = null;
      }
      return false;
    }
    const data = {
      name: $("#fullName").value.trim(),
      phone: $("#phone").value.trim(),
      address: $("#address").value.trim(),
      area: $("#area").value.trim(),
      district: $("#district").value,
      zone: currentZone(),
      note: $("#note") ? $("#note").value.trim() : "",
      savedAt: new Date().toISOString()
    };
    window.UI.store.set(CONFIG.storageKeys.address, data);
    savedAddress = data;
    const banner = $("#savedBanner");
    if (banner) banner.hidden = false;
    return true;
  }

  function submitOrder(event) {
    event.preventDefault();
    if (isSuccess) return;

    const lines = window.Cart.detailed();
    if (!lines.length) {
      toast("Your bag is empty", "Add a book before trying to check out.", "error");
      renderSummary();
      return;
    }

    const result = validate();
    if (!result.valid) return;

    const zone = currentZone();
    const delivery = deliveryCharge();
    const subtotal = window.Cart.subtotal();
    const total = subtotal + delivery;
    const saved = saveCustomer();

    const order = {
      name: $("#fullName").value.trim(),
      phone: $("#phone").value.trim(),
      address: $("#address").value.trim(),
      area: $("#area").value.trim(),
      district: $("#district").value,
      note: $("#note") ? $("#note").value.trim() : "",
      zoneLabel: zoneLabel(),
      delivery,
      lines,
      subtotal,
      total,
      time: new Date().toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      })
    };

    const message = buildOrderMessage(order);
    const url = whatsappUrl(message);
    window.open(url, "_blank", "noopener");

    const count = window.Cart.count();
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set("successRef", "KG-" + String(Date.now()).slice(-6));
    set("successBooks", `${count} book${count === 1 ? "" : "s"}`);
    set("successDelivery", `${zoneLabel()} · ${money(delivery)}`);
    set("successTotal", money(total));
    const link = $("#successWhatsapp");
    if (link) link.href = url;
    const note = $("#successNote");
    if (note) {
      note.textContent = saved
        ? "Your bag is cleared. Your address stays saved on this device for next time."
        : "Your bag is cleared. You chose not to save your address on this device.";
    }

    isSuccess = true;
    window.Cart.clear();
    renderSummary();

    const grid = $("#checkoutGrid");
    if (grid) grid.hidden = true;
    const empty = $("#checkoutEmpty");
    if (empty) empty.hidden = true;
    const success = $("#orderSuccess");
    if (success) {
      success.hidden = false;
      success.classList.add("is-visible");
      const heading = success.querySelector("h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
      window.setTimeout(() => {
        success.scrollIntoView({ behavior: window.UI.prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }, 80);
    }

    const banner = $("#savedBanner");
    if (banner) banner.hidden = true;
    window.UI.icons();
    toast("Order drafted", "Press send inside WhatsApp to place it.", "success");
  }

  document.addEventListener("cart:change", () => {
    if (!isSuccess) renderSummary();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
