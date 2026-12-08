// ============================================================================
// js/cart.js — Корзина, промокоды, избранное, расчёт через reduce и cart.html
// ============================================================================

const MAX_ITEM_QUANTITY = 10;

// 1. Текущее состояние в памяти (восстанавливается из localStorage при загрузке)
let cartItemsState = typeof loadCartFromStorage === 'function' ? loadCartFromStorage() : [];
let favoriteIdsState = typeof loadFavoritesFromStorage === 'function' ? loadFavoritesFromStorage() : [];
let activePromoCodeState = typeof loadPromoFromStorage === 'function' ? loadPromoFromStorage() : '';

// Короткая утилита безопасного создания DOM-элемента с классами и текстом
function createDomNode(tagName, classNames = [], text = '') {
    const element = document.createElement(tagName);
    classNames.forEach((cls) => {
        if (cls) {
            element.classList.add(cls);
        }
    });
    if (text !== '') {
        element.textContent = text;
    }
    return element;
}

// ============================================================================
// 2. Всплывающие уведомления (тосты без alert)
// ============================================================================

function showToast(message) {
    let toastHost = document.querySelector('.toast-host');
    if (!toastHost) {
        toastHost = createDomNode('div', ['toast-host']);
        toastHost.setAttribute('aria-live', 'polite');
        document.body.append(toastHost);
    }

    // Держим на экране не более 2 уведомлений одновременно
    while (toastHost.children.length >= 2) {
        toastHost.firstElementChild.remove();
    }

    const toast = createDomNode('div', ['toast'], message);
    toastHost.append(toast);

    window.setTimeout(() => {
        toast.classList.add('toast--hide');
        window.setTimeout(() => toast.remove(), 250);
    }, 2200);
}

// ============================================================================
// 3. Расчёт позиций и итоговой стоимости корзины через reduce()
// ============================================================================

function getCartItems() {
    return [...cartItemsState];
}

// Соединяет записи корзины { productId, quantity } с объектами товаров из data.js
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

        detailed.push({
            product: productItem,
            quantity: entry.quantity,
            unitBasePrice,
            unitFinalPrice,
            lineBaseTotal,
            lineFinalTotal,
            lineDiscount: lineBaseTotal - lineFinalTotal
        });
    });

    return detailed;
}

// Считает количество, скидки на товары, скидку по промокоду и итоговую сумму
function calculateCartTotals() {
    const items = getDetailedCartItems();

    const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const baseSubtotal = items.reduce((sum, item) => sum + item.lineBaseTotal, 0);
    const itemsDiscount = items.reduce((sum, item) => sum + item.lineDiscount, 0);
    const subtotalAfterItemsDiscount = items.reduce((sum, item) => sum + item.lineFinalTotal, 0);

    const promoInfo =
        activePromoCodeState && Object.hasOwn(PROMO_CODES, activePromoCodeState)
            ? PROMO_CODES[activePromoCodeState]
            : null;

    const promoPercent = promoInfo ? promoInfo.percent : 0;
    const promoDiscount = promoInfo
        ? Math.round((subtotalAfterItemsDiscount * promoPercent) / 100)
        : 0;

    return {
        items,
        totalCount,
        baseSubtotal,
        itemsDiscount,
        subtotalAfterItemsDiscount,
        promoCode: promoInfo ? promoInfo.code : '',
        promoPercent,
        promoDescription: promoInfo ? promoInfo.description : '',
        promoDiscount,
        finalTotal: Math.max(0, subtotalAfterItemsDiscount - promoDiscount)
    };
}

// ============================================================================
// 4. Изменение корзины и промокодов
// ============================================================================

// Сохраняет корзину и обновляет все связанные элементы интерфейса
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
        if (existing.quantity >= MAX_ITEM_QUANTITY) {
            return { ok: false, reason: 'limit', quantity: existing.quantity };
        }
        existing.quantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + quantityToAdd);
    } else {
        cartItemsState.push({
            productId: numericId,
            quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, quantityToAdd))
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

    existing.quantity = Math.min(MAX_ITEM_QUANTITY, nextQuantity);
    persistAndSyncCart();
}

