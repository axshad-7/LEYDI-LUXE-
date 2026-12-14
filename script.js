/* ===================================================================
   LEYDI LUXE — script.js
   Handles: data-driven category/product rendering, WhatsApp deep
   links, Instagram links, sticky header, mobile nav, scroll reveals,
   and product filtering.
=================================================================== */

/* ---------- CONFIG ----------------------------------------------
   Replace these with your real details before publishing.
------------------------------------------------------------------ */
const CONFIG = {
  whatsappNumber: "918113962026", // country code + number, no + or spaces
  instagramHandle: "leydiluxe",
};

/* ---------- ICONS --------------------------------------------------
   Small inline SVG line-art used as elegant placeholders for
   category and product imagery (no external image dependency).
--------------------------------------------------------------------*/
window.ICONS = {};
const ICONS = (window.ICONS = {
  Neckpiece: `<svg viewBox="0 0 64 64"><path d="M10 8c0 14 9 24 22 24s22-10 22-24"/><circle cx="32" cy="40" r="6"/></svg>`,
  ring: `<svg viewBox="0 0 64 64"><circle cx="32" cy="38" r="19"/><path d="M24 22 L32 8 L40 22 Z"/></svg>`,
  earrings: `<svg viewBox="0 0 64 64"><path d="M32 6 v10"/><circle cx="32" cy="22" r="6"/><path d="M28 28 q-6 10 0 20 q4 6 8 0 q6-10 0-20 Z"/></svg>`,
  anklets: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="32" rx="24" ry="10"/><circle cx="32" cy="42" r="3"/><circle cx="20" cy="34" r="3"/><circle cx="44" cy="34" r="3"/></svg>`,
  bangles: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="15"/></svg>`,
  bracelets: `<svg viewBox="0 0 64 64"><path d="M8 32 h48"/><circle cx="14" cy="32" r="4"/><circle cx="26" cy="32" r="4"/><circle cx="38" cy="32" r="4"/><circle cx="50" cy="32" r="4"/></svg>`,
});
/* ---------- CATEGORY DATA ------------------------------------------*/
const CATEGORIES = [
  {
    key: "Neckpiece",
    name: "Neckpiece",
    count: "99+ designs",
    image: "https://i.ibb.co/WJzmRFn/necklace-00002-Photoroom.png",
  },
  {
    key: "ring",
    name: "Rings",
    count: "50+ designs",
    image: "https://i.ibb.co/v4bmnhJB/ring-Photoroom.png",
  },
  {
    key: "earrings",
    name: "Earrings",
    count: "99+ designs",
    image: "https://i.ibb.co/Lhhdnd1H/earings-Photoroom.png",
  },
  {
    key: "anklets",
    name: "Anklets",
    count: "99+ designs",
    image: "https://i.ibb.co/LDJP5XSc/anklets-Photoroom.png",
  },
  {
    key: "bangles",
    name: "Bangles",
    count: "60+ designs",
    image: "https://i.ibb.co/LXHPLfXy/bangle-Photoroom.png",
  },
  {
    key: "bracelets",
    name: "Bracelets",
    count: "70+ designs",
    image: "https://i.ibb.co/ycsV6BTR/bracelets-Photoroom.png",
  },
];

/* ---------- PRODUCT DATA -------------------------------------------*/
let PRODUCTS = [];

/* ---------- AUTO-TRIM TRANSPARENT IMAGE MARGINS -------------------------
   Reads each product image's pixel data, finds the bounding box of the
   actual visible (non-transparent) product, and crops the image down to
   that box. This makes every product fill its card consistently, no
   matter how much blank padding the original source file had.
   If the image can't be read (e.g. a host blocks cross-origin pixel
   access), it's left as-is and the CSS scale fallback below takes over.
--------------------------------------------------------------------*/
function autoTrimTransparentImage(imgEl) {
  if (
    imgEl.dataset.trimmed === "true" ||
    imgEl.dataset.trimAttempted === "true"
  )
    return;
  imgEl.dataset.trimAttempted = "true";

  try {
    const w = imgEl.naturalWidth;
    const h = imgEl.naturalHeight;
    if (!w || !h) return;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0);

    const { data } = ctx.getImageData(0, 0, w, h);
    const alphaThreshold = 10;
    let minX = w,
      minY = h,
      maxX = 0,
      maxY = 0;
    let found = false;

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const alpha = data[(y * w + x) * 4 + 3];
        if (alpha > alphaThreshold) {
          found = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!found) return;

    const pad = 3;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w, maxX + pad);
    maxY = Math.min(h, maxY + pad);
    const trimW = maxX - minX;
    const trimH = maxY - minY;

    // Skip if there's negligible padding to remove (avoids pointless reprocessing)
    if (trimW > w * 0.97 && trimH > h * 0.97) {
      imgEl.dataset.trimmed = "true";
      return;
    }

    const out = document.createElement("canvas");
    out.width = trimW;
    out.height = trimH;
    out
      .getContext("2d")
      .drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);

    imgEl.dataset.trimmed = "true";
    imgEl.src = out.toDataURL("image/png");
    imgEl.classList.add("is-trimmed");
  } catch (err) {
    // Cross-origin pixel access blocked or another failure — leave image
    // untouched; the CSS scale() fallback still applies via product-media img.
  }
}
window.autoTrimTransparentImage = autoTrimTransparentImage;
/* ---------- HELPERS --------------------------------------------------*/

/** Builds a wa.me link pre-filled with a product enquiry message. */
function buildWhatsappLink(product) {
  const lines = [
    "Hi Leydi Luxe!",
    "",
    "I'm interested in this product:",
    "",
    `Product Name: ${product.name}`,
    `Category: ${capitalize(product.category)}`,
    `Product Code: ${product.code}`,
    "",
    "Product Image below:",
    "",
    product.image,
    "",
    "Could you please provide more details?",
  ];
  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${text}`;
}

function buildInstagramLink() {
  return `https://www.instagram.com/leydi.luxe?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==`;
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/* ---------- RENDER: CATEGORIES ---------------------------------------*/
function renderCategories() {
  const grid = document.getElementById("categoryGrid");
  grid.innerHTML = CATEGORIES.map(
    (cat, i) => `
    <button type="button" class="category-card reveal" style="transition-delay:${i * 60}ms" data-key="${cat.key}">
      <div class="arch-frame"><img src="${cat.image}" alt="${cat.name}" loading="lazy"></div>
      <h3>${cat.name}</h3>
      <p>${cat.count}</p>
    </button>
  `,
  ).join("");

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".category-card");
    if (!card) return;
    goToCategory(card.dataset.key);
  });
}

/** Applies a category filter to the product grid and scrolls it into view. */
function goToCategory(key) {
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.filter === key);
  });
  activeCategory = key;
  renderProducts();
  document
    .getElementById("products")
    .scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- RENDER: FILTER CHIPS --------------------------------------*/
