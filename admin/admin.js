(() => {
  const client = window.supabaseClient;

  // AUTHENTICATION ELEMENTS
  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const loginForm = document.getElementById("loginForm");
  const loginMessage = document.getElementById("loginMessage");
  const loginButton = document.getElementById("loginButton");
  const logoutButton = document.getElementById("logoutButton");
  const adminRole = document.getElementById("adminRole");
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");

  // PRODUCT ELEMENTS
  const addProductButton = document.getElementById("addProductButton");
  const productList = document.getElementById("productList");
  const productMessage = document.getElementById("productMessage");

  const BUCKET_NAME = "product-images";
  const MAX_PRODUCT_IMAGES = 5;

  // Returns every photo path of a product (supports old single-image products)
  function getProductImagePaths(product) {
    if (Array.isArray(product?.image_paths) && product.image_paths.length) {
      return product.image_paths;
    }
    return product?.image_path ? [product.image_path] : [];
  }

  let editingProductId = null;
  let selectedCategory = "All Pieces";

  // ESCAPE DATABASE TEXT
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

  function showProductMessage(message) {
    productMessage.textContent = message;
  }

  /* =========================================
   RATINGS (customer star ratings)
========================================= */

  function ratingStars(n) {
    return "\u2605".repeat(n) + "\u2606".repeat(5 - n);
  }

  function showRatingMessage(message) {
    const el = document.getElementById("ratingMessage");
    if (el) el.textContent = message || "";
  }

  async function loadRatings() {
    const summaryEl = document.getElementById("ratingSummary");
    const listEl = document.getElementById("ratingList");
    if (!summaryEl || !listEl) return;

    listEl.innerHTML = "<p>Loading ratings...</p>";
    summaryEl.innerHTML = "";
    showRatingMessage("");

    const [reviewsRes, productsRes] = await Promise.all([
      client
        .from("reviews")
        .select("id, product_id, rating, comment, is_approved, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      client.from("products").select("id, name"),
    ]);

    if (reviewsRes.error) {
      listEl.innerHTML = "<p>Could not load ratings.</p>";
      showRatingMessage("Ratings error: " + reviewsRes.error.message);
      return;
    }

    const names = {};
    (productsRes.data || []).forEach((p) => {
      names[String(p.id)] = p.name;
    });

    const all = reviewsRes.data || [];

    if (!all.length) {
      listEl.innerHTML = "<p>No ratings yet.</p>";
      return;
    }

    // Average per product (visible ratings only - same as the website)
    const groups = {};
    all
      .filter((r) => r.is_approved)
      .forEach((r) => {
        const g = (groups[r.product_id] ||= { count: 0, sum: 0 });
        g.count += 1;
        g.sum += r.rating;
      });

    const rows = Object.entries(groups).sort((a, b) => b[1].count - a[1].count);

    summaryEl.innerHTML = rows.length
      ? rows
          .map(([pid, g]) => {
            const avg = g.sum / g.count;
            return `
        <div class="rating-row">
          <div>
            <strong>${escapeHTML(names[pid] || "Deleted product")}</strong>
            <div class="rating-meta">${g.count} rating${g.count > 1 ? "s" : ""}</div>
          </div>
          <div class="rating-avg">
            <span class="rating-stars">${ratingStars(Math.round(avg))}</span>
            <strong>${avg.toFixed(1)}</strong>
          </div>
        </div>`;
          })
          .join("")
      : "<p>No visible ratings.</p>";

    listEl.innerHTML = all
      .slice(0, 100)
      .map((r) => {
        const date = new Date(r.created_at).toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
        return `
        <div class="rating-row">
          <div class="rating-main">
            <strong>${escapeHTML(names[r.product_id] || "Deleted product")}</strong>
            <div>
              <span class="rating-stars">${ratingStars(r.rating)}</span>
              <span class="rating-badge ${r.is_approved ? "visible" : "hidden"}">${r.is_approved ? "Visible" : "Hidden"}</span>
            </div>
            <div class="rating-meta">${escapeHTML(date)}</div>
            ${r.comment ? `<div class="rating-comment">${escapeHTML(r.comment)}</div>` : ""}
          </div>
          <div class="rating-actions">
            <button type="button" class="rating-btn" data-rating-action="toggle" data-id="${escapeHTML(r.id)}" data-visible="${r.is_approved}">${r.is_approved ? "Hide" : "Show"}</button>
            <button type="button" class="rating-btn danger" data-rating-action="delete" data-id="${escapeHTML(r.id)}">Delete</button>
          </div>
        </div>`;
      })
      .join("");
  }

  document.getElementById("ratingList")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-rating-action]");
    if (!btn) return;

    const id = btn.dataset.id;
    const action = btn.dataset.ratingAction;
    const notAllowed =
      "Not allowed. Run the admin ratings SQL in Supabase first (supabase-reviews-admin).";

    btn.disabled = true;
    showRatingMessage("");

    if (action === "delete") {
      if (!confirm("Delete this rating permanently?")) {
        btn.disabled = false;
        return;
      }
      const { data, error } = await client
        .from("reviews")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) showRatingMessage("Delete failed: " + error.message);
      else if (!data || !data.length) showRatingMessage(notAllowed);
    } else {
      const makeVisible = btn.dataset.visible !== "true";
      const { data, error } = await client
        .from("reviews")
        .update({ is_approved: makeVisible })
        .eq("id", id)
        .select("id");
      if (error) showRatingMessage("Update failed: " + error.message);
      else if (!data || !data.length) showRatingMessage(notAllowed);
    }

    const msg = document.getElementById("ratingMessage")?.textContent;
    await loadRatings();
    if (msg) showRatingMessage(msg);
  });

  document
    .getElementById("refreshRatingsButton")
    ?.addEventListener("click", loadRatings);

  // CHECK ADMIN ACCESS
  async function checkAdminAccess(user) {
    const { data, error } = await client
      .from("team_members")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      await client.auth.signOut();
      throw new Error("You are not authorized to access this dashboard.");
    }

    loginSection.hidden = true;
    dashboardSection.hidden = false;

    adminRole.textContent = "Account role: " + data.role;

    await loadProducts();
    await loadRatings();
  }

  // PASSWORD RECOVERY
  forgotPasswordLink.addEventListener("click", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    if (!email) {
      loginMessage.textContent = "Please enter your email address first.";
      return;
    }

    loginMessage.textContent = "Sending recovery email...";

    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: "https://axshad-7.github.io/LEYDI-LUXE-/admin/reset-password.html",
      });

      if (error) throw error;

      loginMessage.textContent =
        "Password recovery email sent. Check your inbox.";
    } catch (error) {
      loginMessage.textContent = error.message;
    }
  });

  function showLogin() {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
  }

  // LOGIN
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!client) {
      loginMessage.textContent = "Supabase connection not found.";
      return;
    }

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      await checkAdminAccess(data.user);
    } catch (error) {
      loginMessage.textContent = error.message;
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  });

  // LOGOUT
  logoutButton.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    showLogin();
  });

  // LOAD PRODUCTS FROM SUPABASE

  async function loadProducts() {
    productList.innerHTML = "<p>Loading products...</p>";
    showProductMessage("");

    const { data, error } = await client
      .from("products")
      .select(
        "id, code, name, description, price, category, stock_quantity, image_path, image_paths, image_url, is_active, is_sold_out",
      )
      .order("created_at", { ascending: false });

    if (error) {
      productList.innerHTML = "";
      showProductMessage("Could not load products: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      productList.innerHTML = "<p>No products found.</p>";
      return;
    }

    const filteredProducts =
      selectedCategory === "All Pieces"
        ? data
        : data.filter(
            (product) =>
              product.category?.toLowerCase() ===
              selectedCategory.toLowerCase(),
          );

    if (filteredProducts.length === 0) {
      productList.innerHTML = "<p>No products in this category.</p>";
      return;
    }

    productList.innerHTML = filteredProducts
      .map((product) => {
        let imageURL = "";

        const photoPaths = getProductImagePaths(product);
        const photoCount = photoPaths.length;

        if (photoPaths.length) {
          const { data: imageData } = client.storage
            .from(BUCKET_NAME)
            .getPublicUrl(photoPaths[0]);

          imageURL = imageData.publicUrl;
        } else if (product.image_url) {
          imageURL = product.image_url;
        }

        const imageHTML = imageURL
          ? `
          <img
            src="${escapeHTML(imageURL)}"
            alt="${escapeHTML(product.name)}"
            loading="lazy"
            onerror="this.hidden=true; this.nextElementSibling.hidden=false;"
          />
          <div class="product-no-image" hidden>
            Image unavailable
          </div>
        `
          : `
          <div class="product-no-image">
            No Image
          </div>
        `;

        return `
        <article class="product-card admin-product-card">

          <div class="product-media admin-product-media">
            ${imageHTML}
          </div>

          <div class="product-body admin-product-body">

            <h3 class="product-name">
              ${escapeHTML(product.name)}
            </h3>

            <p>Code: ${escapeHTML(product.code || "")}</p>
            <p>Category: ${escapeHTML(product.category || "")}</p>

            <p class="product-price">
              ₹${Number(product.price).toLocaleString("en-IN")}
            </p>

            <p>Stock: ${escapeHTML(product.stock_quantity ?? 0)}</p>
            <p class="photo-count">Photos: ${photoCount}/${MAX_PRODUCT_IMAGES}</p>
           <div class="product-card-actions">

<button
  type="button"
  class="sold-out-toggle-button ${
    product.is_sold_out ? "is-sold-out" : "is-available"
  }"
  data-sold-out-id="${escapeHTML(product.id)}"
  data-sold-out-status="${product.is_sold_out ? "true" : "false"}"
>
  ${product.is_sold_out ? "Available" : "Sold Out"}
</button>

  <button
    type="button"
    class="edit-product-button"
    data-edit-id="${escapeHTML(product.id)}"
  >
    Edit
  </button>

  <button
    type="button"
    class="delete-product-button"
    data-delete-id="${escapeHTML(product.id)}"
  >
    Delete
  </button>

</div>

          </div>
        </article>
      `;
      })
      .join("");
  }

  // SHOW ADD OR EDIT FORM
  function showProductForm(product = null) {
    const existingForm = document.getElementById("productFormContainer");

    if (existingForm) {
      existingForm.remove();
    }

    editingProductId = product ? product.id : null;
    document.querySelector(".product-toolbar").style.display = "none";

    const formContainer = document.createElement("div");
    formContainer.id = "productFormContainer";

    formContainer.innerHTML = `
      <form id="productForm" class="product-form">

        <h2>${product ? "Edit Product" : "Add New Product"}</h2>

        <label for="productName">Product Name</label>
        <input
          type="text"
          id="productName"
          required
          value="${escapeHTML(product?.name || "")}"
          placeholder="Enter product name"
        />

        <label for="productCode">Product Code</label>
        <input
          type="text"
          id="productCode"
          required
          value="${escapeHTML(product?.code || "")}"
          placeholder="Example: N060"
        />

      <label for="productCategory">Category</label>
<select id="productCategory" required>
  <option value="" disabled ${
    !product?.category ? "selected" : ""
  }>Select a category</option>

  <option value="Neckpiece" ${
    product?.category === "Neckpiece" ? "selected" : ""
  }>Neckpiece</option>

  <option value="Ring" ${
    product?.category === "Ring" ? "selected" : ""
  }>Ring</option>

  <option value="Bracelet" ${
    product?.category === "Bracelet" ? "selected" : ""
  }>Bracelet</option>

  <option value="Earrings" ${
    product?.category === "Earrings" ? "selected" : ""
  }>Earrings</option>

  <option value="Bangle" ${
    product?.category === "Bangle" ? "selected" : ""
  }>Bangle</option>

  <option value="Anklet" ${
    product?.category === "Anklet" ? "selected" : ""
  }>Anklet</option>
</select>

        <label for="productDescription">Description</label>
        <textarea
          id="productDescription"
          placeholder="Enter product description"
        >${escapeHTML(product?.description || "")}</textarea>

        <label for="productPrice">Selling Price (₹)</label>
<input
  type="number"
  id="productPrice"
  min="0"
  step="0.01"
  required
  value="${product ? escapeHTML(product.price) : ""}"
  placeholder="Enter selling price"
/>

<label for="productOriginalPrice">Original Price (₹)</label>
<input
  type="number"
  id="productOriginalPrice"
  min="0"
  step="0.01"
  value="${product?.original_price ?? ""}"
  placeholder="Enter original price"
/>

        <label for="productStock">Stock Quantity</label>
        <input
          type="number"
          id="productStock"
          min="0"
          step="1"
          required
          value="${product ? escapeHTML(product.stock_quantity) : "0"}"
        />

        <label for="productImage">Product Images (max ${MAX_PRODUCT_IMAGES})</label>
        <input
          type="file"
          id="productImage"
          accept="image/jpeg,image/png,image/webp"
          multiple
        />
        <p id="productImageCount">
          ${
            getProductImagePaths(product).length
              ? `Current photos: ${getProductImagePaths(product).length}/${MAX_PRODUCT_IMAGES}. Leave empty to keep them, or select new photos to replace all.`
              : `No photos yet. You can add up to ${MAX_PRODUCT_IMAGES}.`
          }
        </p>

    
       <div class="product-form-actions">
<button type="submit" id="saveProductButton" class="save-product-button">
    ${product ? "Update Product" : "Save Product"}
</button>

  ${
    !product
      ? `<button type="button" id="clearProductFormButton">
          Clear Form
        </button>`
      : ""
  }

  <button type="button" id="cancelProductButton">
    Cancel
  </button>
  
</div>

        <p id="formMessage" class="message"></p>
      </form>
    `;

    productList.parentNode.insertBefore(formContainer, productList);

    addProductButton.textContent = "Close Form";

    document
      .getElementById("cancelProductButton")
      .addEventListener("click", () => {
        closeProductForm();
      });

    // CLEAR FORM BUTTON
    const clearProductFormButton = document.getElementById(
      "clearProductFormButton",
    );

    clearProductFormButton?.addEventListener("click", () => {
      document.getElementById("productForm").reset();
      document.getElementById("formMessage").textContent = "";
    });

    document
      .getElementById("productForm")
      .addEventListener("submit", (event) => {
        saveProduct(event, product);
      });

    formContainer.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function closeProductForm() {
    const formContainer = document.getElementById("productFormContainer");

    if (formContainer) formContainer.remove();
    document.querySelector(".product-toolbar").style.display = "flex";

    editingProductId = null;
    addProductButton.textContent = "+ Add Product";
  }

  // VALIDATE AND UPLOAD IMAGE
  async function uploadProductImage(imageFile) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(imageFile.type)) {
      throw new Error("Only JPG, PNG and WEBP images are allowed.");
    }

    if (imageFile.size > 5 * 1024 * 1024) {
      throw new Error("Image must be smaller than 5 MB.");
    }

    const extension = imageFile.name.split(".").pop().toLowerCase();
    const fileName = `${crypto.randomUUID()}.${extension}`;

    const { error } = await client.storage
      .from(BUCKET_NAME)
      .upload(fileName, imageFile, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    return fileName;
  }

  // SAVE OR UPDATE PRODUCT
  async function saveProduct(event, existingProduct) {
    event.preventDefault();

    const saveButton = document.getElementById("saveProductButton");
    const formMessage = document.getElementById("formMessage");

    saveButton.disabled = true;
    saveButton.textContent = existingProduct ? "Updating..." : "Saving...";

    let uploadedImagePaths = [];

    try {
      const name = document.getElementById("productName").value.trim();
      const code = document.getElementById("productCode").value.trim();
      const category = document.getElementById("productCategory").value.trim();
      const description = document
        .getElementById("productDescription")
        .value.trim();
      const price = Number(document.getElementById("productPrice").value);
      const originalPriceInput = document
        .getElementById("productOriginalPrice")
        .value.trim();

      const originalPrice =
        originalPriceInput === "" ? null : Number(originalPriceInput);
      const stock = Number(document.getElementById("productStock").value);
      const imageFiles = Array.from(
        document.getElementById("productImage").files,
      );
      const isActive = true;
      if (imageFiles.length > MAX_PRODUCT_IMAGES) {
        throw new Error(
          `You can upload a maximum of ${MAX_PRODUCT_IMAGES} photos.`,
        );
      }
      if (!name || !code || !category) {
        throw new Error("Please complete all required fields.");
      }

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid product price.");
      }
      if (
        originalPrice !== null &&
        (!Number.isFinite(originalPrice) || originalPrice < price)
      ) {
        throw new Error(
          "Original price must be valid and equal to or higher than the selling price.",
        );
      }
      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error("Enter a valid stock quantity.");
      }

      // UPLOAD A NEW IMAGE IF SELECTED
      for (const file of imageFiles) {
        uploadedImagePaths.push(await uploadProductImage(file));
      }

      const productData = {
        name,
        code,
        category,
        description,
        price,
        original_price: originalPrice,
        stock_quantity: stock,
        is_active: isActive,
      };

      if (uploadedImagePaths.length) {
        productData.image_paths = uploadedImagePaths;
        productData.image_path = uploadedImagePaths[0];
      }

      if (existingProduct) {
        // UPDATE EXISTING PRODUCT
        const { error } = await client
          .from("products")
          .update(productData)
          .eq("id", existingProduct.id);

        if (error) throw error;

        // REMOVE OLD IMAGE ONLY AFTER SUCCESSFUL UPDATE
        const oldPaths = getProductImagePaths(existingProduct);
        if (uploadedImagePaths.length && oldPaths.length) {
          const { error: imageError } = await client.storage
            .from(BUCKET_NAME)
            .remove(oldPaths);

          if (imageError) {
            showProductMessage(
              "Product updated, but the previous image could not be removed.",
            );
          }
        }

        showProductMessage("Product updated successfully.");
      } else {
        // INSERT NEW PRODUCT
        productData.image_paths = uploadedImagePaths;
        productData.image_path = uploadedImagePaths[0] || null;

        const { error } = await client.from("products").insert(productData);

        if (error) throw error;

        showProductMessage("Product added successfully.");
      }

      closeProductForm();
      await loadProducts();

      showProductMessage(
        existingProduct
          ? "Product updated successfully."
          : "Product added successfully.",
      );
    } catch (error) {
      // CLEAN UP NEW IMAGE IF DATABASE OPERATION FAILED
      if (uploadedImagePaths.length) {
        await client.storage.from(BUCKET_NAME).remove(uploadedImagePaths);
      }

      formMessage.textContent = error.message;
    } finally {
      const button = document.getElementById("saveProductButton");

      if (button) {
        button.disabled = false;
        button.textContent = existingProduct
          ? "Update Product"
          : "Save Product";
      }
    }
  }

  // EDIT AND DELETE PRODUCT ACTIONS
  productList.addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-edit-id]");
    const deleteButton = event.target.closest("[data-delete-id]");
    const soldOutButton = event.target.closest("[data-sold-out-id]");
    // UPDATE SOLD OUT STATUS
    if (soldOutButton) {
      const productId = soldOutButton.dataset.soldOutId;
      const currentStatus = soldOutButton.dataset.soldOutStatus === "true";

      const newStatus = !currentStatus;

      soldOutButton.disabled = true;

      const { error } = await client
        .from("products")
        .update({ is_sold_out: newStatus })
        .eq("id", productId);

      if (error) {
        showProductMessage("Could not update product status: " + error.message);
        soldOutButton.disabled = false;
        return;
      }

      await loadProducts();

      showProductMessage(
        newStatus
          ? "Product marked as Sold Out."
          : "Product marked as Available.",
      );

      return;
    }

    // EDIT PRODUCT
    if (editButton) {
      const productId = editButton.dataset.editId;

      const { data, error } = await client
        .from("products")
        .select(
          "id, code, name, description, price, original_price, category, stock_quantity, image_path, image_paths, is_active",
        )
        .eq("id", productId)
        .single();

      if (error) {
        showProductMessage("Could not open product: " + error.message);
        return;
      }

      showProductForm(data);
      return;
    }

    // DELETE PRODUCT
    if (deleteButton) {
      const productId = deleteButton.dataset.deleteId;

      if (!confirm("Are you sure you want to delete this product?")) {
        return;
      }

      deleteButton.disabled = true;
      deleteButton.textContent = "Deleting...";

      const { data: product, error: fetchError } = await client
        .from("products")
        .select("image_path, image_paths")
        .eq("id", productId)
        .single();

      if (fetchError) {
        showProductMessage(fetchError.message);
        await loadProducts();
        return;
      }

      const { error: deleteError } = await client
        .from("products")
        .delete()
        .eq("id", productId);

      if (deleteError) {
        showProductMessage(deleteError.message);
        await loadProducts();
        return;
      }

      let message = "Product deleted successfully.";

      const deletePaths = getProductImagePaths(product);
      if (deletePaths.length) {
        const { error: storageError } = await client.storage
          .from(BUCKET_NAME)
          .remove(deletePaths);

        if (storageError) {
          message =
            "Product deleted, but its image could not be removed: " +
            storageError.message;
        }
      }

      await loadProducts();
      showProductMessage(message);
    }
  });

  // ADD PRODUCT BUTTON
  // CATEGORY FILTER
  const categoryFilter = document.getElementById("categoryFilter");

  categoryFilter?.addEventListener("click", (event) => {
    const button = event.target.closest(".category-filter-button");

    if (!button) return;

    selectedCategory = button.dataset.category;

    categoryFilter
      .querySelectorAll(".category-filter-button")
      .forEach((categoryButton) => {
        categoryButton.classList.toggle("active", categoryButton === button);
      });

    loadProducts();
  });
  addProductButton.addEventListener("click", () => {
    const existingForm = document.getElementById("productFormContainer");

    if (existingForm) {
      closeProductForm();
    } else {
      showProductForm();
    }
  });

  // CHECK EXISTING SESSION
  async function initializeAdmin() {
    if (!client) {
      loginMessage.textContent = "Supabase connection not found.";
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      loginMessage.textContent = error.message;
      return;
    }

    if (data.session) {
      try {
        await checkAdminAccess(data.session.user);
      } catch (error) {
        showLogin();
        loginMessage.textContent = error.message;
      }
    }
  }

  initializeAdmin();

  /* =========================================
   PRODUCT VIEW TOGGLE
========================================= */

  const listViewButton = document.getElementById("listViewButton");
  const gridViewButton = document.getElementById("gridViewButton");

  function setProductView(view) {
    if (!productList) return;

    const isListView = view === "list";

    productList.classList.toggle("view-list", isListView);
    productList.classList.toggle("view-grid", !isListView);

    listViewButton?.classList.toggle("active", isListView);
    gridViewButton?.classList.toggle("active", !isListView);

    listViewButton?.setAttribute("aria-pressed", String(isListView));
    gridViewButton?.setAttribute("aria-pressed", String(!isListView));
  }

  listViewButton?.addEventListener("click", () => {
    setProductView("list");
  });

  gridViewButton?.addEventListener("click", () => {
    setProductView("grid");
  });

  /* Default view */
  setProductView("list");

  /* =========================================
   ADMIN PRODUCT VIEW TOGGLE
========================================= */

  let adminActiveView = "list";

  function setAdminProductView(view) {
    adminActiveView = view;

    const grid = document.getElementById("productList");
    const listButton = document.getElementById("listViewButton");
    const gridButton = document.getElementById("gridViewButton");

    if (!grid || !listButton || !gridButton) return;

    grid.classList.toggle("view-list", adminActiveView === "list");
    grid.classList.toggle("view-grid", adminActiveView === "grid");

    listButton.classList.toggle("active", adminActiveView === "list");
    gridButton.classList.toggle("active", adminActiveView === "grid");

    listButton.setAttribute("aria-pressed", String(adminActiveView === "list"));

    gridButton.setAttribute("aria-pressed", String(adminActiveView === "grid"));

    try {
      localStorage.setItem("leydiluxe-admin-view", adminActiveView);
    } catch (e) {
      /* Storage unavailable, ignore */
    }
  }

  function initAdminProductViewToggle() {
    const listButton = document.getElementById("listViewButton");
    const gridButton = document.getElementById("gridViewButton");

    if (!listButton || !gridButton) return;

    let savedView = "list";

    try {
      savedView = localStorage.getItem("leydiluxe-admin-view") || "list";
    } catch (e) {
      /* Storage unavailable, ignore */
    }

    setAdminProductView(savedView);

    listButton.addEventListener("click", () => {
      setAdminProductView("list");
    });

    gridButton.addEventListener("click", () => {
      setAdminProductView("grid");
    });
  }

  initAdminProductViewToggle();
})();
