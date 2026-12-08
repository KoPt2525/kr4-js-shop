// ============================================================================
// js/main.js — Тёмная тема, сводка на главной и динамическая страница товара
// ============================================================================

// ============================================================================
// 1. Переключатель светлой / тёмной темы с сохранением в localStorage
// ============================================================================

function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('theme-dark', isDark);
    document.body.classList.toggle('theme-dark', isDark);

    const themeButton = document.querySelector('#theme-toggle');
    if (themeButton) {
        themeButton.setAttribute('aria-pressed', String(isDark));
        themeButton.textContent = isDark ? '☀ Светлая' : '☾ Тёмная';
    }
}

function initThemeSwitcher() {
    const savedTheme = typeof loadThemeFromStorage === 'function' ? loadThemeFromStorage() : 'light';
    applyTheme(savedTheme);

    const themeButton = document.querySelector('#theme-toggle');
    themeButton?.addEventListener('click', () => {
        const nextTheme = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
        applyTheme(nextTheme);
        if (typeof saveThemeToStorage === 'function') {
            saveThemeToStorage(nextTheme);
        }
    });
}

// ============================================================================
// 2. Диагностический блок сводки на главной странице (index.html)
// ============================================================================

function updateDiagnosticBlock() {
    if (typeof products === 'undefined' || !Array.isArray(products)) {
        return;
    }

    const messageEl = document.querySelector('.js-message');
    const outputEl = document.querySelector('.product-output');

    if (messageEl) {
        messageEl.textContent =
            'Интерактивный каталог, корзина с расчётом через reduce и localStorage активны.';
    }

    if (outputEl) {
        const cartInfo =
            typeof calculateCartTotals === 'function'
                ? calculateCartTotals()
                : { totalCount: 0, finalTotal: 0 };
        const favCount = typeof getFavoriteIds === 'function' ? getFavoriteIds().length : 0;

        outputEl.textContent = [
            `Всего товаров в каталоге: ${products.length}`,
            `Товаров в наличии: ${countAvailableProducts(products)}`,
            `Средняя цена (с учётом скидок): ${formatPrice(calculateAveragePrice(products))}`,
            `В избранном: ${favCount} | В корзине: ${cartInfo.totalCount} шт. (${formatPrice(cartInfo.finalTotal)})`
        ].join('\n');
    }
}

// ============================================================================
// 3. Динамическое заполнение страницы товара (product.html?id=...)
// ============================================================================

function setText(selector, text, root = document) {
    const el = root.querySelector(selector);
    if (el) {
        el.textContent = text;
    }
}