function renderFilters() {
  const row = document.getElementById("filterRow");
  const keys = ["all", ...CATEGORIES.map((c) => c.key)];
  row.innerHTML = keys
    .map(
      (key) => `
    <button class="filter-chip${key === "all" ? " active" : ""}" data-filter="${key}">
      ${key === "all" ? "All Pieces" : capitalize(key)}
    </button>
  `,
    )
    .join("");

  row.addEventListener("click", (e) => {
    const chip = e.target.closest(".filter-chip");
    if (!chip) return;
    row
      .querySelectorAll(".filter-chip")
      .forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeCategory = chip.dataset.filter;
    renderProducts();
  });
}

/* ---------- RENDER: PRODUCTS -------------------------------------------*/
/* ---------- FILTER / VIEW STATE ---------------------------------------*/
let activeCategory = "all";
let activeStock = new Set(); // subset of "in" | "out"; empty = no restriction
let activePriceMin = null;
let activePriceMax = null;
let activeSort = "new-old";
let activeView = "grid"; // grid | list
let activeSearchTerm = "";
let cart = {}; // key -> { product, qty }
const CART_STORAGE_KEY = "leydiluxe-cart";

let wishlist = {}; // key -> product
const WISHLIST_STORAGE_KEY = "leydiluxe-wishlist";

function wishlistKey(p) {
  return cartKey(p); // same identity rule as the cart (code, or name|category|price fallback)
}

function loadWishlist() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (raw) wishlist = JSON.parse(raw);
  } catch (e) {
    wishlist = {};
  }
}

function saveWishlist() {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  } catch (e) {
    /* ignore */
  }
}

function isWishlisted(product) {
  return Boolean(wishlist[wishlistKey(product)]);
}

function toggleWishlist(product) {
  const key = wishlistKey(product);
  if (wishlist[key]) {
    delete wishlist[key];
  } else {
    wishlist[key] = product;
  }
  saveWishlist();
  updateWishlistBadge();
  syncWishlistHearts();
  renderWishlist();
}
function clearWishlist() {
  wishlist = {};
  saveWishlist();
  updateWishlistBadge();
  syncWishlistHearts();
  renderWishlist();
}

function getWishlistCount() {
  return Object.keys(wishlist).length;
}

function updateWishlistBadge() {
  const badge = document.getElementById("wishlistBadge");
  const drawerBadge = document.getElementById("wishlistCountBadge");
  const count = getWishlistCount();
  badge.textContent = count;
  badge.hidden = count === 0;
  if (drawerBadge) drawerBadge.textContent = count;
}

