/**
 * SmartShop Main Application Controller
 * Wires centralized store config, CSV catalog, dynamic filters, search,
 * safe DOM rendering, product details modal, shopping cart, and checkout.
 */
(function () {
  'use strict';

  var Products = window.SmartShopProducts;
  var CartModule = window.SmartShopCart;
  var WhatsApp = window.SmartShopWhatsApp;
  var Checkout = window.SmartShopCheckout;
  var CONFIG = window.STORE_CONFIG || {};

  var state = {
    products: [],
    categories: [],
    activeCategory: 'all',
    searchQuery: '',
    featuredOnly: false,
    inStockOnly: false,
    sort: 'default',
    activeDetailProduct: null
  };

  var cart = CartModule.createCartManager({
    storageKey: CONFIG.CART_STORAGE_KEY || CartModule.STORAGE_KEY
  });
  var searchDebounceTimer = null;
  var detailModalInstance = null;
  var toastInstance = null;

  /* ------------------------------------------------------------------------
     Helpers
  ------------------------------------------------------------------------ */
  function fmt(amount) {
    return Products.formatCurrency(amount, CONFIG);
  }

  function showToast(message, variant) {
    var toastEl = document.getElementById('appToast');
    var bodyEl = document.getElementById('appToastBody');
    if (!toastEl || !bodyEl || !window.bootstrap) return;

    toastEl.classList.remove('toast-success', 'toast-warning', 'toast-error');
    var type = variant || 'success';
    toastEl.classList.add('toast-' + type);

    bodyEl.textContent = '';
    var icon = document.createElement('i');
    icon.className =
      type === 'error'
        ? 'bi bi-exclamation-octagon-fill'
        : type === 'warning'
        ? 'bi bi-exclamation-triangle-fill'
        : 'bi bi-check-circle-fill';
    icon.setAttribute('aria-hidden', 'true');

    var span = document.createElement('span');
    span.textContent = message;

    bodyEl.appendChild(icon);
    bodyEl.appendChild(span);

    toastInstance = toastInstance || window.bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 2800 });
    toastInstance.show();
  }

  /* ------------------------------------------------------------------------
     Centralized Store Configuration Binding
  ------------------------------------------------------------------------ */
  function isValidHexColor(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim());
  }

  function applyThemeColors() {
    var theme = CONFIG.THEME;
    if (!theme || typeof theme !== 'object') return;
    var rootStyle = document.documentElement.style;
    if (isValidHexColor(theme.BRAND_COLOR)) {
      rootStyle.setProperty('--brand', theme.BRAND_COLOR.trim());
      var themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) themeMeta.setAttribute('content', theme.BRAND_COLOR.trim());
    }
    if (isValidHexColor(theme.BRAND_DARK_COLOR)) {
      rootStyle.setProperty('--brand-dark', theme.BRAND_DARK_COLOR.trim());
    }
    if (isValidHexColor(theme.MINT_COLOR)) {
      rootStyle.setProperty('--mint', theme.MINT_COLOR.trim());
    }
  }

  function applyStoreConfig() {
    applyThemeColors();
    var shopName = CONFIG.SHOP_NAME || 'Store';
    document.title = shopName + (CONFIG.TAGLINE ? ' — ' + CONFIG.TAGLINE : '');

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && CONFIG.SHOP_DESCRIPTION) {
      metaDesc.setAttribute('content', String(CONFIG.SHOP_DESCRIPTION));
    }

    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', document.title);
    var ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && CONFIG.SHOP_DESCRIPTION) ogDesc.setAttribute('content', String(CONFIG.SHOP_DESCRIPTION));
    var twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute('content', document.title);
    var twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc && CONFIG.SHOP_DESCRIPTION) twDesc.setAttribute('content', String(CONFIG.SHOP_DESCRIPTION));

    var fields = document.querySelectorAll('[data-shop-field]');
    fields.forEach(function (el) {
      var key = el.getAttribute('data-shop-field');
      if (CONFIG[key] !== undefined && CONFIG[key] !== null) {
        el.textContent = String(CONFIG[key]);
      }
    });

    var safeLogo = Products.sanitizeUrl(CONFIG.SHOP_LOGO, 'images/logo.svg');
    document.querySelectorAll('[data-shop-logo]').forEach(function (img) {
      img.src = safeLogo;
      img.alt = shopName + ' logo';
      Products.attachImageFallback(img, 'images/logo.svg');
    });

    var favicon = document.querySelector('[data-shop-favicon]');
    if (favicon) {
      favicon.setAttribute('href', safeLogo);
    }

    var telDigits = String(CONFIG.SHOP_PHONE || '').replace(/[^\d+]/g, '');
    document.querySelectorAll('[data-shop-tel-link]').forEach(function (link) {
      if (telDigits) {
        link.setAttribute('href', 'tel:' + telDigits);
      } else {
        link.setAttribute('href', '#contact');
      }
    });

    var contactWa = document.getElementById('contactWhatsappLink');
    if (contactWa) {
      try {
        contactWa.setAttribute('href', WhatsApp.buildGeneralInquiryUrl(CONFIG));
      } catch (e) {
        contactWa.classList.add('disabled');
      }
    }

    var yearEl = document.getElementById('currentYear');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    // Optional banner fallback hiding if editorial banner missing
    document.querySelectorAll('[data-fallback-hide="true"]').forEach(function (img) {
      img.addEventListener('error', function () {
        img.classList.add('d-none');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Category & Footer Rendering
  ------------------------------------------------------------------------ */
  function selectCategoryAndScroll(categoryName, shouldScroll) {
    state.activeCategory = categoryName || 'all';
    renderCategoryTiles();
    renderCategoryFilterBar();
    renderCatalog();
    if (shouldScroll) {
      var catalog = document.getElementById('catalog');
      if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderCategoryTiles() {
    var container = document.getElementById('categoriesGrid');
    if (!container) return;
    container.textContent = '';

    state.categories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-tile' + (state.activeCategory === cat.name ? ' active' : '');
      btn.setAttribute('data-category', cat.name);

      var iconWrap = document.createElement('span');
      iconWrap.className = 'category-icon-circle';
      var icon = document.createElement('i');
      icon.className = 'bi ' + cat.icon;
      icon.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(icon);

      var nameEl = document.createElement('span');
      nameEl.className = 'category-tile-name';
      nameEl.textContent = cat.name;

      var countEl = document.createElement('span');
      countEl.className = 'category-tile-count';
      countEl.textContent = cat.count + (cat.count === 1 ? ' item' : ' items');

      btn.appendChild(iconWrap);
      btn.appendChild(nameEl);
      btn.appendChild(countEl);

      btn.addEventListener('click', function () {
        selectCategoryAndScroll(cat.name, true);
      });

      container.appendChild(btn);
    });
  }

  function renderCategoryFilterBar() {
    var bar = document.getElementById('categoryFilterBar');
    if (!bar) return;
    bar.textContent = '';

    var allBtn = createFilterPill('all', 'All Products', state.products.length);
    bar.appendChild(allBtn);

    state.categories.forEach(function (cat) {
      bar.appendChild(createFilterPill(cat.name, cat.name, cat.count));
    });
  }

  function createFilterPill(value, label, count) {
    var isActive = state.activeCategory === value;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-pill' + (isActive ? ' active' : '');
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    btn.setAttribute('data-filter-category', value);

    var labelSpan = document.createElement('span');
    labelSpan.textContent = label;

    var countSpan = document.createElement('span');
    countSpan.className = 'filter-pill-count';
    countSpan.textContent = '(' + count + ')';

    btn.appendChild(labelSpan);
    btn.appendChild(countSpan);

    btn.addEventListener('click', function () {
      state.activeCategory = value;
      renderCategoryTiles();
      renderCategoryFilterBar();
      renderCatalog();
    });

    return btn;
  }

  function renderFooterCategories() {
    var list = document.getElementById('footerCategoryLinks');
    if (!list) return;
    list.textContent = '';

    state.categories.slice(0, 6).forEach(function (cat) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#catalog';
      link.textContent = cat.name;
      link.addEventListener('click', function (e) {
        e.preventDefault();
        selectCategoryAndScroll(cat.name, true);
      });
      li.appendChild(link);
      list.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------------
     Product Card Builder (Safe DOM APIs only — zero innerHTML!)
  ------------------------------------------------------------------------ */
  function createProductCard(product) {
    var col = document.createElement('div');
    col.className = 'col';

    var card = document.createElement('article');
    card.className = 'product-card' + (product.inStock ? '' : ' is-out-of-stock');
    card.setAttribute('data-product-id', product.id);

    // Media
    var media = document.createElement('div');
    media.className = 'product-media';
    media.setAttribute('role', 'button');
    media.setAttribute('tabindex', '0');
    media.setAttribute('aria-label', 'View details for ' + product.name);

    var img = document.createElement('img');
    img.src = product.image;
    img.alt = product.name;
    img.className = 'product-img';
    img.decoding = 'async';
    Products.attachImageFallback(img, Products.DEFAULT_PLACEHOLDER_IMAGE);
    media.appendChild(img);

    // Badges
    var badges = document.createElement('div');
    badges.className = 'product-badges';

    var leftBadgeWrap = document.createElement('div');
    if (product.featured) {
      var feat = document.createElement('span');
      feat.className = 'badge-featured';
      var starIcon = document.createElement('i');
      starIcon.className = 'bi bi-star-fill';
      starIcon.setAttribute('aria-hidden', 'true');
      feat.appendChild(starIcon);
      feat.appendChild(document.createTextNode('Featured'));
      leftBadgeWrap.appendChild(feat);
    }

    var stockBadge = document.createElement('span');
    stockBadge.className = 'badge-stock ' + (product.inStock ? 'badge-in-stock' : 'badge-out-of-stock');
    stockBadge.textContent = product.inStock ? 'In Stock' : 'Out of Stock';

    badges.appendChild(leftBadgeWrap);
    badges.appendChild(stockBadge);
    media.appendChild(badges);

    media.addEventListener('click', function () {
      openProductDetail(product);
    });
    media.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProductDetail(product);
      }
    });

    // Body
    var body = document.createElement('div');
    body.className = 'product-body';

    var catEl = document.createElement('div');
    catEl.className = 'product-category';
    catEl.textContent = product.category;

    var titleEl = document.createElement('h3');
    titleEl.className = 'product-title';
    titleEl.textContent = product.name;
    titleEl.addEventListener('click', function () {
      openProductDetail(product);
    });

    var priceRow = document.createElement('div');
    priceRow.className = 'product-price-row';
    var priceEl = document.createElement('span');
    priceEl.className = 'product-price';
    priceEl.textContent = fmt(product.price);
    priceRow.appendChild(priceEl);

    var actions = document.createElement('div');
    actions.className = 'product-actions';

    var qtyInCart = cart.getItemQuantity(product.id);
    if (!product.inStock) {
      var oosBtn = document.createElement('button');
      oosBtn.type = 'button';
      oosBtn.className = 'btn btn-brand btn-add-cart';
      oosBtn.disabled = true;
      oosBtn.textContent = 'Out of Stock';
      actions.appendChild(oosBtn);
    } else if (qtyInCart > 0) {
      var stepper = document.createElement('div');
      stepper.className = 'card-qty-control';
      stepper.setAttribute('aria-label', 'Quantity in cart for ' + product.name);

      var minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'card-qty-btn';
      minusBtn.setAttribute('aria-label', 'Decrease quantity of ' + product.name);
      var minusI = document.createElement('i');
      minusI.className = 'bi bi-dash';
      minusI.setAttribute('aria-hidden', 'true');
      minusBtn.appendChild(minusI);
      minusBtn.addEventListener('click', function () {
        cart.decrement(product.id);
      });

      var valSpan = document.createElement('span');
      valSpan.className = 'card-qty-val';
      valSpan.textContent = String(qtyInCart);

      var plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'card-qty-btn';
      plusBtn.setAttribute('aria-label', 'Increase quantity of ' + product.name);
      var plusI = document.createElement('i');
      plusI.className = 'bi bi-plus';
      plusI.setAttribute('aria-hidden', 'true');
      plusBtn.appendChild(plusI);
      plusBtn.addEventListener('click', function () {
        cart.increment(product.id);
      });

      stepper.appendChild(minusBtn);
      stepper.appendChild(valSpan);
      stepper.appendChild(plusBtn);
      actions.appendChild(stepper);
    } else {
      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-brand btn-add-cart';
      addBtn.setAttribute('data-action', 'add-to-cart');
      var bagIcon = document.createElement('i');
      bagIcon.className = 'bi bi-bag-plus';
      bagIcon.setAttribute('aria-hidden', 'true');
      addBtn.appendChild(bagIcon);
      addBtn.appendChild(document.createTextNode('Add to Cart'));
      addBtn.addEventListener('click', function () {
        var res = cart.addItem(product.id, 1);
        if (res.ok) {
          showToast(product.name + ' added to cart.', 'success');
        }
      });
      actions.appendChild(addBtn);
    }

    var detailsBtn = document.createElement('button');
    detailsBtn.type = 'button';
    detailsBtn.className = 'btn-details';
    detailsBtn.textContent = 'View Details';
    detailsBtn.addEventListener('click', function () {
      openProductDetail(product);
    });
    actions.appendChild(detailsBtn);

    body.appendChild(catEl);
    body.appendChild(titleEl);
    body.appendChild(priceRow);
    body.appendChild(actions);

    card.appendChild(media);
    card.appendChild(body);
    col.appendChild(card);
    return col;
  }

  /* ------------------------------------------------------------------------
     Section Renderers
  ------------------------------------------------------------------------ */
  function renderSpotlightSections() {
    var trendingGrid = document.getElementById('trendingGrid');
    var featuredGrid = document.getElementById('featuredGrid');

    var inStock = state.products.filter(function (p) { return p.inStock; });
    var featured = state.products.filter(function (p) { return p.featured; });

    // Trending: spread across categories, preferring items not leading Featured so the homepage shows rich variety
    if (trendingGrid) {
      trendingGrid.textContent = '';
      var featuredSet = Object.create(null);
      featured.slice(0, 8).forEach(function (p) { featuredSet[p.id] = true; });
      var candidatePool = inStock.filter(function (p) { return !featuredSet[p.id]; }).concat(inStock);
      var picked = [];
      var usedCats = Object.create(null);
      candidatePool.forEach(function (p) {
        if (picked.length < 4 && !usedCats[p.category]) {
          usedCats[p.category] = true;
          picked.push(p);
        }
      });
      if (picked.length < 4) {
        candidatePool.forEach(function (p) {
          if (picked.length < 4 && picked.indexOf(p) === -1) picked.push(p);
        });
      }
      picked.forEach(function (p) {
        trendingGrid.appendChild(createProductCard(p));
      });
    }

    if (featuredGrid) {
      featuredGrid.textContent = '';
      var featuredSlice = featured.slice(0, 8);
      if (featuredSlice.length === 0) {
        var section = document.getElementById('featured');
        if (section) section.classList.add('d-none');
      } else {
        var sec = document.getElementById('featured');
        if (sec) sec.classList.remove('d-none');
        featuredSlice.forEach(function (p) {
          featuredGrid.appendChild(createProductCard(p));
        });
      }
    }
  }

  function renderActiveFilters() {
    var bar = document.getElementById('activeFiltersBar');
    var chips = document.getElementById('activeFiltersChips');
    if (!bar || !chips) return;
    chips.textContent = '';

    var items = [];
    if (state.activeCategory !== 'all') {
      items.push({
        label: 'Category: ' + state.activeCategory,
        onRemove: function () {
          state.activeCategory = 'all';
          renderCategoryTiles();
          renderCategoryFilterBar();
          renderCatalog();
        }
      });
    }
    if (state.searchQuery.trim()) {
      items.push({
        label: 'Search: "' + state.searchQuery.trim() + '"',
        onRemove: function () {
          setSearchQuery('');
        }
      });
    }
    if (state.featuredOnly) {
      items.push({
        label: 'Featured Only',
        onRemove: function () {
          state.featuredOnly = false;
          syncToggleButtons();
          renderCatalog();
        }
      });
    }
    if (state.inStockOnly) {
      items.push({
        label: 'In Stock Only',
        onRemove: function () {
          state.inStockOnly = false;
          syncToggleButtons();
          renderCatalog();
        }
      });
    }

    if (items.length === 0) {
      bar.classList.add('d-none');
      return;
    }

    bar.classList.remove('d-none');
    items.forEach(function (item) {
      var chip = document.createElement('span');
      chip.className = 'active-chip';
      chip.appendChild(document.createTextNode(item.label));

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Remove filter ' + item.label);
      var icon = document.createElement('i');
      icon.className = 'bi bi-x';
      icon.setAttribute('aria-hidden', 'true');
      btn.appendChild(icon);
      btn.addEventListener('click', item.onRemove);

      chip.appendChild(btn);
      chips.appendChild(chip);
    });
  }

  function renderCatalog() {
    var grid = document.getElementById('productGrid');
    var emptyState = document.getElementById('emptyCatalogState');
    var countText = document.getElementById('catalogCountText');
    if (!grid) return;

    var results = Products.filterAndSortProducts(state.products, {
      category: state.activeCategory,
      query: state.searchQuery,
      featuredOnly: state.featuredOnly,
      inStockOnly: state.inStockOnly,
      sort: state.sort
    });

    grid.textContent = '';
    renderActiveFilters();

    if (countText) {
      countText.textContent =
        'Showing ' +
        results.length +
        ' of ' +
        state.products.length +
        ' product' +
        (state.products.length === 1 ? '' : 's');
    }

    if (results.length === 0) {
      if (emptyState) emptyState.classList.remove('d-none');
    } else {
      if (emptyState) emptyState.classList.add('d-none');
      var fragment = document.createDocumentFragment();
      results.forEach(function (p) {
        fragment.appendChild(createProductCard(p));
      });
      grid.appendChild(fragment);
    }
  }

  function syncToggleButtons() {
    var featBtn = document.getElementById('featuredOnlyToggle');
    if (featBtn) {
      featBtn.classList.toggle('active', state.featuredOnly);
      featBtn.setAttribute('aria-pressed', state.featuredOnly ? 'true' : 'false');
    }
    var stockBtn = document.getElementById('inStockOnlyToggle');
    if (stockBtn) {
      stockBtn.classList.toggle('active', state.inStockOnly);
      stockBtn.setAttribute('aria-pressed', state.inStockOnly ? 'true' : 'false');
    }
  }

  function setSearchQuery(value) {
    state.searchQuery = value;
    var input = document.getElementById('searchInput');
    var clearBtn = document.getElementById('searchClearBtn');
    if (input && input.value !== value) input.value = value;
    if (clearBtn) clearBtn.classList.toggle('d-none', !value.trim());
    renderCatalog();
  }

  function resetAllFilters() {
    state.activeCategory = 'all';
    state.featuredOnly = false;
    state.inStockOnly = false;
    state.sort = 'default';
    var sortSelect = document.getElementById('sortSelect');
    if (sortSelect) sortSelect.value = 'default';
    syncToggleButtons();
    setSearchQuery('');
    renderCategoryTiles();
    renderCategoryFilterBar();
    renderCatalog();
  }

  /* ------------------------------------------------------------------------
     Product Detail Modal
  ------------------------------------------------------------------------ */
  function openProductDetail(product) {
    var modalEl = document.getElementById('productDetailModal');
    if (!modalEl || !window.bootstrap) return;

    state.activeDetailProduct = product;

    var img = document.getElementById('detailImage');
    img.dataset.fallbackApplied = '0';
    img.src = product.image;
    img.alt = product.name;

    document.getElementById('detailCategory').textContent = product.category;
    document.getElementById('detailTitle').textContent = product.name;
    document.getElementById('detailPrice').textContent = fmt(product.price);
    document.getElementById('detailDescription').textContent = product.description;
    document.getElementById('detailId').textContent = product.id;

    var stockBadge = document.getElementById('detailAvailability');
    stockBadge.textContent = product.inStock ? 'In Stock' : 'Out of Stock';
    stockBadge.className = 'badge rounded-pill ' + (product.inStock ? 'badge-in-stock' : 'badge-out-of-stock');

    var featBadge = document.getElementById('detailFeatured');
    featBadge.classList.toggle('d-none', !product.featured);

    var qtyInput = document.getElementById('detailQtyInput');
    var addBtn = document.getElementById('detailAddToCartBtn');
    qtyInput.value = '1';
    qtyInput.disabled = !product.inStock;
    document.getElementById('detailQtyMinus').disabled = !product.inStock;
    document.getElementById('detailQtyPlus').disabled = !product.inStock;

    addBtn.disabled = !product.inStock;
    addBtn.textContent = product.inStock ? 'Add to Cart' : 'Out of Stock';
    if (product.inStock) {
      var ic = document.createElement('i');
      ic.className = 'bi bi-bag-plus me-2';
      ic.setAttribute('aria-hidden', 'true');
      addBtn.prepend(ic);
    }

    detailModalInstance = detailModalInstance || window.bootstrap.Modal.getOrCreateInstance(modalEl);
    detailModalInstance.show();
  }

  /* ------------------------------------------------------------------------
     Cart Drawer & Live Counts
  ------------------------------------------------------------------------ */
  function renderCart(summary) {
    // Update badges & totals across header, drawer, mobile sticky bar, checkout
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = String(summary.validItemCount);
      if (el.classList.contains('cart-badge')) {
        el.classList.toggle('d-none', summary.validItemCount === 0);
      }
    });

    var formattedTotal = fmt(summary.grandTotal);
    document.querySelectorAll('[data-cart-total]').forEach(function (el) {
      el.textContent = formattedTotal;
    });
    document.querySelectorAll('[data-cart-total-short]').forEach(function (el) {
      el.textContent = formattedTotal;
    });

    // Mobile sticky cart bar visibility
    var mobileBar = document.getElementById('mobileCartBar');
    if (mobileBar) {
      var showBar = summary.totalItems > 0;
      mobileBar.classList.toggle('d-none', !showBar);
      document.body.classList.toggle('has-mobile-cart-bar', showBar);
    }

    // Offcanvas list
    var listEl = document.getElementById('cartItemsList');
    var emptyEl = document.getElementById('emptyCartState');
    var footerEl = document.getElementById('cartSummaryFooter');
    var warningBanner = document.getElementById('cartWarningBanner');
    var warningText = document.getElementById('cartWarningText');
    var proceedBtn = document.getElementById('proceedCheckoutBtn');

    if (!listEl || !emptyEl || !footerEl) return;

    listEl.textContent = '';

    if (summary.items.length === 0) {
      listEl.classList.add('d-none');
      emptyEl.classList.remove('d-none');
      footerEl.classList.add('d-none');
      if (warningBanner) warningBanner.classList.add('d-none');
    } else {
      listEl.classList.remove('d-none');
      emptyEl.classList.add('d-none');
      footerEl.classList.remove('d-none');

      if (summary.unavailableItems.length > 0 && warningBanner && warningText) {
        warningBanner.classList.remove('d-none');
        warningText.textContent =
          summary.unavailableItems.length +
          ' item(s) in your cart are currently unavailable or out of stock and are excluded from the total.';
      } else if (warningBanner) {
        warningBanner.classList.add('d-none');
      }

      if (proceedBtn) {
        proceedBtn.disabled = summary.validItems.length === 0;
      }

      summary.items.forEach(function (item) {
        listEl.appendChild(createCartItemCard(item));
      });
    }

    // Re-sync inline product card steppers if products already loaded
    if (state.products.length > 0) {
      renderSpotlightSections();
      renderCatalog();
    }
  }

  function createCartItemCard(item) {
    var isAvailable = item.inStock && !item.missing;
    var row = document.createElement('div');
    row.className = 'cart-item-card' + (isAvailable ? '' : ' is-unavailable');
    row.setAttribute('data-cart-item-id', item.id);

    var img = document.createElement('img');
    img.src = item.image;
    img.alt = item.name;
    img.className = 'cart-item-img';
    Products.attachImageFallback(img, Products.DEFAULT_PLACEHOLDER_IMAGE);

    var content = document.createElement('div');
    content.className = 'flex-grow-1 min-w-0';

    var top = document.createElement('div');
    top.className = 'd-flex justify-content-between align-items-start gap-2 mb-1';

    var nameEl = document.createElement('div');
    nameEl.className = 'cart-item-name';
    nameEl.textContent = item.name;

    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove-item';
    removeBtn.setAttribute('aria-label', 'Remove ' + item.name + ' from cart');
    var trashIcon = document.createElement('i');
    trashIcon.className = 'bi bi-trash3';
    trashIcon.setAttribute('aria-hidden', 'true');
    removeBtn.appendChild(trashIcon);
    removeBtn.addEventListener('click', function () {
      cart.removeItem(item.id);
    });

    top.appendChild(nameEl);
    top.appendChild(removeBtn);

    var priceLine = document.createElement('div');
    priceLine.className = 'small text-secondary mb-2';
    priceLine.textContent = isAvailable ? fmt(item.price) + ' each' : 'Currently Out of Stock / Removed';

    var bottom = document.createElement('div');
    bottom.className = 'd-flex justify-content-between align-items-center gap-2';

    var stepper = document.createElement('div');
    stepper.className = 'qty-stepper';

    var minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'qty-btn';
    minus.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
    var mIcon = document.createElement('i');
    mIcon.className = 'bi bi-dash';
    mIcon.setAttribute('aria-hidden', 'true');
    minus.appendChild(mIcon);
    minus.addEventListener('click', function () {
      cart.decrement(item.id);
    });

    var val = document.createElement('span');
    val.className = 'qty-val';
    val.textContent = String(item.quantity);

    var plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'qty-btn';
    plus.setAttribute('aria-label', 'Increase quantity of ' + item.name);
    plus.disabled = !isAvailable;
    var pIcon = document.createElement('i');
    pIcon.className = 'bi bi-plus';
    pIcon.setAttribute('aria-hidden', 'true');
    plus.appendChild(pIcon);
    plus.addEventListener('click', function () {
      cart.increment(item.id);
    });

    stepper.appendChild(minus);
    stepper.appendChild(val);
    stepper.appendChild(plus);

    var subtotal = document.createElement('span');
    subtotal.className = 'fw-bold text-brand text-nowrap';
    subtotal.textContent = isAvailable ? fmt(item.subtotal) : '₹0';

    bottom.appendChild(stepper);
    bottom.appendChild(subtotal);

    content.appendChild(top);
    content.appendChild(priceLine);
    content.appendChild(bottom);

    row.appendChild(img);
    row.appendChild(content);
    return row;
  }

  /* ------------------------------------------------------------------------
     Catalog Loading
  ------------------------------------------------------------------------ */
  async function fetchAndRenderCatalog() {
    var errorAlert = document.getElementById('catalogErrorAlert');
    var errorMsg = document.getElementById('catalogErrorMessage');
    if (errorAlert) errorAlert.classList.add('d-none');

    try {
      var result = await Products.loadProducts('data/products.csv');
      state.products = result.products;
      state.categories = Products.getCategories(state.products);

      var prodCount = document.getElementById('heroProductCount');
      var catCount = document.getElementById('heroCategoryCount');
      if (prodCount) prodCount.textContent = String(state.products.length);
      if (catCount) catCount.textContent = String(state.categories.length);

      if (result.warnings.length > 0 && window.console && console.warn) {
        console.warn('CSV validation warnings:', result.warnings);
      }

      cart.setCatalog(state.products);
      renderCategoryTiles();
      renderCategoryFilterBar();
      renderFooterCategories();
      renderSpotlightSections();
      renderCatalog();
    } catch (err) {
      state.products = [];
      state.categories = [];
      var grid = document.getElementById('productGrid');
      if (grid) grid.textContent = '';
      var cats = document.getElementById('categoriesGrid');
      if (cats) cats.textContent = '';
      var countText = document.getElementById('catalogCountText');
      if (countText) countText.textContent = 'Catalog unavailable';
      if (errorMsg) errorMsg.textContent = err.message || 'Unable to load products.csv.';
      if (errorAlert) errorAlert.classList.remove('d-none');
    }
  }

  /* ------------------------------------------------------------------------
     Wire Events & Initialize
  ------------------------------------------------------------------------ */
  function bindEvents() {
    // Scroll shadow on sticky header
    var header = document.getElementById('siteHeader');
    window.addEventListener(
      'scroll',
      function () {
        if (header) header.classList.toggle('scrolled', window.scrollY > 12);
      },
      { passive: true }
    );

    // Search form & live input
    var searchForm = document.getElementById('headerSearchForm');
    var searchInput = document.getElementById('searchInput');
    var searchClear = document.getElementById('searchClearBtn');

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var val = searchInput.value;
        if (searchClear) searchClear.classList.toggle('d-none', !val.trim());
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(function () {
          state.searchQuery = val;
          renderCatalog();
        }, 120);
      });
    }

    if (searchForm) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearTimeout(searchDebounceTimer);
        state.searchQuery = searchInput ? searchInput.value : '';
        renderCatalog();
        var catalog = document.getElementById('catalog');
        if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        setSearchQuery('');
        if (searchInput) searchInput.focus();
      });
    }

    // Promo banner category jump buttons (gracefully fall back to 'all' if a custom shop lacks that category)
    document.querySelectorAll('[data-jump-category]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetCat = btn.getAttribute('data-jump-category');
        var exists = state.categories.some(function (c) {
          return c.name.toLowerCase() === String(targetCat || '').toLowerCase();
        });
        selectCategoryAndScroll(exists ? targetCat : 'all', true);
      });
    });

    // Featured filter shortcut
    var filterFeatBtn = document.getElementById('filterFeaturedBtn');
    if (filterFeatBtn) {
      filterFeatBtn.addEventListener('click', function () {
        state.featuredOnly = true;
        syncToggleButtons();
        renderCatalog();
        var catalog = document.getElementById('catalog');
        if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Toggle buttons
    var featuredToggle = document.getElementById('featuredOnlyToggle');
    if (featuredToggle) {
      featuredToggle.addEventListener('click', function () {
        state.featuredOnly = !state.featuredOnly;
        syncToggleButtons();
        renderCatalog();
      });
    }

    var inStockToggle = document.getElementById('inStockOnlyToggle');
    if (inStockToggle) {
      inStockToggle.addEventListener('click', function () {
        state.inStockOnly = !state.inStockOnly;
        syncToggleButtons();
        renderCatalog();
      });
    }

    // Sort select
    var sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        state.sort = sortSelect.value;
        renderCatalog();
      });
    }

    // Reset buttons
    var clearAllBtn = document.getElementById('clearAllFiltersBtn');
    if (clearAllBtn) clearAllBtn.addEventListener('click', resetAllFilters);

    var emptyClearBtn = document.getElementById('emptyClearFiltersBtn');
    if (emptyClearBtn) emptyClearBtn.addEventListener('click', resetAllFilters);

    var retryBtn = document.getElementById('retryLoadBtn');
    if (retryBtn) retryBtn.addEventListener('click', fetchAndRenderCatalog);

    // Product detail modal fallback + controls
    var detailImg = document.getElementById('detailImage');
    if (detailImg) Products.attachImageFallback(detailImg, Products.DEFAULT_PLACEHOLDER_IMAGE);

    var detailMinus = document.getElementById('detailQtyMinus');
    var detailPlus = document.getElementById('detailQtyPlus');
    var detailInput = document.getElementById('detailQtyInput');
    var detailAdd = document.getElementById('detailAddToCartBtn');

    if (detailMinus && detailInput) {
      detailMinus.addEventListener('click', function () {
        var cur = Math.max(1, parseInt(detailInput.value, 10) || 1);
        detailInput.value = String(Math.max(1, cur - 1));
      });
    }
    if (detailPlus && detailInput) {
      detailPlus.addEventListener('click', function () {
        var cur = Math.max(1, parseInt(detailInput.value, 10) || 1);
        detailInput.value = String(Math.min(CartModule.MAX_QTY, cur + 1));
      });
    }
    if (detailInput) {
      detailInput.addEventListener('change', function () {
        var cur = parseInt(detailInput.value, 10);
        if (!Number.isFinite(cur) || cur < 1) cur = 1;
        if (cur > CartModule.MAX_QTY) cur = CartModule.MAX_QTY;
        detailInput.value = String(cur);
      });
    }
    if (detailAdd && detailInput) {
      detailAdd.addEventListener('click', function () {
        if (!state.activeDetailProduct) return;
        var qty = Math.min(CartModule.MAX_QTY, Math.max(1, parseInt(detailInput.value, 10) || 1));
        var res = cart.addItem(state.activeDetailProduct.id, qty);
        if (res.ok) {
          showToast(state.activeDetailProduct.name + ' (×' + qty + ') added to cart.', 'success');
          if (detailModalInstance) detailModalInstance.hide();
        }
      });
    }
  }

  function init() {
    applyStoreConfig();
    bindEvents();
    cart.onChange(renderCart);
    renderCart(cart.getSummary());

    Checkout.initCheckout({
      cart: cart,
      config: CONFIG,
      formatCurrency: Products.formatCurrency,
      whatsapp: WhatsApp,
      showToast: showToast
    });

    fetchAndRenderCatalog();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
