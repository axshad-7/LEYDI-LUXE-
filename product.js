(() => {
  const client = window.supabaseClient;

  const productDetail = document.getElementById("productDetail");
  const relatedProducts = document.getElementById("relatedProducts");
  const BUCKET_NAME = "product-images";

  // SHARED HEADER, CART, WISHLIST AND CHECKOUT
  const CART_KEY = "leydiluxe-cart";
  const WISHLIST_KEY = "leydiluxe-wishlist";
  const WISHLIST_VIEW_KEY = "leydiluxe-wishlist-view";
  const WHATSAPP_NUMBER = "918714784331";

  let productPageCart = {};
  let productPageWishlist = {};
  let productPageWishlistView = "grid";

  function readProductPageStorage(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}");
    } catch {
      return {};
    }
  }

  function loadProductPageStorage() {
    productPageCart = readProductPageStorage(CART_KEY);
    productPageWishlist = readProductPageStorage(WISHLIST_KEY);

    try {
      productPageWishlistView =
        localStorage.getItem(WISHLIST_VIEW_KEY) || "grid";
    } catch {
      productPageWishlistView = "grid";
    }
  }

  function saveProductPageCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(productPageCart));
  }

  function saveProductPageWishlist() {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(productPageWishlist));
  }

  function productPageKey(product) {
    return product.code
      ? `code:${product.code}`
      : `name:${product.name}|${product.category}|${product.price}`;
  }

  function productPagePrice(value) {
    return Number(String(value || "").replace(/[^\d.]/g, "")) || 0;
  }

  function formatProductPagePrice(value) {
    return `₹${Number(value).toLocaleString("en-IN")}`;
  }

  function getProductPageCartCount() {
    return Object.values(productPageCart).reduce(
      (total, item) => total + (Number(item.qty) || 1),
      0,
    );
  }

  function getProductPageCartTotal() {
    return Object.values(productPageCart).reduce((total, item) => {
      return (
        total + productPagePrice(item.product.price) * (Number(item.qty) || 1)
      );
    }, 0);
  }

  function updateProductPageBadges() {
    const cartCount = getProductPageCartCount();
    const wishlistCount = Object.keys(productPageWishlist).length;

    const cartBadge = document.getElementById("cartBadge");
    const cartCountBadge = document.getElementById("cartCountBadge");
    const wishlistBadge = document.getElementById("wishlistBadge");
    const wishlistCountBadge = document.getElementById("wishlistCountBadge");

    if (cartBadge) {
      cartBadge.textContent = cartCount;
      cartBadge.hidden = cartCount === 0;
    }

    if (cartCountBadge) cartCountBadge.textContent = cartCount;

    if (wishlistBadge) {
      wishlistBadge.textContent = wishlistCount;
      wishlistBadge.hidden = wishlistCount === 0;
    }

    if (wishlistCountBadge) {
      wishlistCountBadge.textContent = wishlistCount;
    }
  }

  function refreshProductPageUI() {
    loadProductPageStorage();
    updateProductPageBadges();
    renderProductPageCart();
    renderProductPageWishlist();
  }

  function closeProductPageDrawers() {
    [
      ["cartOverlay", "cartDrawer"],
      ["wishlistOverlay", "wishlistDrawer"],
      ["checkoutOverlay", "checkoutDrawer"],
    ].forEach(([overlayId, drawerId]) => {
      document.getElementById(overlayId)?.classList.remove("open");

      const drawer = document.getElementById(drawerId);
      drawer?.classList.remove("open");
      drawer?.setAttribute("aria-hidden", "true");
    });

    document.body.style.overflow = "";
  }

  function openProductPageDrawer(overlayId, drawerId) {
    closeProductPageDrawers();

    document.getElementById(overlayId)?.classList.add("open");

    const drawer = document.getElementById(drawerId);
    drawer?.classList.add("open");
    drawer?.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
  }

  function renderProductPageCart() {
    const wrap = document.getElementById("cartItems");
    if (!wrap) return;

    const entries = Object.entries(productPageCart);

    if (entries.length === 0) {
      wrap.innerHTML = `<p class="cart-empty">Your cart is empty.</p>`;
    } else {
      wrap.innerHTML = entries
        .map(([key, item]) => {
          const p = item.product;
          const safeKey = escapeHTML(key);

          return `
            <div class="cart-line" data-key="${safeKey}">
              <div class="cart-line-media">
                ${
                  p.image
                    ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}">`
                    : ""
                }
              </div>

              <div class="cart-line-body">
                <span class="cart-line-category">${escapeHTML(p.category || "")}</span>
                <span class="cart-line-name">${escapeHTML(p.name)}</span>

                <div class="cart-line-price-row">
                  ${
                    p.originalPrice
                      ? `<span class="cart-line-price-original">${escapeHTML(p.originalPrice)}</span>`
                      : ""
                  }
                  <span class="cart-line-price">${escapeHTML(p.price)}</span>
                </div>
              </div>

              <button
                type="button"
                class="cart-line-remove"
                data-remove-key="${safeKey}"
                aria-label="Remove ${escapeHTML(p.name)}"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v6M14 11v6"/>
                </svg>
              </button>
            </div>
          `;
        })
        .join("");
    }

    const subtotal = formatProductPagePrice(getProductPageCartTotal());
    const subtotalElement = document.getElementById("cartSubtotal");

    if (subtotalElement) subtotalElement.textContent = subtotal;

    updateProductPageBadges();
  }

  function renderProductPageWishlist() {
    const wrap = document.getElementById("wishlistItems");
    if (!wrap) return;

    const items = Object.entries(productPageWishlist);

    wrap.classList.toggle("view-list", productPageWishlistView === "list");

    if (items.length === 0) {
      wrap.innerHTML = `
        <div class="wishlist-empty">
          <p>Your wishlist is empty.</p>
          <button type="button" class="btn btn-outline" id="wishlistContinueBtn">
            Continue Shopping
          </button>
        </div>
      `;
      return;
    }

    wrap.innerHTML = items
      .map(([key, p]) => {
        const soldOut = p.inStock === false;
        const inCart = Boolean(productPageCart[key]);
        const safeKey = escapeHTML(key);

        return `
          <article class="product-card${soldOut ? " is-sold-out" : ""} reveal is-visible">
            <div class="product-media">
              ${
                p.image
                  ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy">`
                  : `<div class="product-media-fallback"></div>`
              }

              ${soldOut ? `<span class="sold-out-badge">Sold Out</span>` : ""}

              <button
                type="button"
                class="wishlist-heart active"
                data-wishlist-key="${safeKey}"
                aria-label="Remove ${escapeHTML(p.name)} from wishlist"
                aria-pressed="true"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 20.5s-7-4.35-9.5-9A5.5 5.5 0 0 1 12 6.5a5.5 5.5 0 0 1 9.5 5c-2.5 4.65-9.5 9-9.5 9z"/>
                </svg>
              </button>
            </div>

            <div class="product-body">
              <h3 class="product-name">${escapeHTML(p.name)}</h3>

              <div class="product-price-row">
                ${
                  p.originalPrice
                    ? `<span class="product-price-original">${escapeHTML(p.originalPrice)}</span>`
                    : ""
                }
                <span class="product-price">${escapeHTML(p.price)}</span>
              </div>

              <div class="product-actions">
                ${
                  soldOut
                    ? `<span class="btn-add-cart is-disabled">Sold Out</span>`
                    : `
                      <button
                        type="button"
                        class="btn-add-cart${inCart ? " is-added" : ""}"
                        data-cart-key="${safeKey}"
                        ${inCart ? "disabled" : ""}
                      >
                        ${inCart ? "Added to Cart" : "Add to Cart"}
                      </button>
                    `
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderProductPageCheckout() {
    const summary = document.getElementById("checkoutSummary");
    const details = document.getElementById("checkoutSummaryDetails");
    const total = document.getElementById("checkoutTotal");

    const count = getProductPageCartCount();
    const amount = getProductPageCartTotal();

    if (summary) {
      summary.textContent = `${count} item(s) — Total: ${formatProductPagePrice(amount)}`;
    }

    if (total) total.textContent = formatProductPagePrice(amount);

    if (details) {
      details.innerHTML = Object.values(productPageCart)
        .map((item) => {
          const p = item.product;
          const quantity = Number(item.qty) || 1;
          const lineTotal = productPagePrice(p.price) * quantity;

          return `
            <div class="checkout-summary-line">
              <span>${escapeHTML(p.name)} × ${quantity}</span>
              <span>${formatProductPagePrice(lineTotal)}</span>
            </div>
          `;
        })
        .join("");
    }
  }

  function initProductPageUI() {
    loadProductPageStorage();
    updateProductPageBadges();
    renderProductPageCart();
    renderProductPageWishlist();

    // HEADER: MOBILE MENU
    const hamburger = document.getElementById("hamburgerBtn");
    const nav = document.getElementById("mainNav");

    hamburger?.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", String(isOpen));
    });

    nav?.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        hamburger?.setAttribute("aria-expanded", "false");
      });
    });

    // HEADER: STICKY SCROLL STYLE
    const header = document.getElementById("siteHeader");

    window.addEventListener("scroll", () => {
      header?.classList.toggle("scrolled", window.scrollY > 12);
    });

    // HEADER: SEARCH BAR
    const searchButton = document.getElementById("searchBtn");
    const searchBar = document.getElementById("searchBar");
    const searchInput = document.getElementById("searchInput");
    const searchClose = document.getElementById("searchClose");

    function closeSearchBar() {
      searchBar?.classList.remove("open");
      searchButton?.setAttribute("aria-expanded", "false");
    }

    searchButton?.addEventListener("click", () => {
      const isOpen = searchBar.classList.toggle("open");
      searchButton.setAttribute("aria-expanded", String(isOpen));

      if (isOpen) searchInput?.focus();
    });

    searchClose?.addEventListener("click", closeSearchBar);

    searchInput?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && searchInput.value.trim()) {
        const query = encodeURIComponent(searchInput.value.trim());
        window.location.href = `index.html?search=${query}#products`;
      }
    });

    // WISHLIST DRAWER
    document.getElementById("wishlistBtn")?.addEventListener("click", () => {
      refreshProductPageUI();
      openProductPageDrawer("wishlistOverlay", "wishlistDrawer");
    });

    document
      .getElementById("wishlistOverlay")
      ?.addEventListener("click", closeProductPageDrawers);

    document
      .getElementById("wishlistDrawerClose")
      ?.addEventListener("click", closeProductPageDrawers);

    document
      .getElementById("wishlistViewToggle")
      ?.addEventListener("click", (event) => {
        const button = event.target.closest(".view-btn");
        if (!button) return;

        productPageWishlistView = button.dataset.view;

        localStorage.setItem(WISHLIST_VIEW_KEY, productPageWishlistView);

        document
          .querySelectorAll("#wishlistViewToggle .view-btn")
          .forEach((item) => {
            item.classList.toggle(
              "active",
              item.dataset.view === productPageWishlistView,
            );
          });

        renderProductPageWishlist();
      });

    document
      .getElementById("wishlistClearBtn")
      ?.addEventListener("click", () => {
        if (Object.keys(productPageWishlist).length === 0) return;
        document.getElementById("wishlistClearConfirm").hidden = false;
      });

    document
      .getElementById("wishlistClearCancel")
      ?.addEventListener("click", () => {
        document.getElementById("wishlistClearConfirm").hidden = true;
      });

    document
      .getElementById("wishlistClearConfirmBtn")
      ?.addEventListener("click", () => {
        productPageWishlist = {};
        saveProductPageWishlist();
        document.getElementById("wishlistClearConfirm").hidden = true;
        refreshProductPageUI();
      });

    // CART DRAWER
    document.getElementById("cartBtn")?.addEventListener("click", () => {
      refreshProductPageUI();
      openProductPageDrawer("cartOverlay", "cartDrawer");
    });

    document
      .getElementById("cartOverlay")
      ?.addEventListener("click", closeProductPageDrawers);

    document
      .getElementById("cartDrawerClose")
      ?.addEventListener("click", closeProductPageDrawers);

    document
      .getElementById("continueShoppingBtn")
      ?.addEventListener("click", closeProductPageDrawers);

    // CART ITEM REMOVAL
    document.getElementById("cartItems")?.addEventListener("click", (event) => {
      const button = event.target.closest(".cart-line-remove");
      if (!button) return;

      const key = button.dataset.removeKey;
      delete productPageCart[key];

      saveProductPageCart();
      refreshProductPageUI();
    });

    // CHECKOUT DRAWER
    document.getElementById("checkoutBtn")?.addEventListener("click", () => {
      if (getProductPageCartCount() === 0) return;

      renderProductPageCheckout();
      openProductPageDrawer("checkoutOverlay", "checkoutDrawer");
    });

    document
      .getElementById("checkoutOverlay")
      ?.addEventListener("click", closeProductPageDrawers);

    document
      .getElementById("checkoutDrawerClose")
      ?.addEventListener("click", closeProductPageDrawers);

    document.getElementById("backToCartBtn")?.addEventListener("click", () => {
      refreshProductPageUI();
      openProductPageDrawer("cartOverlay", "cartDrawer");
    });

    const summaryToggle = document.getElementById("checkoutSummaryToggle");
    const summaryDetails = document.getElementById("checkoutSummaryDetails");

    summaryToggle?.addEventListener("click", () => {
      summaryToggle.classList.toggle("open");
      summaryDetails?.classList.toggle("open");
    });

    // WISHLIST ITEM ACTIONS
    document
      .getElementById("wishlistItems")
      ?.addEventListener("click", (event) => {
        const heart = event.target.closest("[data-wishlist-key]");
        const addButton = event.target.closest("[data-cart-key]");

        if (heart) {
          delete productPageWishlist[heart.dataset.wishlistKey];
          saveProductPageWishlist();
          refreshProductPageUI();
        }

        if (addButton) {
          const key = addButton.dataset.cartKey;
          const product = productPageWishlist[key];

          if (product && !productPageCart[key]) {
            productPageCart[key] = { product, qty: 1 };
            saveProductPageCart();
            refreshProductPageUI();
          }
        }

        if (event.target.closest("#wishlistContinueBtn")) {
          closeProductPageDrawers();
          window.location.href = "index.html#products";
        }
      });

    // CHECKOUT FORM: SEND ORDER TO WHATSAPP
    document
      .getElementById("checkoutForm")
      ?.addEventListener("submit", (event) => {
        event.preventDefault();

        if (getProductPageCartCount() === 0) return;

        const form = event.currentTarget;
        const raw = Object.fromEntries(new FormData(form).entries());

        const lines = [
          "Hi Leydi Luxe! I'd like to place an order.",
          "",
          "Order:",
          ...Object.values(productPageCart).map((item) => {
            const p = item.product;
            const quantity = Number(item.qty) || 1;
            return `- ${p.name} x${quantity}, ${p.price}`;
          }),
          "",
          `Total: ${formatProductPagePrice(getProductPageCartTotal())}`,
          "",
          "Customer Details:",
          `Name: ${raw.fullName}`,
          `Phone: ${raw.phone}`,
          `Address: ${raw.address}`,
          `City: ${raw.city}`,
          `District: ${raw.district}`,
          `State: ${raw.state}`,
          `Postal Code: ${raw.postal}`,
          `Country: ${raw.country}`,
          "",
          "Could you please confirm this order?",
        ];

        const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;

        window.open(whatsappURL, "_blank", "noopener");

        productPageCart = {};
        saveProductPageCart();
        form.reset();
        closeProductPageDrawers();
        refreshProductPageUI();
      });
  }
  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[character],
    );
  }

  function getImageURL(path) {
    if (!path) return "";

    return client.storage.from(BUCKET_NAME).getPublicUrl(path).data.publicUrl;
  }

  async function loadProduct() {
    if (!client) {
      productDetail.innerHTML = "<p>Supabase connection not found.</p>";
      return;
    }

    const productId = new URLSearchParams(window.location.search).get("id");

    if (!productId) {
      productDetail.innerHTML = "<p>Product not found.</p>";
      return;
    }

    const { data: product, error } = await client
      .from("products")
      .select("*")
      .eq("id", productId)
      .eq("is_active", true)
      .single();

    if (error || !product) {
      productDetail.innerHTML = "<p>Could not find this product.</p>";
      return;
    }

    const { data: gallery, error: galleryError } = await client
      .from("product_images")
      .select("image_path, sort_order")
      .eq("product_id", product.id)
      .order("sort_order", { ascending: true });

    if (galleryError) {
      console.error("Could not load gallery images:", galleryError);
    }

    const imagePaths = [
      product.image_path,
      ...(gallery || []).map((image) => image.image_path),
    ].filter(Boolean);

    const images = [...new Set(imagePaths)].map(getImageURL);

    if (images.length === 0 && product.image_url) {
      images.push(product.image_url);
    }

    renderProduct(product, images);
    loadRelatedProducts(product);
  }

  function renderProduct(product, images) {
    const price = Number(product.price).toLocaleString("en-IN");

    const originalPrice = product.original_price
      ? `<span class="product-detail-original-price">₹${Number(product.original_price).toLocaleString("en-IN")}</span>`
      : "";

    const imageMarkup = images.length
      ? `<img id="productMainImage" src="${escapeHTML(images[0])}" alt="${escapeHTML(product.name)}" />`
      : `<p class="product-loading">No product image available.</p>`;

    const thumbnails = images
      .map(
        (image, index) => `
      <button
        type="button"
        class="product-gallery-thumbnail ${index === 0 ? "active" : ""}"
        data-image-index="${index}"
        aria-label="View image ${index + 1}"
      >
        <img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)} image ${index + 1}" />
      </button>
    `,
      )
      .join("");

    productDetail.innerHTML = `
      <div class="product-detail-layout">

        <div class="product-gallery">
        <div class="product-main-image">
  ${imageMarkup}

  <button
    type="button"
    id="detailWishlist"
    class="detail-wishlist"
    aria-label="Add to wishlist"
    aria-pressed="false"
  >
    ♡
  </button>
</div>

          <div class="product-gallery-thumbnails">
            ${thumbnails}
          </div>
        </div>

        <div class="product-information">
          <p>${escapeHTML(product.category || "")}</p>

          <h1 class="product-detail-name">
            ${escapeHTML(product.name)}
          </h1>

          <p class="product-detail-price">
            ₹${price}
            ${originalPrice}
          </p>

          <div class="product-detail-description">
            ${escapeHTML(product.description || "Contact us for more product details.")}
          </div>

          
<p class="product-detail-stock">
  ${product.is_sold_out ? "Sold Out" : "Available"}
</p>

<div class="product-detail-actions">
  <button
    type="button"
    id="detailAddToCart"
    class="detail-add-cart"
    ${product.is_sold_out ? "disabled" : ""}
  >
    Add to Cart
  </button>

  <button
    type="button"
    id="detailBuyNow"
    class="detail-buy-now"
    ${product.is_sold_out ? "disabled" : ""}
  >
    Buy Now
  </button>
</div>

        </div>

      </div>
    `;

    let currentIndex = 0;

    const mainImage = document.getElementById("productMainImage");
    const thumbnailButtons = productDetail.querySelectorAll(
      ".product-gallery-thumbnail",
    );

    function showImage(index) {
      if (!mainImage || images.length === 0) return;

      currentIndex = (index + images.length) % images.length;
      mainImage.src = images[currentIndex];

      thumbnailButtons.forEach((button, buttonIndex) => {
        button.classList.toggle("active", buttonIndex === currentIndex);
      });
    }

    thumbnailButtons.forEach((button) => {
      button.addEventListener("click", () => {
        showImage(Number(button.dataset.imageIndex));
      });
    });

    // TOUCH SWIPE
    let touchStartX = 0;

    const mainImageContainer = productDetail.querySelector(
      ".product-main-image",
    );

    mainImageContainer?.addEventListener(
      "touchstart",
      (event) => {
        touchStartX = event.changedTouches[0].screenX;
      },
      { passive: true },
    );

    mainImageContainer?.addEventListener(
      "touchend",
      (event) => {
        const touchEndX = event.changedTouches[0].screenX;
        const difference = touchEndX - touchStartX;

        if (Math.abs(difference) < 40) return;

        showImage(currentIndex + (difference < 0 ? 1 : -1));
      },
      { passive: true },
    );

    // PRODUCT ACTIONS: CART, WISHLIST AND BUY NOW

    const detailProduct = {
      id: product.id,
      name: product.name,
      category: product.category,
      code: product.code,
      price: `₹${Number(product.price).toLocaleString("en-IN")}`,
      originalPrice: product.original_price
        ? `₹${Number(product.original_price).toLocaleString("en-IN")}`
        : "",
      image: images[0] || product.image_url || "",
      desc: product.description || "",
      inStock: product.is_sold_out !== true,
    };

    function getDetailKey(p) {
      return p.code
        ? `code:${p.code}`
        : `name:${p.name}|${p.category}|${p.price}`;
    }

    const productKey = getDetailKey(detailProduct);

    function readStoredData(storageKey) {
      try {
        return JSON.parse(localStorage.getItem(storageKey) || "{}");
      } catch {
        return {};
      }
    }

    const addCartButton = document.getElementById("detailAddToCart");
    const buyNowButton = document.getElementById("detailBuyNow");
    const wishlistButton = document.getElementById("detailWishlist");
    // MOBILE STICKY PURCHASE BAR
    const stickyPurchaseBar = document.createElement("div");
    stickyPurchaseBar.className = "sticky-purchase-bar";
    stickyPurchaseBar.innerHTML = `
  <button type="button" class="detail-add-cart sticky-add-cart">
    Add to Cart
  </button>
  <button type="button" class="detail-buy-now sticky-buy-now">
    Buy Now
  </button>
`;

    document.body.appendChild(stickyPurchaseBar);

    function updateDetailCartButton() {
      const storedCart = readStoredData("leydiluxe-cart");
      const alreadyAdded = Boolean(storedCart[productKey]);

      addCartButton.textContent = alreadyAdded
        ? "Added to Cart"
        : "Add to Cart";

      addCartButton.classList.toggle("is-added", alreadyAdded);
    }

    function updateDetailWishlistButton() {
      const storedWishlist = readStoredData("leydiluxe-wishlist");
      const isSaved = Boolean(storedWishlist[productKey]);

      wishlistButton.textContent = isSaved ? "♥" : "♡";
      wishlistButton.classList.toggle("active", isSaved);
      wishlistButton.setAttribute("aria-pressed", String(isSaved));
      wishlistButton.setAttribute(
        "aria-label",
        isSaved ? "Remove from wishlist" : "Add to wishlist",
      );
    }

    addCartButton?.addEventListener("click", () => {
      loadProductPageStorage();

      if (!productPageCart[productKey]) {
        productPageCart[productKey] = {
          product: detailProduct,
          qty: 1,
        };

        saveProductPageCart();
      }

      updateDetailCartButton();
      refreshProductPageUI();
    });

    wishlistButton?.addEventListener("click", () => {
      loadProductPageStorage();

      if (productPageWishlist[productKey]) {
        delete productPageWishlist[productKey];
      } else {
        productPageWishlist[productKey] = detailProduct;
      }

      saveProductPageWishlist();

      updateDetailWishlistButton();
      refreshProductPageUI();
    });

    const buyNowModal = document.getElementById("buyNowModal");
    const buyNowForm = document.getElementById("buyNowForm");
    const closeBuyNow = document.getElementById("closeBuyNow");

    buyNowButton?.addEventListener("click", () => {
      if (buyNowModal) buyNowModal.hidden = false;
    });
    // STICKY PURCHASE BUTTON ACTIONS
    stickyPurchaseBar
      .querySelector(".sticky-add-cart")
      .addEventListener("click", () => {
        addCartButton?.click();
      });

    stickyPurchaseBar
      .querySelector(".sticky-buy-now")
      .addEventListener("click", () => {
        buyNowButton?.click();
      });

    closeBuyNow?.addEventListener("click", () => {
      buyNowModal.hidden = true;
    });

    buyNowModal?.addEventListener("click", (event) => {
      if (event.target === buyNowModal) {
        buyNowModal.hidden = true;
      }
    });

    buyNowForm?.addEventListener("submit", (event) => {
      event.preventDefault();

      const raw = Object.fromEntries(new FormData(buyNowForm).entries());

      const details = {
        fullName: raw.fullName,
        phone: raw.phone,
        address: raw.address,
        city: raw.city,
        district: raw.district,
        state: raw.state,
        postal: raw.postal,
        country: raw.country,
      };

      const lines = [
        "Hi Leydi Luxe! I'd like to place an order.",
        "",
        "Order:",
        `- ${detailProduct.name} (${detailProduct.category}) x1, ₹${Number(product.price).toLocaleString("en-IN")}${detailProduct.code ? ` [${detailProduct.code}]` : ""}`,
        "",
        `Total: ₹${Number(product.price).toLocaleString("en-IN")}`,
        "",
        "Customer Details:",
        `Name: ${details.fullName}`,
        `Phone: ${details.phone}`,
        `Address: ${details.address}`,
        `City: ${details.city}`,
        `District: ${details.district}`,
        `State: ${details.state}`,
        `Postal Code: ${details.postal}`,
        `Country: ${details.country}`,
        "",
        "Could you please confirm this order?",
      ];

      const whatsappURL = `https://wa.me/918714784331?text=${encodeURIComponent(lines.join("\n"))}`;

      window.open(whatsappURL, "_blank", "noopener");
      buyNowForm.reset();
      buyNowModal.hidden = true;
    });

    updateDetailCartButton();
    updateDetailWishlistButton();
  }

  async function loadRelatedProducts(currentProduct) {
    const { data, error } = await client
      .from("products")
      .select("id, name, price, image_path, image_url")
      .eq("category", currentProduct.category)
      .eq("is_active", true)
      .neq("id", currentProduct.id)
      .limit(10);

    if (error || !data || data.length === 0) {
      relatedProducts.innerHTML = "<p>No related products available.</p>";
      return;
    }

    relatedProducts.innerHTML = data
      .map((product) => {
        const image = product.image_path
          ? getImageURL(product.image_path)
          : product.image_url || "";

        return `
        <a
          href="product.html?id=${encodeURIComponent(product.id)}"
          class="related-product-card"
        >
          ${
            image
              ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)}" loading="lazy" />`
              : `<div class="product-no-image">No Image</div>`
          }
          <h3>${escapeHTML(product.name)}</h3>
          <p>₹${Number(product.price).toLocaleString("en-IN")}</p>
        </a>
      `;
      })
      .join("");
  }

  initProductPageUI();
  loadProduct();
})();