/** Keeps every heart icon on-page (product grid) visually in sync with wishlist state. */
function syncWishlistHearts() {
  document.querySelectorAll(".wishlist-heart").forEach((btn) => {
    const key = btn.dataset.key;
    const active = Boolean(wishlist[key]);
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

const ICON_HEART_OUTLINE = `<svg viewBox="0 0 24 24"><path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/></svg>`;

let wishlistView = "grid"; // grid | list

function renderWishlist() {
  const wrap = document.getElementById("wishlistItems");
  const items = Object.values(wishlist);

  wrap.classList.toggle("view-list", wishlistView === "list");

  if (items.length === 0) {
    wrap.innerHTML = `
      <div class="wishlist-empty">
        <svg viewBox="0 0 24 24" class="wishlist-empty-icon"><path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/></svg>
        <p>Your wishlist is empty.</p>
        <button type="button" class="btn btn-outline" id="wishlistContinueBtn">Continue Shopping</button>
      </div>
    `;
    const continueBtn = document.getElementById("wishlistContinueBtn");
    if (continueBtn) {
      continueBtn.addEventListener("click", () => {
        document.getElementById("wishlistDrawer").classList.remove("open");
        document.getElementById("wishlistOverlay").classList.remove("open");
        document
          .getElementById("wishlistDrawer")
          .setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        document
          .getElementById("products")
          .scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    return;
  }

  // Renders each wishlist item using the EXACT same markup/classes as the
  // Products grid card, so it can only ever look identical — no separate
  // wishlist-specific card styles left anywhere to drift out of sync.
  wrap.innerHTML = items
    .map((p) => {
      const key = wishlistKey(p);
      const soldOut = p.inStock === false;
      return `
      <article class="product-card${soldOut ? " is-sold-out" : ""} reveal is-visible">
        <div class="product-media">
          ${
            p.image
              ? `<img src="${p.image}" alt="${p.name}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'product-media-fallback',innerHTML:(window.ICONS && window.ICONS['${p.icon}']) || ''}))">`
              : `<div class="product-media-fallback">${ICONS[p.icon] || ""}</div>`
          }
          ${soldOut ? `<span class="sold-out-badge">Sold Out</span>` : ""}
          <button type="button"
            class="wishlist-heart active"
            data-key="${key}"
            aria-label="Remove ${p.name} from wishlist"
            aria-pressed="true">
            <svg viewBox="0 0 24 24"><path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/></svg>
          </button>
        </div>
        <div class="product-body">
          <h3 class="product-name">${p.name}</h3>
          <div class="product-price-row">
  ${
    p.originalPrice
      ? `<span class="product-price-original">${p.originalPrice}</span>`
      : ""
  }

  <span class="product-price">${p.price}</span>

  ${
    p.discountPercent > 0
      ? `<span class="product-discount">${p.discountPercent}% OFF</span>`
      : ""
  }
</div>
          <div class="product-actions">
          ${
            soldOut
              ? `<span class="btn-add-cart is-disabled" aria-disabled="true">Sold Out</span>`
              : `<button type="button" class="btn-add-cart${isInCart(key) ? " is-added" : ""}" data-key="${key}">
                   ${
                     isInCart(key)
                       ? `Added to Cart`
                       : `<svg class="icon" viewBox="0 0 24 24"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg> Add to Cart`
                   }
                 </button>`
          }
          </div>
        </div>
      </article>
    `;
    })
    .join("");
}
function setWishlistView(view) {
  wishlistView = view;
  const toggle = document.getElementById("wishlistViewToggle");
  toggle
    .querySelectorAll(".view-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  try {
    localStorage.setItem("leydiluxe-wishlist-view", view);
  } catch (e) {
    /* ignore */
  }
  renderWishlist();
}

function cartKey(p) {
  return p.code ? `code:${p.code}` : `name:${p.name}|${p.category}|${p.price}`;
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) cart = JSON.parse(raw);
  } catch (e) {
    cart = {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    /* ignore */
  }
}

function addToCart(product) {
  const key = cartKey(product);
  if (cart[key]) return; // already in cart — fixed qty of 1, no duplicates
  cart[key] = { product, qty: 1 };
  saveCart();
  updateCartBadge();
  renderCart();
  syncCartButtons();
  showCartToast("Added to cart");
}

function removeFromCart(key) {
  delete cart[key];
  saveCart();
  updateCartBadge();
  renderCart();
  syncCartButtons();
}

function getCartCount() {
  return Object.values(cart).reduce((sum, item) => sum + item.qty, 0);
}

function getCartTotal() {
  return Object.entries(cart).reduce((sum, [key, item]) => {
    const p = PRODUCTS.find((prod) => cartKey(prod) === key) || item.product;
    return sum + parsePrice(p.price) * item.qty;
  }, 0);
}

function updateCartBadge() {
  const badge = document.getElementById("cartBadge");
  const count = getCartCount();
  badge.textContent = count;
  badge.hidden = count === 0;

  const drawerBadge = document.getElementById("cartCountBadge");
  if (drawerBadge) drawerBadge.textContent = count;
}

function showCartToast(message) {
  const toast = document.getElementById("cartToast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showCartToast._t);
  showCartToast._t = setTimeout(() => toast.classList.remove("show"), 1800);
}

const ICON_TRASH = `<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`;
const ICON_CHECK = `<svg class="icon" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`;

/** A product is either not in the cart, or in it exactly once (fixed qty of 1). */
function isInCart(key) {
  return Boolean(cart[key]);
}

/** Keeps every Add to Cart button on-page in sync with cart state. */
function syncCartButtons() {
  document.querySelectorAll(".btn-add-cart[data-key]").forEach((btn) => {
    const key = btn.dataset.key;
    const inCart = isInCart(key);
    btn.classList.toggle("is-added", inCart);
    btn.innerHTML = inCart
      ? `Added to Cart`
      : `<svg class="icon" viewBox="0 0 24 24"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg> Add to Cart`;
  });
}

function renderCart() {
  const wrap = document.getElementById("cartItems");
  const entries = Object.entries(cart);

  if (entries.length === 0) {
    wrap.innerHTML = `<p class="cart-empty">Your cart is empty.</p>`;
  } else {
    wrap.innerHTML = entries
      .map(([key, item]) => {
        // Always use the current product data from PRODUCTS, not the
        // possibly-stale snapshot saved in localStorage when the item was
        // first added — this guarantees price edits are reflected everywhere
        // instantly, with no cached/mismatched values.
        const p =
          PRODUCTS.find((prod) => cartKey(prod) === key) || item.product;
        return `
        <div class="cart-line" data-key="${key}">
          <div class="cart-line-media">
            ${p.image ? `<img src="${p.image}" alt="${p.name}">` : ""}
          </div>
          <div class="cart-line-body">
            <span class="cart-line-category">${capitalize(p.category)}</span>
            <span class="cart-line-name">${p.name}</span>
            <div class="cart-line-price-row">
              ${p.originalPrice ? `<span class="cart-line-price-original">${p.originalPrice}</span>` : ""}
              <span class="cart-line-price">${p.price}</span>
            </div>
          </div>
          <button type="button" class="cart-line-remove" aria-label="Remove item">${ICON_TRASH}</button>
        </div>
      `;
      })
      .join("");
  }

  document.getElementById("cartSubtotal").textContent =
    `₹${getCartTotal().toLocaleString("en-IN")}`;
}

function buildOrderWhatsappMessage(details) {
  const lines = ["Hi Leydi Luxe! I'd like to place an order.", "", "Order:"];
  Object.entries(cart).forEach(([key, item]) => {
    const p = PRODUCTS.find((prod) => cartKey(prod) === key) || item.product;
    const lineTotal = parsePrice(p.price) * item.qty;
    lines.push(
      `- ${p.name} (${capitalize(p.category)}) x${item.qty} — ₹${lineTotal.toLocaleString("en-IN")}${p.code ? ` [${p.code}]` : ""}`,
    );
  });
  lines.push("", `Total: ₹${getCartTotal().toLocaleString("en-IN")}`, "");
  lines.push("Customer Details:");
  lines.push(`Name: ${details.fullName}`);
  lines.push(`Phone: ${details.phone}`);
  lines.push(`Address: ${details.address}`);
  lines.push(`City: ${details.city}`);
  lines.push(`State: ${details.state}`);
  lines.push(`Postal Code: ${details.postal}`);
  if (details.country) lines.push(`Country: ${details.country}`);
  lines.push("", "Could you please confirm this order?");

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${text}`;
}
function parsePrice(value) {
  return Number(String(value).replace(/[^\d.]/g, "")) || 0;
}

function getMaxPrice() {
  return Math.max(...PRODUCTS.map((p) => parsePrice(p.price)));
}

function applyFilters(list) {
  return list.filter((p) => {
    const categoryMatch =
      activeCategory === "all" ||
      normalizeCategory(p.category) === normalizeCategory(activeCategory);
    const stockMatch =
      activeStock.size === 0 ||
      (activeStock.has("in") && p.inStock !== false) ||
      (activeStock.has("out") && p.inStock === false);
    const price = parsePrice(p.price);
    const minMatch = activePriceMin === null || price >= activePriceMin;
    const maxMatch = activePriceMax === null || price <= activePriceMax;
    const searchMatch =
      activeSearchTerm === "" ||
      p.name.toLowerCase().includes(activeSearchTerm);
    return categoryMatch && stockMatch && minMatch && maxMatch && searchMatch;
  });
}

function applySort(list) {
  const sorted = [...list];
  switch (activeSort) {
    case "old-new":
      return sorted.reverse();
    case "price-low-high":
      return sorted.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    case "price-high-low":
      return sorted.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    case "name-az":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case "name-za":
      return sorted.sort((a, b) => b.name.localeCompare(a.name));
    default:
      return sorted; // "new-old" = original data order
  }
}

function getFilteredProducts() {
  return applySort(applyFilters(PRODUCTS));
}

function normalizeCategory(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/s$/, ""); // treat "necklaces" and "necklace" as the same key
}

/* ---------- PRODUCT PHOTO GALLERY ---------------------------------------*/
function productImgTag(p, src, lazy = true) {
  return `<img src="${src}" alt="${p.name}" ${lazy ? 'loading="lazy"' : ""} crossorigin="anonymous"
         onload="window.autoTrimTransparentImage(this)"
         onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'product-media-fallback',innerHTML:(window.ICONS && window.ICONS['${p.icon}']) || ''}))">`;
}

function productMediaHTML(p) {
  const images = Array.isArray(p.images) ? p.images : [];

  if (images.length > 1) {
    return `
    <div class="gallery-track" data-gallery>
      ${images.map((src) => `<div class="gallery-slide">${productImgTag(p, src)}</div>`).join("")}
    </div>
    <button type="button" class="gallery-btn gallery-prev" data-gallery-dir="-1" aria-label="Previous photo">&#8249;</button>
    <button type="button" class="gallery-btn gallery-next" data-gallery-dir="1" aria-label="Next photo">&#8250;</button>
   <div class="gallery-dots">
  ${images
    .map(
      (_, i) => `
    <button
      type="button"
      class="gallery-dot${i === 0 ? " on" : ""}"
      data-gallery-index="${i}"
      aria-label="View photo ${i + 1}"
      aria-current="${i === 0 ? "true" : "false"}"
    ></button>
  `,
    )
    .join("")}
</div>`;
  }

  return p.image
    ? productImgTag(p, p.image)
    : `<div class="product-media-fallback">${ICONS[p.icon] || ""}</div>`;
}

function initProductGallery() {
  const grid = document.getElementById("productGrid");

  // Prev / next buttons
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gallery-dir]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const track = btn.closest(".product-media").querySelector("[data-gallery]");
    track.scrollBy({
      left: Number(btn.dataset.galleryDir) * track.clientWidth,
      behavior: "smooth",
    });
  });

  // Keep active pagination dot synchronized with the displayed image
  grid.addEventListener(
    "scroll",
    (e) => {
      const track = e.target;
      if (!track.matches || !track.matches("[data-gallery]")) return;

      const total = track.children.length;
      if (!total || !track.clientWidth) return;

      const index = Math.min(
        total - 1,
        Math.max(0, Math.round(track.scrollLeft / track.clientWidth)),
      );

      const media = track.closest(".product-media");

      media
        .querySelectorAll(".gallery-dot")
        .forEach((dot, i) => dot.classList.toggle("on", i === index));
    },
    true,
  );
}

