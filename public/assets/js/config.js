/* ============================================================
   KAGOJ GHOR — THEME CONFIG
   Edit only this file to rebrand the store.
   Everything else reads these values through CONFIG.
   ============================================================ */

const CONFIG = {
  /* Brand */
  brandName: "Kagoj Ghor",
  brandNameBn: "কাগজঘর",
  tagline: "Books for the life you're building",
  taglineBn: "বইয়ের ঘরে, নিজের মতো করে",

  /* Orders: international format, no + or spaces */
  whatsappNumber: "8801817807594",

  /* Currency symbol and delivery charges (in BDT) */
  currency: "৳",
  delivery: {
    insideDhaka: 70,
    outsideDhaka: 150
  },

  /* Local storage keys — change only if you need to reset saved data */
  storageKeys: {
    cart: "bs_cart",
    address: "bs_address",
    wishlist: "bs_wishlist",
    whatsappTip: "bs_wa_tip"
  },

  /* Contact details shown in the footer, policy and success screens */
  contact: {
    phoneDisplay: "+880 1817 807594",
    email: "hello@kagojghor.com",
    address: "Shop 4, House 27, Road 11, Banani, Dhaka 1213",
    hours: "Sat–Thu · 10:00 am – 8:00 pm",
    hoursNote: "Closed on Friday mornings · WhatsApp replies until 9 pm"
  },

  /* Social profiles — replace the handles with your own */
  social: {
    facebook: "https://facebook.com/kagojghor",
    instagram: "https://instagram.com/kagojghor",
    youtube: "https://youtube.com/@kagojghor",
    tiktok: "https://tiktok.com/@kagojghor"
  },

  /* Storefront copy used in several places */
  message: {
    serviceNote: "Order on WhatsApp · Cash on delivery nationwide",
    bookmarkNote: "A free Kagoj Ghor bookmark goes in every parcel."
  }
};

/* Keep the config safe from accidental edits at runtime. */
Object.freeze(CONFIG.delivery);
Object.freeze(CONFIG.storageKeys);
Object.freeze(CONFIG.contact);
Object.freeze(CONFIG.social);
Object.freeze(CONFIG.message);
Object.freeze(CONFIG);