function removeFromCart(productId) {
    const numericId = Number(productId);
    cartItemsState = cartItemsState.filter((item) => item.productId !== numericId);

    // Если в корзине не осталось товаров — сбрасываем активный промокод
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

// ============================================================================
// 5. Избранное и счётчики в шапке сайта
// ============================================================================

function isFavorite(productId) {
    return favoriteIdsState.includes(Number(productId));
}

function getFavoriteIds() {
    return [...favoriteIdsState];
}

function toggleFavorite(productId) {
    const numericId = Number(productId);
    const alreadyInFavorites = favoriteIdsState.includes(numericId);

    if (alreadyInFavorites) {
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

    return !alreadyInFavorites;
}

function updateHeaderCounters() {
    const totals = calculateCartTotals();

    document.querySelectorAll('[data-cart-count]').forEach((el) => {
        el.textContent = String(totals.totalCount);
    });

    document.querySelectorAll('[data-favorites-count]').forEach((el) => {
        el.textContent = String(favoriteIdsState.length);
    });
}

// ============================================================================
// 6. Отрисовка и события страницы корзины (cart.html)
// ============================================================================

function createSummaryRow(label, valueText, modifierClass = '') {
    const row = createDomNode('div', ['cart-summary__row', modifierClass]);
    const labelSpan = createDomNode('span', [], label);
    const valueStrong = createDomNode('strong', [], valueText);

    row.append(labelSpan, valueStrong);
    return row;
}

function createCartItemElement(itemData) {
    const { product: item, quantity, unitFinalPrice, unitBasePrice, lineFinalTotal } = itemData;

    const article = createDomNode('article', ['cart-item']);

    // Превью фотографии
    const imgLink = createDomNode('a', ['cart-item__media']);
    imgLink.href = `product.html?id=${item.id}`;

    const img = createDomNode('img', ['cart-item__image']);
    img.src = item.imageSmall || item.image;
    img.alt = item.alt || item.title;
    img.width = 160;
    img.height = 120;
    imgLink.append(img);

    // Описание и цена за штуку
    const info = createDomNode('div', ['cart-item__info']);
    const title = createDomNode('h3', ['cart-item__title']);
    const titleLink = createDomNode('a', [], item.title);
    titleLink.href = `product.html?id=${item.id}`;
    title.append(titleLink);

    const category = createDomNode('p', ['cart-item__meta'], `Категория: ${item.categoryLabel}`);
    const priceLabel =
        item.discountPercent > 0
            ? `Цена за шт.: ${formatPrice(unitFinalPrice)} (вместо ${formatPrice(unitBasePrice)}, −${item.discountPercent}%)`
            : `Цена за шт.: ${formatPrice(unitFinalPrice)}`;
    const unitPrice = createDomNode('p', ['cart-item__unit-price'], priceLabel);

    info.append(title, category, unitPrice);

    // Кнопки управления количеством и удаления
    const controls = createDomNode('div', ['cart-item__controls']);
    const qtyGroup = createDomNode('div', ['cart-item__qty']);

    const minusBtn = createDomNode('button', ['button', 'button--secondary', 'cart-item__qty-btn'], '−');
    minusBtn.type = 'button';
    minusBtn.dataset.cartAction = 'decrease';
    minusBtn.dataset.productId = String(item.id);
    minusBtn.setAttribute('aria-label', `Уменьшить количество «${item.title}»`);

    const qtyValue = createDomNode('span', ['cart-item__qty-value'], `${quantity} шт.`);

    const plusBtn = createDomNode('button', ['button', 'button--secondary', 'cart-item__qty-btn'], '+');
    plusBtn.type = 'button';
    plusBtn.dataset.cartAction = 'increase';
    plusBtn.dataset.productId = String(item.id);
    plusBtn.disabled = quantity >= MAX_ITEM_QUANTITY;
    plusBtn.setAttribute('aria-label', `Увеличить количество «${item.title}»`);

    qtyGroup.append(minusBtn, qtyValue, plusBtn);

    const lineTotal = createDomNode('p', ['cart-item__total'], formatPrice(lineFinalTotal));

    const removeBtn = createDomNode('button', ['button', 'button--secondary', 'cart-item__remove'], 'Удалить');
    removeBtn.type = 'button';
    removeBtn.dataset.cartAction = 'remove';
    removeBtn.dataset.productId = String(item.id);

    controls.append(qtyGroup, lineTotal, removeBtn);
    article.append(imgLink, info, controls);
    return article;
}

function renderCartPage() {
    const cartContainer = document.querySelector('[data-cart-container]');
    if (!cartContainer) {
        return;
    }

    const cartSummaryBox = document.querySelector('[data-cart-summary]');
    const cartEmptyBox = document.querySelector('[data-cart-empty]');
    const cartContentWrapper = document.querySelector('[data-cart-content]');
    const promoInput = document.querySelector('#promo-code-input');
    const promoMessage = document.querySelector('#promo-message');
    const promoResetBtn = document.querySelector('#promo-reset-button');

    const totals = calculateCartTotals();
    cartContainer.replaceChildren();

    // Пустое состояние корзины
    if (totals.items.length === 0) {
        if (cartEmptyBox) {
            cartEmptyBox.hidden = false;
        }
        if (cartContentWrapper) {
            cartContentWrapper.hidden = true;
        }
        if (promoInput) {
            promoInput.value = '';
        }
        if (promoMessage) {
            promoMessage.textContent = '';
            promoMessage.classList.remove('form-message--error', 'form-message--success');
        }
        if (promoResetBtn) {
            promoResetBtn.hidden = true;
        }
        return;
    }

    if (cartEmptyBox) {
        cartEmptyBox.hidden = true;
    }
    if (cartContentWrapper) {
        cartContentWrapper.hidden = false;
    }

    // Рендер карточек товаров в корзине
    totals.items.forEach((itemData) => {
        cartContainer.append(createCartItemElement(itemData));
    });

    // Рендер блока расчёта стоимости
    if (cartSummaryBox) {
        cartSummaryBox.replaceChildren();
        cartSummaryBox.append(
            createSummaryRow('Товаров в корзине:', `${totals.totalCount} шт.`),
            createSummaryRow('Сумма без скидок:', formatPrice(totals.baseSubtotal))
        );

        if (totals.itemsDiscount > 0) {
            cartSummaryBox.append(
                createSummaryRow('Скидка на товары:', `−${formatPrice(totals.itemsDiscount)}`, 'cart-summary__row--discount')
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

    // Делегирование кликов по кнопкам +, − и Удалить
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
