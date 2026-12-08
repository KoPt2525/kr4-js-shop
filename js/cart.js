let cartItemsState = typeof loadCartFromStorage === 'function' ? loadCartFromStorage() : [];
let favoriteIdsState = typeof loadFavoritesFromStorage === 'function' ? loadFavoritesFromStorage() : [];
let activePromoCodeState = typeof loadPromoFromStorage === 'function' ? loadPromoFromStorage() : '';

function showToast(message) {
    let toastHost = document.querySelector('.toast-host');
    if (!toastHost) {
        toastHost = document.createElement('div');
        toastHost.classList.add('toast-host');
        toastHost.setAttribute('aria-live', 'polite');
        document.body.append(toastHost);
    }

    while (toastHost.children.length >= 2) {
        toastHost.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.classList.add('toast');
    toast.textContent = message;
    toastHost.append(toast);

    window.setTimeout(() => {
        toast.classList.add('toast--hide');
        window.setTimeout(() => {
            toast.remove();
        }, 250);
    }, 2200);
}

function getCartItems() {
    return [...cartItemsState];
}

function getDetailedCartItems() {
    const detailed = [];
    cartItemsState.forEach((entry) => {
        const productItem = findProductById(products, entry.productId);
        if (!productItem) {
            return;
        }
        const unitBasePrice = productItem.price;
        const unitFinalPrice = getEffectivePrice(productItem);
        const lineBaseTotal = unitBasePrice * entry.quantity;
        const lineFinalTotal = unitFinalPrice * entry.quantity;
        const lineDiscount = lineBaseTotal - lineFinalTotal;

        detailed.push({
            product: productItem,
            quantity: entry.quantity,
            unitBasePrice,
            unitFinalPrice,
            lineBaseTotal,
            lineFinalTotal,
            lineDiscount
        });
    });
    return detailed;
}

function calculateCartTotals() {
    const detailedItems = getDetailedCartItems();

    const totalCount = detailedItems.reduce((sum, item) => sum + item.quantity, 0);
    const baseSubtotal = detailedItems.reduce((sum, item) => sum + item.lineBaseTotal, 0);
    const itemsDiscount = detailedItems.reduce((sum, item) => sum + item.lineDiscount, 0);
    const subtotalAfterItemsDiscount = detailedItems.reduce(
        (sum, item) => sum + item.lineFinalTotal,
        0
    );

    const promoInfo =
        activePromoCodeState && Object.hasOwn(PROMO_CODES, activePromoCodeState)
            ? PROMO_CODES[activePromoCodeState]
            : null;

    const promoPercent = promoInfo ? promoInfo.percent : 0;
    const promoDiscount = promoInfo
        ? Math.round((subtotalAfterItemsDiscount * promoPercent) / 100)
        : 0;

    const finalTotal = Math.max(0, subtotalAfterItemsDiscount - promoDiscount);

    return {
        items: detailedItems,
        totalCount,
        baseSubtotal,
        itemsDiscount,
        subtotalAfterItemsDiscount,
        promoCode: promoInfo ? promoInfo.code : '',
        promoPercent,
        promoDescription: promoInfo ? promoInfo.description : '',
        promoDiscount,
        finalTotal
    };
}

function persistAndSyncCart() {
    if (typeof saveCartToStorage === 'function') {
        saveCartToStorage(cartItemsState);
    }
    updateHeaderCounters();
    renderCartPage();
    if (typeof updateDiagnosticBlock === 'function') {
        updateDiagnosticBlock();
    }
}

function addToCart(productId, quantityToAdd = 1) {
    const numericId = Number(productId);
    const productItem = findProductById(products, numericId);
    if (!productItem || !productItem.isAvailable) {
        return { ok: false, reason: 'unavailable' };
    }

    const existing = cartItemsState.find((item) => item.productId === numericId);
    if (existing) {
        if (existing.quantity >= 10) {
            return { ok: false, reason: 'limit', quantity: existing.quantity };
        }
        existing.quantity = Math.min(10, existing.quantity + quantityToAdd);
    } else {
        cartItemsState.push({
            productId: numericId,
            quantity: Math.min(10, Math.max(1, quantityToAdd))
        });
    }

    persistAndSyncCart();
    return { ok: true };
}

function changeCartItemQuantity(productId, delta) {
    const numericId = Number(productId);
    const existing = cartItemsState.find((item) => item.productId === numericId);
    if (!existing) {
        return;
    }

    const nextQuantity = existing.quantity + delta;
    if (nextQuantity <= 0) {
        removeFromCart(numericId);
        return;
    }

    existing.quantity = Math.min(10, nextQuantity);
    persistAndSyncCart();
}

function removeFromCart(productId) {
    const numericId = Number(productId);
    cartItemsState = cartItemsState.filter((item) => item.productId !== numericId);
    if (cartItemsState.length === 0 && activePromoCodeState) {
        activePromoCodeState = '';
        if (typeof savePromoToStorage === 'function') {
            savePromoToStorage('');
        }
    }
    persistAndSyncCart();
}

function clearCart() {
    cartItemsState = [];
    activePromoCodeState = '';
    if (typeof savePromoToStorage === 'function') {
        savePromoToStorage('');
    }
    persistAndSyncCart();
}

function applyPromoCode(rawCode) {
    const normalized = String(rawCode ?? '').trim().toUpperCase();
    if (normalized === '') {
        return { ok: false, message: 'Введите промокод (например, JAPAN10 или FUJI15).' };
    }

    if (!Object.hasOwn(PROMO_CODES, normalized)) {
        return { ok: false, message: 'Промокод не найден. Доступны: JAPAN10, FUJI15.' };
    }

    activePromoCodeState = normalized;
    if (typeof savePromoToStorage === 'function') {
        savePromoToStorage(activePromoCodeState);
    }
    persistAndSyncCart();

    return {
        ok: true,
        message: `Промокод ${normalized} применён (${PROMO_CODES[normalized].description}).`
    };
}

function resetPromoCode() {
    activePromoCodeState = '';
    if (typeof savePromoToStorage === 'function') {
        savePromoToStorage('');
    }
    persistAndSyncCart();
}

function isFavorite(productId) {
    return favoriteIdsState.includes(Number(productId));
}

function getFavoriteIds() {
    return [...favoriteIdsState];
}

function toggleFavorite(productId) {
    const numericId = Number(productId);
    const exists = favoriteIdsState.includes(numericId);

    if (exists) {
        favoriteIdsState = favoriteIdsState.filter((id) => id !== numericId);
    } else {
        favoriteIdsState.push(numericId);
    }

    if (typeof saveFavoritesToStorage === 'function') {
        saveFavoritesToStorage(favoriteIdsState);
    }
    updateHeaderCounters();
    if (typeof updateDiagnosticBlock === 'function') {
        updateDiagnosticBlock();
    }

    return !exists;
}

function updateHeaderCounters() {
    const totals = calculateCartTotals();

    document.querySelectorAll('[data-cart-count]').forEach((counterElement) => {
        counterElement.textContent = String(totals.totalCount);
    });

    document.querySelectorAll('[data-favorites-count]').forEach((favElement) => {
        favElement.textContent = String(favoriteIdsState.length);
    });
}

function createSummaryRow(label, valueText, modifierClass = '') {
    const row = document.createElement('div');
    row.classList.add('cart-summary__row');
    if (modifierClass) {
        row.classList.add(modifierClass);
    }

    const labelSpan = document.createElement('span');
    labelSpan.textContent = label;

    const valueSpan = document.createElement('strong');
    valueSpan.textContent = valueText;

    row.append(labelSpan, valueSpan);
    return row;
}

function createCartItemElement(itemData) {
    const { product: productItem, quantity, unitFinalPrice, unitBasePrice, lineFinalTotal } = itemData;

    const article = document.createElement('article');
    article.classList.add('cart-item');

    const imgLink = document.createElement('a');
    imgLink.href = `product.html?id=${productItem.id}`;
    imgLink.classList.add('cart-item__media');

    const img = document.createElement('img');
    img.classList.add('cart-item__image');
    img.src = productItem.imageSmall || productItem.image;
    img.alt = productItem.alt || productItem.title;
    img.width = 160;
    img.height = 120;
    imgLink.append(img);

    const info = document.createElement('div');
    info.classList.add('cart-item__info');

    const title = document.createElement('h3');
    title.classList.add('cart-item__title');
    const titleLink = document.createElement('a');
    titleLink.href = `product.html?id=${productItem.id}`;
    titleLink.textContent = productItem.title;
    title.append(titleLink);

    const category = document.createElement('p');
    category.classList.add('cart-item__meta');
    category.textContent = `Категория: ${productItem.categoryLabel}`;

    const unitPriceText = document.createElement('p');
    unitPriceText.classList.add('cart-item__unit-price');
    if (productItem.discountPercent > 0) {
        unitPriceText.textContent = `Цена за шт.: ${formatPrice(unitFinalPrice)} (вместо ${formatPrice(unitBasePrice)}, −${productItem.discountPercent}%)`;
    } else {
        unitPriceText.textContent = `Цена за шт.: ${formatPrice(unitFinalPrice)}`;
    }

    info.append(title, category, unitPriceText);

    const controls = document.createElement('div');
    controls.classList.add('cart-item__controls');

    const qtyGroup = document.createElement('div');
    qtyGroup.classList.add('cart-item__qty');

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.classList.add('button', 'button--secondary', 'cart-item__qty-btn');
    minusBtn.dataset.cartAction = 'decrease';
    minusBtn.dataset.productId = String(productItem.id);
    minusBtn.setAttribute('aria-label', `Уменьшить количество «${productItem.title}»`);
    minusBtn.textContent = '−';

    const qtyValue = document.createElement('span');
    qtyValue.classList.add('cart-item__qty-value');
    qtyValue.textContent = `${quantity} шт.`;

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.classList.add('button', 'button--secondary', 'cart-item__qty-btn');
    plusBtn.dataset.cartAction = 'increase';
    plusBtn.dataset.productId = String(productItem.id);
    plusBtn.disabled = quantity >= 10;
    plusBtn.setAttribute('aria-label', `Увеличить количество «${productItem.title}»`);
    plusBtn.textContent = '+';

    qtyGroup.append(minusBtn, qtyValue, plusBtn);

    const lineTotal = document.createElement('p');
    lineTotal.classList.add('cart-item__total');
    lineTotal.textContent = formatPrice(lineFinalTotal);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.classList.add('button', 'button--secondary', 'cart-item__remove');
    removeBtn.dataset.cartAction = 'remove';
    removeBtn.dataset.productId = String(productItem.id);
    removeBtn.textContent = 'Удалить';

    controls.append(qtyGroup, lineTotal, removeBtn);
    article.append(imgLink, info, controls);

    return article;
}

function renderCartPage() {
    const cartContainer = document.querySelector('[data-cart-container]');
    const cartSummaryBox = document.querySelector('[data-cart-summary]');
    const cartEmptyBox = document.querySelector('[data-cart-empty]');
    const cartContentWrapper = document.querySelector('[data-cart-content]');

    if (!cartContainer) {
        return;
    }

    const totals = calculateCartTotals();
    cartContainer.replaceChildren();

    if (totals.items.length === 0) {
        if (cartEmptyBox) {
            cartEmptyBox.hidden = false;
        }
        if (cartContentWrapper) {
            cartContentWrapper.hidden = true;
        }
        const promoInputEmpty = document.querySelector('#promo-code-input');
        const promoMessageEmpty = document.querySelector('#promo-message');
        const promoResetEmpty = document.querySelector('#promo-reset-button');
        if (promoInputEmpty) {
            promoInputEmpty.value = '';
        }
        if (promoMessageEmpty) {
            promoMessageEmpty.textContent = '';
            promoMessageEmpty.classList.remove('form-message--error', 'form-message--success');
        }
        if (promoResetEmpty) {
            promoResetEmpty.hidden = true;
        }
        return;
    }

    if (cartEmptyBox) {
        cartEmptyBox.hidden = true;
    }
    if (cartContentWrapper) {
        cartContentWrapper.hidden = false;
    }

    totals.items.forEach((itemData) => {
        cartContainer.append(createCartItemElement(itemData));
    });

    if (cartSummaryBox) {
        cartSummaryBox.replaceChildren();

        cartSummaryBox.append(
            createSummaryRow('Товаров в корзине:', `${totals.totalCount} шт.`),
            createSummaryRow('Сумма без скидок:', formatPrice(totals.baseSubtotal))
        );

        if (totals.itemsDiscount > 0) {
            cartSummaryBox.append(
                createSummaryRow(
                    'Скидка на товары:',
                    `−${formatPrice(totals.itemsDiscount)}`,
                    'cart-summary__row--discount'
                )
            );
        }

        if (totals.promoDiscount > 0) {
            cartSummaryBox.append(
                createSummaryRow(
                    `Промокод ${totals.promoCode} (−${totals.promoPercent}%):`,
                    `−${formatPrice(totals.promoDiscount)}`,
                    'cart-summary__row--discount'
                )
            );
        }

        cartSummaryBox.append(
            createSummaryRow('Итого к оплате:', formatPrice(totals.finalTotal), 'cart-summary__row--total')
        );
    }

    const promoInput = document.querySelector('#promo-code-input');
    const promoResetBtn = document.querySelector('#promo-reset-button');
    if (promoInput && totals.promoCode) {
        promoInput.value = totals.promoCode;
    }
    if (promoResetBtn) {
        promoResetBtn.hidden = !totals.promoCode;
    }
}

function initCartPageEvents() {
    const cartContainer = document.querySelector('[data-cart-container]');
    if (!cartContainer) {
        return;
    }

    cartContainer.addEventListener('click', (event) => {
        const button = event.target.closest('[data-cart-action]');
        if (!button) {
            return;
        }

        const action = button.dataset.cartAction;
        const productId = Number(button.dataset.productId);

        if (action === 'increase') {
            changeCartItemQuantity(productId, 1);
        } else if (action === 'decrease') {
            changeCartItemQuantity(productId, -1);
        } else if (action === 'remove') {
            removeFromCart(productId);
            showToast('Товар удалён из корзины');
        }
    });

    const clearCartButton = document.querySelector('#clear-cart-button');
    if (clearCartButton) {
        clearCartButton.addEventListener('click', () => {
            clearCart();
            const promoStatus = document.querySelector('#promo-message');
            if (promoStatus) {
                promoStatus.textContent = '';
            }
            showToast('Корзина очищена');
        });
    }

    const promoForm = document.querySelector('#promo-form');
    const promoInput = document.querySelector('#promo-code-input');
    const promoMessage = document.querySelector('#promo-message');
    const promoResetBtn = document.querySelector('#promo-reset-button');

    if (promoForm && promoInput) {
        promoForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const result = applyPromoCode(promoInput.value);
            if (promoMessage) {
                promoMessage.textContent = result.message;
                promoMessage.classList.toggle('form-message--success', result.ok);
                promoMessage.classList.toggle('form-message--error', !result.ok);
            }
        });
    }

    if (promoResetBtn) {
        promoResetBtn.addEventListener('click', () => {
            resetPromoCode();
            if (promoInput) {
                promoInput.value = '';
            }
            if (promoMessage) {
                promoMessage.textContent = 'Промокод отменён.';
                promoMessage.classList.remove('form-message--error', 'form-message--success');
            }
        });
    }

    renderCartPage();
}

updateHeaderCounters();
initCartPageEvents();
