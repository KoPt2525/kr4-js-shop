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
    const initialTheme =
        typeof loadThemeFromStorage === 'function' ? loadThemeFromStorage() : 'light';
    applyTheme(initialTheme);

    const themeButton = document.querySelector('#theme-toggle');
    if (themeButton) {
        themeButton.addEventListener('click', () => {
            const nextTheme = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
            applyTheme(nextTheme);
            if (typeof saveThemeToStorage === 'function') {
                saveThemeToStorage(nextTheme);
            }
        });
    }
}

function updateDiagnosticBlock() {
    if (typeof products === 'undefined' || !Array.isArray(products)) {
        return;
    }

    const messageElement = document.querySelector('.js-message');
    const productOutputElement = document.querySelector('.product-output');

    if (messageElement) {
        messageElement.textContent =
            'Интерактивный каталог, корзина с расчётом через reduce и localStorage активны.';
    }

    if (productOutputElement) {
        const cartInfo =
            typeof calculateCartTotals === 'function'
                ? calculateCartTotals()
                : { totalCount: 0, finalTotal: 0 };
        const favCount = typeof getFavoriteIds === 'function' ? getFavoriteIds().length : 0;

        productOutputElement.textContent = [
            `Всего товаров в каталоге: ${products.length}`,
            `Товаров в наличии: ${countAvailableProducts(products)}`,
            `Средняя цена (с учётом скидок): ${formatPrice(calculateAveragePrice(products))}`,
            `В избранном: ${favCount} | В корзине: ${cartInfo.totalCount} шт. (${formatPrice(cartInfo.finalTotal)})`
        ].join('\n');
    }
}