function initProductDetailPage() {
    const detailRoot = document.querySelector('[data-product-detail]');
    if (!detailRoot || typeof products === 'undefined') {
        return;
    }

    const rawId = new URLSearchParams(window.location.search).get('id');
    const notFoundBlock = document.querySelector('[data-product-not-found]');
    const specsSection = document.querySelector('[data-product-specs-section]');
    const asideInfo = document.querySelector('[data-product-aside]');

    // Если параметр ?id не передан — открываем первый товар; если передан неверный — 404-блок
    let item = null;
    if (rawId === null || rawId.trim() === '') {
        item = products[0];
    } else {
        const parsedId = Number(rawId);
        if (Number.isInteger(parsedId) && parsedId > 0) {
            item = findProductById(products, parsedId) || null;
        }
    }

    if (!item) {
        document.title = 'Товар не найден — OnlyFollowers';
        setText('[data-product-breadcrumb]', 'Товар не найден');
        detailRoot.hidden = true;
        if (specsSection) specsSection.hidden = true;
        if (asideInfo) asideInfo.hidden = true;
        if (notFoundBlock) notFoundBlock.hidden = false;
        return;
    }

    detailRoot.hidden = false;
    if (notFoundBlock) notFoundBlock.hidden = true;

    // Заголовок вкладки, хлебные крошки и бейдж
    document.title = `${item.title} — OnlyFollowers`;
    setText('[data-product-breadcrumb]', item.title);

    const badgeEl = detailRoot.querySelector('[data-product-badge]');
    if (badgeEl) {
        badgeEl.className = 'badge product__badge';
        if (item.badgeType && item.badgeText) {
            badgeEl.classList.add(`badge--${item.badgeType}`);
            badgeEl.textContent = item.badgeText;
            badgeEl.hidden = false;
        } else {
            badgeEl.hidden = true;
            badgeEl.textContent = '';
        }
    }

    // Изображение и основная информация
    const imageEl = detailRoot.querySelector('[data-product-image]');
    if (imageEl) {
        imageEl.src = item.image;
        if (item.imageSmall) {
            imageEl.srcset = `${item.imageSmall} 300w, ${item.image} 800w`;
        }
        imageEl.alt = item.alt || item.title;
    }

    const finalPrice = getEffectivePrice(item);
    const priceLabel =
        item.discountPercent > 0
            ? `${formatPrice(finalPrice)} (скидка ${item.discountPercent}%, старая цена ${formatPrice(item.price)})`
            : formatPrice(finalPrice);

    setText('[data-product-category]', `Категория: ${item.categoryLabel} · ★ ${item.rating.toFixed(1)}`, detailRoot);
    setText('[data-product-title]', item.title, detailRoot);
    setText('[data-product-description]', item.fullDescription || item.description, detailRoot);
    setText('[data-product-price]', priceLabel, detailRoot);

    const stockEl = detailRoot.querySelector('[data-product-stock]');
    if (stockEl) {
        stockEl.textContent = getProductStatus(item);
        stockEl.classList.toggle('product__stock--unavailable', !item.isAvailable);
    }

    // Таблица характеристик
    setText('[data-spec-category]', item.categoryLabel);
    setText('[data-spec-price]', formatPrice(finalPrice));
    setText('[data-spec-rating]', `${item.rating.toFixed(1)} / 5.0`);
    setText('[data-spec-stock]', getProductStatus(item));
    setText('[data-spec-location]', item.location || 'Япония');

    // Кнопки «Добавить в корзину», «Быстрый заказ» и «В избранное»
    const addToCartBtn = detailRoot.querySelector('[data-detail-add-cart]');
    const quickOrderBtn = detailRoot.querySelector('[data-detail-quick-order]');
    const favBtn = detailRoot.querySelector('[data-detail-favorite]');

    if (addToCartBtn) {
        addToCartBtn.disabled = !item.isAvailable;
        addToCartBtn.textContent = item.isAvailable ? 'Добавить в корзину' : 'Продано';

        if (item.isAvailable) {
            addToCartBtn.addEventListener('click', () => {
                if (typeof addToCart !== 'function') return;
                const res = addToCart(item.id, 1);
                const msg =
                    res && res.ok === false && res.reason === 'limit'
                        ? `В корзине уже максимум (10 шт.) для «${item.title}»`
                        : `Добавлено в корзину: «${item.title}»`;
                showToast(msg);
            });
        }
    }

    if (quickOrderBtn) {
        quickOrderBtn.disabled = !item.isAvailable;
        if (item.isAvailable) {
            quickOrderBtn.addEventListener('click', () => {
                if (typeof openOrderModal === 'function') {
                    openOrderModal(item.id, quickOrderBtn);
                } else {
                    window.location.href = `order.html?product=${encodeURIComponent(item.slug)}`;
                }
            });
        }
    }

    if (favBtn && typeof toggleFavorite === 'function' && typeof isFavorite === 'function') {
        const syncFavLabel = () => {
            const active = isFavorite(item.id);
            favBtn.setAttribute('aria-pressed', String(active));
            favBtn.textContent = active ? '♥ В избранном' : '♡ В избранное';
        };

        syncFavLabel();
        favBtn.addEventListener('click', () => {
            const added = toggleFavorite(item.id);
            syncFavLabel();
            showToast(added ? `«${item.title}» в избранном` : `«${item.title}» удалено из избранного`);
        });
    }
}

initThemeSwitcher();
updateDiagnosticBlock();
initProductDetailPage();