/* ---------- PRODUCT PAGE (full screen, like Flipkart / Amazon) ------------*/
function initProductModal() {
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  const overlay = document.createElement("div");
  overlay.className = "pm-overlay";
  overlay.id = "productModal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Product details");
  overlay.innerHTML = `
    <div class="pm-sheet">
      <div class="pm-bar">
        <button type="button" class="pm-close" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <span class="pm-bar-title" id="pmBarTitle"></span>
      </div>
      <div class="pm-content" id="pmContent"></div>
      <div class="pm-foot" id="pmFoot"></div>
    </div>`;
  document.body.appendChild(overlay);

  const content = overlay.querySelector("#pmContent");
  const foot = overlay.querySelector("#pmFoot");
  const barTitle = overlay.querySelector("#pmBarTitle");
  const closeBtn = overlay.querySelector(".pm-close");

  let current = null;
  let isOpen = false;
  let pushed = false;
  let index = 0;
  let zoomed = false;
  let stage = null;
  let track = null;
  let pickedRating = 0;

  const ICON_CART = `<svg class="icon" viewBox="0 0 24 24"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>`;
  const ICON_HEART = `<svg viewBox="0 0 24 24"><path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/></svg>`;

  function imagesOf(p) {
    if (Array.isArray(p.images) && p.images.length) return p.images;
    return p.image ? [p.image] : [];
  }

  // Other products of the store: same category first, in-stock first
  function suggestionsOf(p) {
    const key = cartKey(p);
    const inStockFirst = (a, b) =>
      (b.inStock !== false) - (a.inStock !== false);
    const others = PRODUCTS.filter((x) => cartKey(x) !== key);
    const same = others
      .filter((x) => x.category === p.category)
      .sort(inStockFirst);
    const rest = others
      .filter((x) => x.category !== p.category)
      .sort(inStockFirst);
    return [...same, ...rest].slice(0, 8);
  }

  function render(p) {
    const imgs = imagesOf(p);
    const key = cartKey(p);
    const soldOut = p.inStock === false;
    const multi = imgs.length > 1;
    const sugg = suggestionsOf(p);

    const stageHTML = imgs.length
      ? `
      <div class="pm-stage" id="pmStage">
        <div class="pm-track" id="pmTrack">
          ${imgs
            .map(
              (src) =>
                `<div class="pm-slide"><img src="${esc(src)}" alt="${esc(p.name)}" draggable="false"></div>`,
            )
            .join("")}
        </div>
        <button type="button" class="wishlist-heart${isWishlisted(p) ? " active" : ""}" data-key="${esc(key)}" aria-label="Wishlist" aria-pressed="${isWishlisted(p)}">${ICON_HEART}</button>
        ${
          multi
            ? `<button type="button" class="pm-nav pm-prev" data-pm-dir="-1" aria-label="Previous photo">&#8249;</button>
               <button type="button" class="pm-nav pm-next" data-pm-dir="1" aria-label="Next photo">&#8250;</button>
               <span class="pm-counter" id="pmCounter">1/${imgs.length}</span>`
            : ""
        }
        <span class="pm-hint" id="pmHint">Tap photo to zoom</span>
      </div>
      ${
        multi
          ? `<div class="pm-thumbs" id="pmThumbs">${imgs
              .map(
                (src, i) =>
                  `<button type="button" class="pm-thumb${i === 0 ? " on" : ""}" data-pm-thumb="${i}" aria-label="Photo ${i + 1}"><img src="${esc(src)}" alt="" draggable="false"></button>`,
              )
              .join("")}</div>`
          : ""
      }`
      : `<div class="pm-stage pm-noimg"><div class="product-media-fallback">${ICONS[p.icon] || ""}</div>
           <button type="button" class="wishlist-heart${isWishlisted(p) ? " active" : ""}" data-key="${esc(key)}" aria-label="Wishlist">${ICON_HEART}</button></div>`;

    barTitle.textContent = p.name || "";

    content.innerHTML = `
      <div class="pm-page">
        <div class="pm-gallery">${stageHTML}</div>
        <div class="pm-info">
          <p class="pm-category">${esc(capitalize(p.category || ""))}</p>
          <h2 class="pm-name">${esc(p.name)}</h2>
          <div class="pm-price-row">
            <span class="pm-price">${esc(p.price)}</span>
            ${p.originalPrice ? `<span class="pm-price-original">${esc(p.originalPrice)}</span>` : ""}
            ${p.discountPercent ? `<span class="pm-off">${esc(p.discountPercent)}% off</span>` : ""}
          </div>
          ${p.desc ? `<p class="pm-desc">${esc(p.desc)}</p>` : ""}
        </div>

        <section class="pm-reviews" aria-label="Ratings">
          <h3 class="pm-rv-title">Ratings</h3>
          <div id="pmRvSummary"><p class="pm-rv-note">Loading ratings…</p></div>
          <div class="pm-rv-form" id="pmRvForm">
            <h4 class="pm-rv-formtitle">Rate this product</h4>
            <div class="pm-rv-pick" role="radiogroup" aria-label="Your rating">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="pm-star-btn" data-pm-star="${n}" aria-label="${n} star${n > 1 ? "s" : ""}">&#9733;</button>`).join("")}
            </div>
            <button type="button" class="pm-rv-submit" data-pm-submit>Submit rating</button>
            <p class="pm-rv-msg" id="pmRvMsg" aria-live="polite"></p>
          </div>
        </section>

        ${
          sugg.length
            ? `<section class="pm-suggest" aria-label="You may also like">
          <h3 class="pm-sg-title">You may also like</h3>
          <div class="pm-sg-grid">
            ${sugg
              .map((x) => {
                const im = imagesOf(x)[0];
                return `<button type="button" class="pm-sg" data-pm-sug="${esc(cartKey(x))}">
                  <span class="pm-sg-img">${im ? `<img src="${esc(im)}" alt="${esc(x.name)}" loading="lazy" draggable="false" onerror="this.remove()">` : ""}</span>
                  <span class="pm-sg-name">${esc(x.name)}</span>
                  <span class="pm-sg-price">${esc(x.price)}${x.originalPrice ? ` <s>${esc(x.originalPrice)}</s>` : ""}</span>
                </button>`;
              })
              .join("")}
          </div>
        </section>`
            : ""
        }
      </div>`;

    foot.innerHTML = soldOut
      ? `<span class="btn-add-cart is-disabled" aria-disabled="true">Sold Out</span>`
      : `<button type="button" class="btn-add-cart${isInCart(key) ? " is-added" : ""}" data-key="${esc(key)}">${isInCart(key) ? "Added to Cart" : `${ICON_CART} Add to Cart`}</button>`;

    pickedRating = 0;
    stage = content.querySelector("#pmStage");
    track = content.querySelector("#pmTrack");
    index = 0;
    zoomed = false;
    if (track) track.addEventListener("scroll", onScroll, { passive: true });
    loadRatings(p);
  }

  /* ---------- Ratings (stars only) ---------- */
  function starsHTML(avg) {
    const pct = Math.max(0, Math.min(100, (avg / 5) * 100));
    return `<span class="pm-stars" style="--pct:${pct}%" aria-label="${avg.toFixed(1)} out of 5"></span>`;
  }

  function renderRatings(list) {
    const summary = content.querySelector("#pmRvSummary");
    if (!summary) return;

    if (!list.length) {
      summary.innerHTML = `<p class="pm-rv-note">No ratings yet. Be the first to rate this product!</p>`;
      return;
    }

    const total = list.length;
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / total;
    const counts = [5, 4, 3, 2, 1].map(
      (n) => list.filter((r) => r.rating === n).length,
    );

    summary.innerHTML = `
      <div class="pm-rv-sum">
        <div class="pm-rv-avg">
          <span class="pm-rv-avgnum">${avg.toFixed(1)}</span>
          ${starsHTML(avg)}
          <span class="pm-rv-count">${total} rating${total > 1 ? "s" : ""}</span>
        </div>
        <div class="pm-rv-bars">
          ${[5, 4, 3, 2, 1]
            .map(
              (n, i) => `
            <div class="pm-rv-bar"><span>${n}&#9733;</span>
              <div class="pm-rv-track"><div class="pm-rv-fill" style="width:${(counts[i] / total) * 100}%"></div></div>
              <span>${counts[i]}</span></div>`,
            )
            .join("")}
        </div>
      </div>`;
  }

  async function loadRatings(p) {
    const id = String(p.id);
    try {
      const { data, error } = await window.supabaseClient
        .from("reviews")
        .select("rating")
        .eq("product_id", id)
        .limit(1000);
      if (error) throw error;
      if (!current || String(current.id) !== id) return; // another product opened meanwhile
      renderRatings(data || []);
    } catch (err) {
      console.error("Failed to load ratings:", err);
      const summary = content.querySelector("#pmRvSummary");
      const form = content.querySelector("#pmRvForm");
      if (summary)
        summary.innerHTML = `<p class="pm-rv-note">Ratings are not available right now.</p>`;
      if (form) form.style.display = "none";
    }
  }

  function setPicked(n) {
    pickedRating = n;
    content.querySelectorAll(".pm-star-btn").forEach((b) => {
      b.classList.toggle("on", Number(b.dataset.pmStar) <= n);
    });
  }

  async function submitRating() {
    if (!current) return;
    const msg = content.querySelector("#pmRvMsg");
    const btn = content.querySelector("[data-pm-submit]");
    const say = (t, ok) => {
      msg.textContent = t;
      msg.className = "pm-rv-msg" + (ok ? " ok" : " err");
    };
    const id = String(current.id);

    if (!pickedRating) return say("Please tap the stars to give a rating.");

    const guardKey = `ll_reviewed_${id}`;
    try {
      if (localStorage.getItem(guardKey))
        return say("You have already rated this product. Thank you!", true);
    } catch (_) {}

    btn.disabled = true;
    btn.textContent = "Submitting…";
    try {
      const { error } = await window.supabaseClient.from("reviews").insert({
        product_id: id,
        name: "Customer",
        rating: pickedRating,
        comment: null,
      });
      if (error) throw error;
      try {
        localStorage.setItem(guardKey, "1");
      } catch (_) {}
      say("Thank you! Your rating has been added.", true);
      setPicked(0);
      loadRatings(current);
    } catch (err) {
      console.error("Rating failed:", err);
      say("Sorry, we could not save your rating. Please try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit rating";
    }
  }

  /* ---------- Gallery + zoom ---------- */
  function onScroll() {
    if (zoomed) return;
    const total = track.children.length;
    const i = Math.min(
      total - 1,
      Math.max(0, Math.round(track.scrollLeft / track.clientWidth)),
    );
    if (i === index) return;
    index = i;
    updateIndicators();
  }

  function updateIndicators() {
    const total = track ? track.children.length : 0;
    const counter = content.querySelector("#pmCounter");
    if (counter) counter.textContent = `${index + 1}/${total}`;
    content.querySelectorAll(".pm-thumb").forEach((t, i) => {
      t.classList.toggle("on", i === index);
      if (i === index) {
        const wrap = t.parentElement;
        wrap.scrollTo({
          left: t.offsetLeft - wrap.clientWidth / 2 + t.clientWidth / 2,
          behavior: "smooth",
        });
      }
    });
  }

  function goTo(i) {
    if (!track) return;
    const total = track.children.length;
    const next = (i + total) % total;
    if (zoomed) setZoom(false);
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
  }

  function setOrigin(img, slide, x, y) {
    const r = slide.getBoundingClientRect();
    const px = Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100));
    const py = Math.min(100, Math.max(0, ((y - r.top) / r.height) * 100));
    img.style.transformOrigin = `${px}% ${py}%`;
  }

  function setZoom(on, x, y) {
    if (!track || !stage) return;
    zoomed = on;
    stage.classList.toggle("zoomed", on);
    const slide = track.children[index];
    const img = slide && slide.querySelector("img");
    if (!img) return;
    if (on) {
      const r = slide.getBoundingClientRect();
      setOrigin(
        img,
        slide,
        x ?? r.left + r.width / 2,
        y ?? r.top + r.height / 2,
      );
      img.style.transform = "scale(2.4)";
    } else {
      img.style.transform = "";
      img.style.transformOrigin = "";
    }
    const hint = content.querySelector("#pmHint");
    if (hint) hint.style.opacity = on ? "0" : "";
  }

  /* ---------- Open / close ---------- */
  function open(p) {
    current = p;
    render(p);
    isOpen = true;
    overlay.classList.add("open");
    document.body.classList.add("pm-lock");
    content.scrollTo({ top: 0 });
    if (!pushed) {
      history.pushState({ pm: true }, "");
      pushed = true;
    }
    setTimeout(() => closeBtn.focus({ preventScroll: true }), 50);
  }

  function close(fromPop) {
    if (!isOpen) return;
    isOpen = false;
    setZoom(false);
    overlay.classList.remove("open");
    document.body.classList.remove("pm-lock");
    current = null;
    if (pushed && !fromPop) {
      pushed = false;
      history.back();
    } else {
      pushed = false;
    }
  }

  // Product cards navigate to the dedicated product detail page.
  // The full-screen modal is no longer opened from product cards.

  // Clicks inside the product page
  overlay.addEventListener("click", (e) => {
    if (e.target.closest(".pm-close")) return close();

    const sug = e.target.closest("[data-pm-sug]");
    if (sug) {
      const p = PRODUCTS.find((x) => cartKey(x) === sug.dataset.pmSug);
      if (p) open(p);
      return;
    }

    const dirBtn = e.target.closest("[data-pm-dir]");
    if (dirBtn) return goTo(index + Number(dirBtn.dataset.pmDir));

    const thumb = e.target.closest("[data-pm-thumb]");
    if (thumb) return goTo(Number(thumb.dataset.pmThumb));

    const star = e.target.closest("[data-pm-star]");
    if (star) return setPicked(Number(star.dataset.pmStar));

    if (e.target.closest("[data-pm-submit]")) return submitRating();

    const heart = e.target.closest(".wishlist-heart");
    if (heart) {
      if (current) toggleWishlist(current);
      return;
    }

    const cartBtn = e.target.closest(".btn-add-cart");
    if (cartBtn) {
      if (
        current &&
        !cartBtn.classList.contains("is-disabled") &&
        !cartBtn.classList.contains("is-added")
      )
        addToCart(current);
      return;
    }

    // Tap on the photo -> zoom in / out
    const slide = e.target.closest(".pm-slide");
    if (slide) {
      if (zoomed) setZoom(false);
      else setZoom(true, e.clientX, e.clientY);
    }
  });

  // While zoomed, moving the pointer / finger pans the photo
  function pan(e) {
    if (!zoomed || !track) return;
    const slide = track.children[index];
    const img = slide && slide.querySelector("img");
    if (img) setOrigin(img, slide, e.clientX, e.clientY);
  }
  overlay.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" || e.buttons) pan(e);
  });

  document.addEventListener("keydown", (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") goTo(index + 1);
    else if (e.key === "ArrowLeft") goTo(index - 1);
  });

  // Phone Back button closes the product page instead of leaving the site
  window.addEventListener("popstate", () => {
    if (isOpen) close(true);
  });
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  const list = getFilteredProducts();

  grid.innerHTML = list
    .map(
      (p, i) => `
  <article
    class="product-card${p.inStock === false ? " is-sold-out" : ""} reveal"
    data-product-id="${p.id}"
    data-key="${cartKey(p)}"
    style="transition-delay:${(i % 6) * 60}ms"
  >
    <div class="product-media">
      ${productMediaHTML(p)}
  <button type="button"
    class="wishlist-heart${isWishlisted(p) ? " active" : ""}"
    data-key="${cartKey(p)}"
    aria-label="${isWishlisted(p) ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}"
    aria-pressed="${isWishlisted(p) ? "true" : "false"}">
    <svg viewBox="0 0 24 24"><path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/></svg>
  </button>