function initProductDetailPage() {
    const detailRoot = document.querySelector('[data-product-detail]');
    if (!detailRoot || typeof products === 'undefined') {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const rawId = params.get('id');
    const notFoundBlock = document.querySelector('[data-product-not-found]');
    const specsSection = document.querySelector('[data-product-specs-section]');
    const asideInfo = document.querySelector('[data-product-aside]');
    const breadcrumbCurrent = document.querySelector('[data-product-breadcrumb]');

    let selectedProduct = null;
    if (rawId === null || rawId.trim() === '') {
        selectedProduct = products[0];
    } else {
        const parsedId = Number(rawId);
        if (Number.isInteger(parsedId) && parsedId > 0) {
            selectedProduct = findProductById(products, parsedId) || null;
        }
    }

    if (!selectedProduct) {
        document.title = 'Товар не найден — OnlyFollowers';
        if (breadcrumbCurrent) {
            breadcrumbCurrent.textContent = 'Товар не найден';
        }
        detailRoot.hidden = true;
        if (specsSection) {
            specsSection.hidden = true;
        }
        if (asideInfo) {
            asideInfo.hidden = true;
        }
        if (notFoundBlock) {
            notFoundBlock.hidden = false;
        }
        return;
    }

    detailRoot.hidden = false;
    if (notFoundBlock) {
        notFoundBlock.hidden = true;
    }

    document.title = `${selectedProduct.title} — OnlyFollowers`;

    if (breadcrumbCurrent) {
        breadcrumbCurrent.textContent = selectedProduct.title;
    }

    const badgeElement = detailRoot.querySelector('[data-product-badge]');
    if (badgeElement) {
        badgeElement.className = 'badge product__badge';
        if (selectedProduct.badgeType && selectedProduct.badgeText) {
            badgeElement.classList.add(`badge--${selectedProduct.badgeType}`);
            badgeElement.textContent = selectedProduct.badgeText;
            badgeElement.hidden = false;
        } else {
            badgeElement.hidden = true;
            badgeElement.textContent = '';
        }
    }

    const imageElement = detailRoot.querySelector('[data-product-image]');
    if (imageElement) {
        imageElement.src = selectedProduct.image;
        if (selectedProduct.imageSmall) {
            imageElement.srcset = `${selectedProduct.imageSmall} 300w, ${selectedProduct.image} 800w`;
        }
        imageElement.alt = selectedProduct.alt || selectedProduct.title;
    }

    const categoryElement = detailRoot.querySelector('[data-product-category]');
    if (categoryElement) {
        categoryElement.textContent = `Категория: ${selectedProduct.categoryLabel} · ★ ${selectedProduct.rating.toFixed(1)}`;
    }

    const titleElement = detailRoot.querySelector('[data-product-title]');
    if (titleElement) {
        titleElement.textContent = selectedProduct.title;
    }

    const descriptionElement = detailRoot.querySelector('[data-product-description]');
    if (descriptionElement) {
        descriptionElement.textContent =
            selectedProduct.fullDescription || selectedProduct.description;
    }

    const finalPrice = getEffectivePrice(selectedProduct);
    const priceElement = detailRoot.querySelector('[data-product-price]');
    if (priceElement) {
        if (selectedProduct.discountPercent > 0) {
            priceElement.textContent = `${formatPrice(finalPrice)} (скидка ${selectedProduct.discountPercent}%, старая цена ${formatPrice(selectedProduct.price)})`;
        } else {
            priceElement.textContent = formatPrice(finalPrice);
        }
    }

    const stockElement = detailRoot.querySelector('[data-product-stock]');
    if (stockElement) {
        stockElement.textContent = getProductStatus(selectedProduct);
        stockElement.classList.toggle('product__stock--unavailable', !selectedProduct.isAvailable);
    }

    const specCategory = document.querySelector('[data-spec-category]');
    const specPrice = document.querySelector('[data-spec-price]');
    const specRating = document.querySelector('[data-spec-rating]');
    const specStock = document.querySelector('[data-spec-stock]');
    const specLocation = document.querySelector('[data-spec-location]');

    if (specCategory) {
        specCategory.textContent = selectedProduct.categoryLabel;
    }
    if (specPrice) {
        specPrice.textContent = formatPrice(finalPrice);
    }
    if (specRating) {
        specRating.textContent = `${selectedProduct.rating.toFixed(1)} / 5.0`;
    }
    if (specStock) {
        specStock.textContent = getProductStatus(selectedProduct);
    }
    if (specLocation) {
        specLocation.textContent = selectedProduct.location || 'Япония';
    }

    const addToCartBtn = detailRoot.querySelector('[data-detail-add-cart]');
    const quickOrderBtn = detailRoot.querySelector('[data-detail-quick-order]');
    const favBtn = detailRoot.querySelector('[data-detail-favorite]');

    if (addToCartBtn) {
        if (!selectedProduct.isAvailable) {
            addToCartBtn.disabled = true;
            addToCartBtn.textContent = 'Продано';
        } else {
            addToCartBtn.disabled = false;
            addToCartBtn.textContent = 'Добавить в корзину';
            addToCartBtn.addEventListener('click', () => {
                if (typeof addToCart === 'function') {
                    const result = addToCart(selectedProduct.id, 1);
                    if (result && result.ok === false && result.reason === 'limit') {
                        showToast(`В корзине уже максимум (10 шт.) для «${selectedProduct.title}»`);
                    } else if (!result || result.ok !== false) {
                        showToast(`Добавлено в корзину: «${selectedProduct.title}»`);
                    }
                }
            });
        }
    }

    if (quickOrderBtn) {
        if (!selectedProduct.isAvailable) {
            quickOrderBtn.disabled = true;
        } else {
            quickOrderBtn.addEventListener('click', () => {
                if (typeof openOrderModal === 'function') {
                    openOrderModal(selectedProduct.id, quickOrderBtn);
                } else {
                    window.location.href = `order.html?product=${encodeURIComponent(selectedProduct.slug)}`;
                }
            });
        }
    }

    function syncDetailFavButton() {
        if (!favBtn || typeof isFavorite !== 'function') {
            return;
        }
        const active = isFavorite(selectedProduct.id);
        favBtn.setAttribute('aria-pressed', String(active));
        favBtn.textContent = active ? '♥ В избранном' : '♡ В избранное';
    }

    if (favBtn && typeof toggleFavorite === 'function') {
        syncDetailFavButton();
        favBtn.addEventListener('click', () => {
            const added = toggleFavorite(selectedProduct.id);
            syncDetailFavButton();
            showToast(
                added
                    ? `«${selectedProduct.title}» в избранном`
                    : `«${selectedProduct.title}» удалено из избранного`
            );
        });
    }
}

initThemeSwitcher();
updateDiagnosticBlock();
initProductDetailPage();
