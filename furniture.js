document.addEventListener("DOMContentLoaded", () => {
  /* --- Desktop Mega-Menus --- */
  const navItems = Array.from(document.querySelectorAll(".category-nav__item"));

  const setExpanded = (item, expanded) => {
    const trigger = item.querySelector(".category-nav__trigger");
    if (trigger) {
      trigger.setAttribute("aria-expanded", String(expanded));
    }
  };

  const closeAllMenus = (exceptItem = null) => {
    navItems.forEach((item) => {
      if (item !== exceptItem) {
        item.classList.remove("is-open");
        setExpanded(item, false);
      }
    });
  };

  navItems.forEach((item) => {
    const trigger = item.querySelector(".category-nav__trigger");
    if (!trigger) return;

    item.addEventListener("mouseenter", () => {
      item.classList.remove("is-dismissed");
      setExpanded(item, true);
    });

    item.addEventListener("mouseleave", () => {
      item.classList.remove("is-dismissed");
      if (!item.classList.contains("is-open") && !item.contains(document.activeElement)) {
        setExpanded(item, false);
      }
    });

    item.addEventListener("focusin", () => {
      item.classList.remove("is-dismissed");
      setExpanded(item, true);
    });

    item.addEventListener("focusout", (event) => {
      if (!item.contains(event.relatedTarget) && !item.classList.contains("is-open")) {
        setExpanded(item, false);
      }
    });

    trigger.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      closeAllMenus(item);
      item.classList.toggle("is-open", willOpen);
      item.classList.toggle("is-dismissed", !willOpen);
      setExpanded(item, willOpen);
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".category-nav")) {
      closeAllMenus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    navItems.forEach((item) => {
      const wasOpen =
        item.classList.contains("is-open") ||
        item.matches(":hover") ||
        item.contains(document.activeElement);
      if (wasOpen) {
        item.classList.remove("is-open");
        item.classList.add("is-dismissed");
        setExpanded(item, false);
      }
    });
    if (document.activeElement && document.activeElement.closest(".category-nav")) {
      document.activeElement.blur();
    }
  });

  /* --- Helpers --- */
  const formatINR = (amount) => `\u20B9${Number(amount).toLocaleString("en-IN")}`;

  const readStorage = (key, fallback) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStorage = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  };

  const toastEl = document.getElementById("toastNotice");
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2200);
  };

  const updateBadges = (selector, count) => {
    document.querySelectorAll(selector).forEach((badge) => {
      badge.textContent = String(count);
      badge.hidden = count <= 0;
    });
  };

  /* --- Product Catalog --- */
  const catalog = {};
  document.querySelectorAll(".product-card[data-product-id]").forEach((card) => {
    const id = card.dataset.productId;
    catalog[id] = {
      id,
      name: card.dataset.productName,
      price: Number(card.dataset.productPrice),
      img: card.dataset.productImg,
    };
  });

  /* --- Wishlist --- */
  const WISHLIST_KEY = "luxiliving_wishlist";
  let wishlist = new Set(readStorage(WISHLIST_KEY, []).filter((id) => catalog[id]));

  const renderWishlist = () => {
    document.querySelectorAll("[data-wishlist-id]").forEach((btn) => {
      const active = wishlist.has(btn.dataset.wishlistId);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      const icon = btn.querySelector("i");
      if (icon) {
        icon.className = active ? "bi bi-heart-fill" : "bi bi-heart";
      }
    });
    updateBadges("[data-wishlist-count]", wishlist.size);
  };

  document.querySelectorAll("[data-wishlist-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.wishlistId;
      if (wishlist.has(id)) {
        wishlist.delete(id);
        showToast("Removed from wishlist");
      } else {
        wishlist.add(id);
        showToast("Saved to wishlist");
      }
      writeStorage(WISHLIST_KEY, Array.from(wishlist));
      renderWishlist();
    });
  });

  const desktopWishlistBtn = document.getElementById("desktopWishlistBtn");
  if (desktopWishlistBtn) {
    desktopWishlistBtn.addEventListener("click", () => {
      const msg =
        wishlist.size > 0
          ? `${wishlist.size} saved ${wishlist.size === 1 ? "item" : "items"} in your wishlist`
          : "Your wishlist is empty";
      showToast(msg);
    });
  }

  renderWishlist();

  /* --- Shopping Cart --- */
  const CART_KEY = "luxiliving_cart";
  const savedCart = readStorage(CART_KEY, {});
  let cart = {};
  Object.entries(savedCart).forEach(([id, qty]) => {
    if (catalog[id] && Number(qty) > 0) {
      cart[id] = Number(qty);
    }
  });

  const cartItemsList = document.getElementById("cartItemsList");
  const cartEmptyState = document.getElementById("cartEmptyState");
  const cartFooter = document.getElementById("cartFooter");
  const cartSubtotalEl = document.getElementById("cartSubtotal");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const renderCart = () => {
    const entries = Object.entries(cart).filter(([id, qty]) => catalog[id] && qty > 0);
    const totalCount = entries.reduce((sum, [, qty]) => sum + qty, 0);
    const subtotal = entries.reduce((sum, [id, qty]) => sum + catalog[id].price * qty, 0);

    updateBadges("[data-cart-count]", totalCount);

    if (!cartItemsList || !cartEmptyState || !cartFooter || !cartSubtotalEl) return;

    cartItemsList.innerHTML = "";
    const isEmpty = entries.length === 0;
    cartEmptyState.hidden = !isEmpty;
    cartFooter.hidden = isEmpty;
    cartSubtotalEl.textContent = formatINR(subtotal);

    entries.forEach(([id, qty]) => {
      const product = catalog[id];
      const li = document.createElement("li");
      li.className = "cart-item";

      const media = document.createElement("div");
      media.className = "cart-item__media";
      if (product.img === "images/sofa2.jpg") {
        media.classList.add("cart-item__media--contain");
      }
      const img = document.createElement("img");
      img.src = product.img;
      img.alt = product.name;
      media.appendChild(img);

      const info = document.createElement("div");
      info.className = "cart-item__info";

      const top = document.createElement("div");
      top.className = "cart-item__top";
      const title = document.createElement("h3");
      title.className = "cart-item__title";
      title.textContent = product.name;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-item__remove";
      removeBtn.setAttribute("aria-label", `Remove ${product.name}`);
      removeBtn.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';
      removeBtn.addEventListener("click", () => {
        delete cart[id];
        writeStorage(CART_KEY, cart);
        renderCart();
      });
      top.append(title, removeBtn);

      const controls = document.createElement("div");
      controls.className = "cart-item__controls";
      const stepper = document.createElement("div");
      stepper.className = "qty-stepper";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.setAttribute("aria-label", `Decrease quantity of ${product.name}`);
      decBtn.textContent = "\u2212";
      decBtn.addEventListener("click", () => {
        if (cart[id] > 1) {
          cart[id] -= 1;
        } else {
          delete cart[id];
        }
        writeStorage(CART_KEY, cart);
        renderCart();
      });

      const qtySpan = document.createElement("span");
      qtySpan.textContent = String(qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.setAttribute("aria-label", `Increase quantity of ${product.name}`);
      incBtn.textContent = "+";
      incBtn.addEventListener("click", () => {
        cart[id] += 1;
        writeStorage(CART_KEY, cart);
        renderCart();
      });

      stepper.append(decBtn, qtySpan, incBtn);

      const priceEl = document.createElement("span");
      priceEl.className = "cart-item__price";
      priceEl.textContent = formatINR(product.price * qty);

      controls.append(stepper, priceEl);
      info.append(top, controls);
      li.append(media, info);
      cartItemsList.appendChild(li);
    });
  };

  document.querySelectorAll("[data-add-to-cart]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.addToCart;
      if (!catalog[id]) return;
      cart[id] = (cart[id] || 0) + 1;
      writeStorage(CART_KEY, cart);
      renderCart();
      showToast(`Added ${catalog[id].name} to cart`);
    });
  });

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      cart = {};
      writeStorage(CART_KEY, cart);
      renderCart();
      const drawerEl = document.getElementById("cartDrawer");
      if (drawerEl && window.bootstrap && window.bootstrap.Offcanvas) {
        const instance = window.bootstrap.Offcanvas.getInstance(drawerEl);
        if (instance) instance.hide();
      }
      showToast("Order placed — thank you for shopping!");
    });
  }

  renderCart();

  /* --- Search Filtering --- */
  const searchForms = Array.from(document.querySelectorAll(".header-search"));
  const searchInputs = Array.from(document.querySelectorAll(".header-search__input"));
  const categoryCards = Array.from(document.querySelectorAll(".category-card"));
  const productCards = Array.from(document.querySelectorAll(".product-card"));
  const categoriesEmpty = document.getElementById("categoriesEmpty");
  const productsEmpty = document.getElementById("productsEmpty");

  const applyFilter = (query) => {
    const normalized = query.trim().toLowerCase();

    let visibleCats = 0;
    categoryCards.forEach((card) => {
      const match = !normalized || card.textContent.toLowerCase().includes(normalized);
      card.classList.toggle("is-search-hidden", !match);
      if (match) visibleCats += 1;
    });
    if (categoriesEmpty) {
      categoriesEmpty.hidden = visibleCats > 0;
    }

    let visibleProducts = 0;
    productCards.forEach((card) => {
      const match = !normalized || card.textContent.toLowerCase().includes(normalized);
      card.classList.toggle("is-search-hidden", !match);
      if (match) visibleProducts += 1;
    });
    if (productsEmpty) {
      productsEmpty.hidden = visibleProducts > 0;
    }
  };

  searchInputs.forEach((input) => {
    input.addEventListener("input", () => {
      const value = input.value;
      searchInputs.forEach((other) => {
        if (other !== input) other.value = value;
      });
      applyFilter(value);
    });
  });

  searchForms.forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector(".header-search__input");
      if (!input) return;
      applyFilter(input.value);
      const mobileMenu = document.getElementById("mobileMenu");
      if (mobileMenu && mobileMenu.classList.contains("show") && window.bootstrap) {
        const instance = window.bootstrap.Offcanvas.getInstance(mobileMenu);
        if (instance) instance.hide();
      }
      const target = document.getElementById("products") || document.getElementById("categories");
      if (target && input.value.trim()) {
        const hasCatMatch = categoryCards.some((c) => !c.classList.contains("is-search-hidden"));
        const scrollTarget = hasCatMatch ? document.getElementById("categories") : target;
        scrollTarget.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  /* --- Studio Consultation & Newsletter --- */
  const bookConsultBtn = document.getElementById("bookConsultBtn");
  if (bookConsultBtn) {
    bookConsultBtn.addEventListener("click", () => {
      showToast("Consultation request received — our designer will reach out!");
    });
  }

  const newsletterForm = document.getElementById("newsletterForm");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      if (emailInput && emailInput.value.trim()) {
        showToast("Subscribed to LuxiLiving updates!");
        newsletterForm.reset();
      }
    });
  }

  /* --- Prevent placeholder # jumps --- */
  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
    });
  });
});