</div>
     <div class="product-body">
        <a
  href="product.html?id=${encodeURIComponent(p.id)}"
  class="product-detail-name-link"
>
  <h3 class="product-name">${p.name}</h3>
</a>
        <div class="product-price-row">
          <span class="product-price">${p.price}</span>
          ${p.originalPrice ? `<span class="product-price-original">${p.originalPrice}</span>` : ""}
        </div>
        <div class="product-actions">
${
  p.inStock === false
    ? `<span class="btn-add-cart is-disabled" aria-disabled="true">Sold Out</span>`
    : `<button type="button" class="btn-add-cart${isInCart(cartKey(p)) ? " is-added" : ""}" data-key="${cartKey(p)}">
       ${
         isInCart(cartKey(p))
           ? `Added to Cart`
           : `<svg class="icon" viewBox="0 0 24 24"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg> Add to Cart`
       }
     </button>`
}
</div>
      </div>
    </article>
  `,
    )
    .join("");

  observeReveals();
}

/* Small inline icons reused inside product action buttons */
const ICONS_WA = `<svg class="icon" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.1-.472-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.075-.15-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.075-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.148.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>`;
const ICONS_IG = `<svg class="icon" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 5.838a6.163 6.163 0 1 0 0 12.326 6.163 6.163 0 0 0 0-12.326zm0 10.163a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>`;

/* ---------- STICKY HEADER ---------------------------------------------*/
function initStickyHeader() {
  const header = document.getElementById("siteHeader");
  const onScroll = () =>
    header.classList.toggle("scrolled", window.scrollY > 12);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- MOBILE NAV --------------------------------------------------*/
function initMobileNav() {
  const btn = document.getElementById("hamburgerBtn");
  const nav = document.getElementById("mainNav");

  btn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", isOpen);
  });

  nav.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

/* ---------- SCROLL REVEAL ------------------------------------------------*/
let revealObserver;
function observeReveals() {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
  }
  document
    .querySelectorAll(".reveal:not(.is-visible)")
    .forEach((el) => revealObserver.observe(el));
}

/* ---------- VIEW TOGGLE (grid / list) ---------------------------------*/
/* ---------- VIEW TOGGLE (grid / list) ---------------------------------*/
function setView(view) {
  activeView = view;
  const grid = document.getElementById("productGrid");
  const toggle = document.getElementById("viewToggle");
  grid.classList.toggle("view-list", activeView === "list");
  toggle
    .querySelectorAll(".view-btn")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.view === activeView),
    );
  try {
    localStorage.setItem("leydiluxe-view", activeView);
  } catch (e) {
    /* storage unavailable, ignore */
  }
}

function initViewToggle() {
  const toggle = document.getElementById("viewToggle");

  let savedView = "grid";
  try {
    savedView = localStorage.getItem("leydiluxe-view") || "grid";
  } catch (e) {
    /* storage unavailable, ignore */
  }
  setView(savedView);

  toggle.addEventListener("click", (e) => {
    const btn = e.target.closest(".view-btn");
    if (!btn) return;
    setView(btn.dataset.view);
  });
}
/* ---------- FILTER DRAWER (availability, price, sort) -------------------*/
const STOCK_LABELS = { in: "In stock", out: "Out of stock" };

function activeFilterCount() {
  return (
    activeStock.size +
    (activePriceMin !== null || activePriceMax !== null ? 1 : 0)
  );
}

function updateFilterBadges() {
  const count = activeFilterCount();
  const triggerBadge = document.getElementById("filterTriggerBadge");
  const drawerBadge = document.getElementById("filterCountBadge");
  [triggerBadge, drawerBadge].forEach((el) => {
    el.textContent = count;
    el.hidden = count === 0;
  });
}

function renderActivePills() {
  const wrap = document.getElementById("filterActivePills");
  const pills = [];

  activeStock.forEach((val) => {
    pills.push({
      label: STOCK_LABELS[val],
      onRemove: () => {
        activeStock.delete(val);
        syncDrawerInputs();
        commitFilters();
      },
    });
  });

  if (activePriceMin !== null || activePriceMax !== null) {
    const label = `₹${activePriceMin ?? 0} – ₹${activePriceMax ?? getMaxPrice()}`;
    pills.push({
      label,
      onRemove: () => {
        activePriceMin = null;
        activePriceMax = null;
        syncDrawerInputs();
        commitFilters();
      },
    });
  }

  wrap.innerHTML = pills
    .map(
      (p, i) => `
    <span class="filter-pill" data-pill="${i}">${p.label} <button type="button" aria-label="Remove filter">&times;</button></span>
  `,
    )
    .join("");

  wrap.querySelectorAll(".filter-pill button").forEach((btn, i) => {
    btn.addEventListener("click", () => pills[i].onRemove());
  });
}

function syncDrawerInputs() {
  document.querySelectorAll('input[name="stock"]').forEach((cb) => {
    cb.checked = activeStock.has(cb.value);
  });
  document.getElementById("priceMin").value = activePriceMin ?? "";
  document.getElementById("priceMax").value = activePriceMax ?? "";
}

function updateLiveCount() {
  const count = applyFilters(PRODUCTS).length;
  document.getElementById("filterResultCount").textContent = count;
}

function commitFilters() {
  updateFilterBadges();
  renderActivePills();
  updateLiveCount();
  renderProducts();
}

function initFilterDrawer() {
  const trigger = document.getElementById("filterTrigger");
  const overlay = document.getElementById("filterOverlay");
  const drawer = document.getElementById("filterDrawer");
  const closeBtn = document.getElementById("filterDrawerClose");
  const applyBtn = document.getElementById("filterApplyBtn");
  const clearBtn = document.getElementById("filterClearBtn");
  const priceMinInput = document.getElementById("priceMin");
  const priceMaxInput = document.getElementById("priceMax");
  const sortSelect = document.getElementById("sortSelect");
  const priceHint = document.getElementById("priceHint");

  priceHint.textContent = `The highest price is ₹${getMaxPrice().toFixed(2)}`;

  function openDrawer() {
    overlay.classList.add("open");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    updateLiveCount();
  }
  function closeDrawer() {
    overlay.classList.remove("open");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  trigger.addEventListener("click", openDrawer);
  overlay.addEventListener("click", closeDrawer);
  closeBtn.addEventListener("click", closeDrawer);

  // Collapsible sections
  drawer.querySelectorAll(".filter-section-toggle").forEach((toggle) => {
    const content = document.getElementById(
      `section-${toggle.dataset.section}`,
    );
    toggle.addEventListener("click", () => {
      toggle.classList.toggle("collapsed");
      content.classList.toggle("collapsed");
    });
  });

  // Availability checkboxes
  drawer.querySelectorAll('input[name="stock"]').forEach((cb) => {
    cb.addEventListener("change", () => {
      if (cb.checked) activeStock.add(cb.value);
      else activeStock.delete(cb.value);
      updateLiveCount();
    });
  });

  // Price range
  [priceMinInput, priceMaxInput].forEach((input) => {
    input.addEventListener("input", () => {
      activePriceMin =
        priceMinInput.value === "" ? null : Number(priceMinInput.value);
      activePriceMax =
        priceMaxInput.value === "" ? null : Number(priceMaxInput.value);
      updateLiveCount();
    });
  });

  // Sort
  sortSelect.addEventListener("change", () => {
    activeSort = sortSelect.value;
  });

  applyBtn.addEventListener("click", () => {
    commitFilters();
    closeDrawer();
  });

  clearBtn.addEventListener("click", () => {
    activeStock.clear();
    activePriceMin = null;
    activePriceMax = null;
    activeSort = "new-old";
    sortSelect.value = "new-old";
    syncDrawerInputs();
    commitFilters();
  });
}
/* ---------- SEARCH ------------------------------------------------------*/
function initSearch() {
  const btn = document.getElementById("searchBtn");
  const bar = document.getElementById("searchBar");
  const input = document.getElementById("searchInput");
  const closeBtn = document.getElementById("searchClose");

  function openSearch() {
    bar.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    setTimeout(() => input.focus(), 300);
  }
  function closeSearch() {
    bar.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    input.value = "";
    activeSearchTerm = "";
    renderProducts();
  }

  btn.addEventListener("click", () => {
    bar.classList.contains("open") ? closeSearch() : openSearch();
  });
  closeBtn.addEventListener("click", closeSearch);

  input.addEventListener("input", () => {
    activeSearchTerm = input.value.trim().toLowerCase();
    renderProducts();
  });
}
/* ---------- WISHLIST DRAWER ---------------------------------------------*/
function initWishlist() {
  loadWishlist();
  updateWishlistBadge();

  try {
    wishlistView = localStorage.getItem("leydiluxe-wishlist-view") || "grid";
  } catch (e) {
    wishlistView = "grid";
  }

  const btn = document.getElementById("wishlistBtn");
  const overlay = document.getElementById("wishlistOverlay");
  const drawer = document.getElementById("wishlistDrawer");
  const closeBtn = document.getElementById("wishlistDrawerClose");
  const itemsWrap = document.getElementById("wishlistItems");
  const viewToggle = document.getElementById("wishlistViewToggle");
  viewToggle
    .querySelectorAll(".view-btn")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.view === wishlistView),
    );
  viewToggle.addEventListener("click", (e) => {
    const vBtn = e.target.closest(".view-btn");
    if (!vBtn) return;
    setWishlistView(vBtn.dataset.view);
  });

  function openWishlist() {
    renderWishlist();
    overlay.classList.add("open");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeWishlist() {
    overlay.classList.remove("open");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  btn.addEventListener("click", openWishlist);
  overlay.addEventListener("click", closeWishlist);
  closeBtn.addEventListener("click", closeWishlist);

  const clearBtn = document.getElementById("wishlistClearBtn");
  const clearConfirm = document.getElementById("wishlistClearConfirm");
  const clearCancel = document.getElementById("wishlistClearCancel");
  const clearConfirmBtn = document.getElementById("wishlistClearConfirmBtn");

  clearBtn.addEventListener("click", () => {
    if (getWishlistCount() === 0) return;
    clearConfirm.hidden = false;
  });
  clearCancel.addEventListener("click", () => {
    clearConfirm.hidden = true;
  });
  clearConfirmBtn.addEventListener("click", () => {
    clearWishlist();
    clearConfirm.hidden = true;
  });

  // Heart / Add to Cart clicks inside the wishlist drawer (delegated, list re-renders)
  itemsWrap.addEventListener("click", (e) => {
    const heartBtn = e.target.closest(".wishlist-heart");
    const cartBtnEl = e.target.closest(".btn-add-cart");
    if (heartBtn) {
      const product = wishlist[heartBtn.dataset.key];
      if (product) toggleWishlist(product);
    } else if (
      cartBtnEl &&
      !cartBtnEl.classList.contains("is-disabled") &&
      !cartBtnEl.classList.contains("is-added")
    ) {
      const key = cartBtnEl.dataset.key;
      const product = wishlist[key] || PRODUCTS.find((p) => cartKey(p) === key);
      if (product) addToCart(product);
    }
  });

  // Heart clicks on product cards in the main grid (delegated, grid re-renders on filter/sort)
  document.getElementById("productGrid").addEventListener("click", (e) => {
    const heartBtn = e.target.closest(".wishlist-heart");
    if (!heartBtn) return;
    const key = heartBtn.dataset.key;
    const product = PRODUCTS.find((p) => cartKey(p) === key);
    if (product) toggleWishlist(product);
  });
}
/* ---------- CART / CHECKOUT DRAWERS -------------------------------------*/
function initCart() {
  loadCart();
  updateCartBadge();
  renderCart();

  const cartBtn = document.getElementById("cartBtn");
  const cartOverlay = document.getElementById("cartOverlay");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartClose = document.getElementById("cartDrawerClose");
  const cartItemsWrap = document.getElementById("cartItems");
  const continueBtn = document.getElementById("continueShoppingBtn");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const checkoutOverlay = document.getElementById("checkoutOverlay");
  const checkoutDrawer = document.getElementById("checkoutDrawer");
  const checkoutClose = document.getElementById("checkoutDrawerClose");
  const backToCartBtn = document.getElementById("backToCartBtn");
  const checkoutForm = document.getElementById("checkoutForm");

  function openCart() {
    cartOverlay.classList.add("open");
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeCart() {
    cartOverlay.classList.remove("open");
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function renderCheckoutSummary() {
    document.getElementById("checkoutSummary").textContent =
      `${getCartCount()} item(s) — Total: ₹${getCartTotal().toLocaleString("en-IN")}`;

    const details = document.getElementById("checkoutSummaryDetails");
    details.innerHTML = Object.entries(cart)
      .map(([key, item]) => {
        const p =
          PRODUCTS.find((prod) => cartKey(prod) === key) || item.product;
        const lineTotal = parsePrice(p.price) * item.qty;
        return `
        <div class="checkout-summary-line">
          <span>${p.name} × ${item.qty}</span>
          <span>₹${lineTotal.toLocaleString("en-IN")}</span>
        </div>
      `;
      })
      .join("");
  }

  function openCheckout() {
    if (getCartCount() === 0) return;
    renderCheckoutSummary();
    document.getElementById("checkoutTotal").textContent =
      `₹${getCartTotal().toLocaleString("en-IN")}`;
    closeCart();
    checkoutOverlay.classList.add("open");
    checkoutDrawer.classList.add("open");
    checkoutDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeCheckout() {
    checkoutOverlay.classList.remove("open");
    checkoutDrawer.classList.remove("open");
    checkoutDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  cartBtn.addEventListener("click", openCart);
  cartOverlay.addEventListener("click", closeCart);
  cartClose.addEventListener("click", closeCart);
  continueBtn.addEventListener("click", closeCart);
  checkoutBtn.addEventListener("click", openCheckout);

  const summaryToggle = document.getElementById("checkoutSummaryToggle");
  const summaryDetails = document.getElementById("checkoutSummaryDetails");
  summaryToggle.addEventListener("click", () => {
    summaryToggle.classList.toggle("open");
    summaryDetails.classList.toggle("open");
  });

  checkoutOverlay.addEventListener("click", closeCheckout);
  checkoutClose.addEventListener("click", closeCheckout);
  backToCartBtn.addEventListener("click", () => {
    closeCheckout();
    openCart();
  });

  // Remove controls inside the cart list (event delegation, since list re-renders)
  cartItemsWrap.addEventListener("click", (e) => {
    const line = e.target.closest(".cart-line");
    if (!line) return;
    const key = line.dataset.key;
    if (e.target.closest(".cart-line-remove")) removeFromCart(key);
  });

  // Add-to-cart buttons on product cards (delegated, since the grid re-renders on filter/sort)
  document.getElementById("productGrid").addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-add-cart");
    if (
      !btn ||
      btn.classList.contains("is-disabled") ||
      btn.classList.contains("is-added")
    )
      return;
    const key = btn.dataset.key;
    const product = PRODUCTS.find((p) => cartKey(p) === key);
    if (product) addToCart(product);
  });

  checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(checkoutForm).entries());
    const data = {
      fullName: raw.fullName,
      phone: raw.phone,
      address: raw.address,
      city: raw.city,
      state: raw.state,
      postal: raw.postal,
      country: raw.country,
    };
    const link = buildOrderWhatsappMessage(data);
    window.open(link, "_blank", "noopener");
    cart = {};
    saveCart();
    updateCartBadge();
    renderCart();
    checkoutForm.reset();
    closeCheckout();
  });
}
/* ---------- STATIC CONTACT / FOOTER LINKS ---------------------------------*/
function initStaticContactLinks() {
  const generalMessage = encodeURIComponent(
    "Hi Leydi Luxe! I'd love to know more about your collection.",
  );
  const waLink = `https://wa.me/${CONFIG.whatsappNumber}?text=${generalMessage}`;
  const igLink = buildInstagramLink();

  document.getElementById("contactWhatsapp").href = waLink;
  document.getElementById("contactInstagram").href = igLink;
  document.getElementById("footerWhatsapp").href = waLink;
}
async function loadProductsFromSupabase() {
  const { data, error } = await window.supabaseClient
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load products:", error);
    throw error;
  }

  PRODUCTS = data.map((product) => {
    let image = product.image_url || "";

    const photoPaths =
      Array.isArray(product.image_paths) && product.image_paths.length
        ? product.image_paths
        : product.image_path
          ? [product.image_path]
          : [];

    const images = photoPaths.map(
      (path) =>
        window.supabaseClient.storage.from("product-images").getPublicUrl(path)
          .data.publicUrl,
    );

    if (images.length) image = images[0];

    return {
      id: product.id,
      name: product.name,
      category: product.category,
      code: product.code,
      icon: product.category,
      image,
      images,
      photoCount: images.length,
      loading: "lazy",
      desc: product.description || "",
      price: `₹${Number(product.price).toLocaleString("en-IN")}`,

      originalPrice:
        Number(product.original_price) > Number(product.price)
          ? `₹${Number(product.original_price).toLocaleString("en-IN")}`
          : "",

      discountPercent:
        Number(product.original_price) > Number(product.price)
          ? Math.round(
              ((Number(product.original_price) - Number(product.price)) /
                Number(product.original_price)) *
                100,
            )
          : 0,

      inStock: product.is_sold_out !== true,
    };
  });

  console.log("Products loaded from Supabase:", PRODUCTS.length);
}
/* ---------- INIT --------------------------------------------------------*/
if (document.getElementById("productGrid")) {
  document.addEventListener("DOMContentLoaded", async () => {
    try {
      await loadProductsFromSupabase();

      loadWishlist();
      renderCategories();
      renderFilters();
      renderProducts();
      initProductGallery();
      initProductModal();
      initStickyHeader();
      initMobileNav();
      initStaticContactLinks();
      initViewToggle();
      initFilterDrawer();
      initSearch();
      initCart();
      initWishlist();
      updateFilterBadges();
      updateLiveCount();
      observeReveals();

      document.getElementById("year").textContent = new Date().getFullYear();
    } catch (error) {
      console.error("Website initialization failed:", error);
    }
  });
}
