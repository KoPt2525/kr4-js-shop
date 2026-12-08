// ============================================================================
// js/catalog.js — Поиск, фильтрация, сортировка, пагинация и рендер карточек
// ============================================================================

// 1. Текущее состояние всех фильтров каталога
const catalogState = {
    query: '',
    category: 'all',
    sort: 'default',
    priceFrom: null,
    priceTo: null,
    onlyAvailable: false,
    onlyFavorites: false,
    page: 1,
    perPage: 6
};

// ============================================================================
// 2. Чистые функции поиска, фильтрации и сортировки массива товаров
// ============================================================================

// Читает число из поля цены; для пустой строки возвращает null (фильтр не задан)
function parseOptionalPrice(rawValue) {
    const trimmed = String(rawValue ?? '').trim();
    if (trimmed === '') {
        return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
}

// Поиск по подстроке в названии или описании (без учёта регистра)
function searchProducts(productsList, query) {
    const normalizedQuery = String(query ?? '').trim().toLowerCase();
    if (normalizedQuery === '') {
        return productsList;
    }

    return productsList.filter((item) => {
        const inTitle = item.title.toLowerCase().includes(normalizedQuery);
        const inDescription = item.description.toLowerCase().includes(normalizedQuery);
        return inTitle || inDescription;
    });
}

// Фильтр по выбранной категории ('all' — все категории)
function filterProductsByCategory(productsList, category) {
    if (!category || category === 'all') {
        return productsList;
    }
    return productsList.filter((item) => item.category === category);
}

// Фильтр по диапазону итоговой цены (с учётом скидки на товар)
function filterProductsByPrice(productsList, priceFrom, priceTo) {
    return productsList.filter((item) => {
        const finalPrice = getEffectivePrice(item);
        if (priceFrom !== null && finalPrice < priceFrom) {
            return false;
        }
        if (priceTo !== null && finalPrice > priceTo) {
            return false;
        }
        return true;
    });
}

// Сортирует копию массива, не изменяя исходный массив products
function sortProducts(productsList, sortType) {
    const copy = [...productsList];

    if (sortType === 'price-asc') {
        return copy.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortType === 'price-desc') {
        return copy.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortType === 'title-asc') {
        return copy.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    }
    if (sortType === 'rating-desc') {
        return copy.sort((a, b) => b.rating - a.rating);
    }

    return copy;
}

// Главный конвейер: последовательно применяет все фильтры и сортировку
function getPreparedProducts(productsList, state) {
    let result = [...productsList];

    result = searchProducts(result, state.query);
    result = filterProductsByCategory(result, state.category);
    result = filterProductsByPrice(result, state.priceFrom, state.priceTo);

    if (state.onlyAvailable) {
        result = result.filter((item) => item.isAvailable);
    }
    if (state.onlyFavorites && typeof isFavorite === 'function') {
        result = result.filter((item) => isFavorite(item.id));
    }

    return sortProducts(result, state.sort);
}

// ============================================================================
// 3. Генерация DOM-карточки товара (createElement + textContent, без innerHTML)
// ============================================================================

function createCardElement(tagName, classNames = [], text = '') {
    const el = document.createElement(tagName);
    classNames.forEach((cls) => {
        if (cls) {
            el.classList.add(cls);
        }
    });
    if (text !== '') {
        el.textContent = text;
    }
    return el;
}

function createProductCard(item) {
    const card = createCardElement('article', [
        'product-card',
        item.isFeatured ? 'product-card--featured' : '',
        item.discountPercent > 0 ? 'product-card--discount' : '',
        !item.isAvailable ? 'product-card--unavailable' : ''
    ]);

    // Бейдж («Хит», «Новинка», «−10%»)
    if (item.badgeType && item.badgeText) {
        const badge = createCardElement(
            'span',
            ['badge', `badge--${item.badgeType}`, 'product-card__badge'],
            item.badgeText
        );
        card.append(badge);
    }

    // Кнопка избранного (♡ / ♥)
    if (typeof isFavorite === 'function') {
        const activeFav = isFavorite(item.id);
        const favBtn = createCardElement(
            'button',
            ['product-card__fav', activeFav ? 'product-card__fav--active' : ''],
            activeFav ? '♥' : '♡'
        );
        favBtn.type = 'button';
        favBtn.dataset.action = 'toggle-favorite';
        favBtn.dataset.productId = String(item.id);
        favBtn.setAttribute('aria-pressed', String(activeFav));
        favBtn.setAttribute(
            'aria-label',
            activeFav ? `Убрать «${item.title}» из избранного` : `Добавить «${item.title}» в избранное`
        );
        card.append(favBtn);
    }

    // Адаптивное изображение со ссылкой на карточку товара
    const imageLink = createCardElement('a', ['product-card__image-link']);
    imageLink.href = `product.html?id=${item.id}`;

    const image = createCardElement('img', ['product-card__image']);
    image.src = item.image;
    if (item.imageSmall) {
        image.srcset = `${item.imageSmall} 300w, ${item.image} 800w`;
        image.sizes = '(min-width: 1024px) 350px, (min-width: 600px) 50vw, 100vw';
    }
    image.alt = item.alt || item.title;
    image.width = 800;
    image.height = 1066;
    image.loading = 'lazy';
    imageLink.append(image);

    // Категория и рейтинг
    const metaRow = createCardElement('div', ['product-card__meta']);
    const categoryText = createCardElement('p', ['product-card__category'], item.categoryLabel);
    const ratingText = createCardElement('span', ['product-card__rating'], `★ ${item.rating.toFixed(1)}`);
    ratingText.setAttribute('aria-label', `Рейтинг ${item.rating} из 5`);
    metaRow.append(categoryText, ratingText);

    // Заголовок и краткое описание
    const title = createCardElement('h3', ['product-card__title']);
    const titleLink = createCardElement('a', ['product-card__title-link'], item.title);
    titleLink.href = `product.html?id=${item.id}`;
    title.append(titleLink);

    const description = createCardElement('p', ['product-card__description'], item.description);

    // Цена со скидкой и зачёркнутая старая цена
    const priceRow = createCardElement('div', ['product-card__price-row']);
    const priceText = createCardElement('p', ['product-card__price'], formatPrice(getEffectivePrice(item)));
    priceRow.append(priceText);

    if (item.discountPercent > 0) {
        const oldPrice = createCardElement('s', ['product-card__old-price'], formatPrice(item.price));
        priceRow.append(oldPrice);
    }

    // Статус наличия
    const statusClass = item.isAvailable
        ? 'product-card__status--available'
        : 'product-card__status--unavailable';
    const status = createCardElement('p', ['product-card__status', statusClass], getProductStatus(item));

    // Кнопки действий
    const actions = createCardElement('div', ['product-card__actions']);

    const cartBtn = createCardElement(
        'button',
        ['button', 'button--primary', 'product-card__button'],
        item.isAvailable ? 'В корзину' : 'Продано'
    );
    cartBtn.type = 'button';
    cartBtn.dataset.action = 'add-to-cart';
    cartBtn.dataset.productId = String(item.id);
    cartBtn.disabled = !item.isAvailable;

    const quickOrderBtn = createCardElement('button', ['button', 'button--secondary'], 'Заказать');
    quickOrderBtn.type = 'button';
    quickOrderBtn.dataset.action = 'quick-order';
    quickOrderBtn.dataset.productId = String(item.id);
    quickOrderBtn.disabled = !item.isAvailable;

    const detailsLink = createCardElement('a', ['button', 'button--secondary'], 'Подробнее');
    detailsLink.href = `product.html?id=${item.id}`;

    actions.append(cartBtn, quickOrderBtn, detailsLink);
    card.append(imageLink, metaRow, title, description, priceRow, status, actions);

    return card;
}

// ============================================================================
// 4. Делегирование кликов по кнопкам карточек (В корзину / Заказать / Избранное)
// ============================================================================

function handleCardContainerClick(event, onStateMutated) {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) {
        return;
    }

    const action = actionButton.dataset.action;
    const productId = Number(actionButton.dataset.productId);
    const selectedProduct = findProductById(products, productId);
    if (!selectedProduct) {
        return;
    }

    if (action === 'add-to-cart') {
        if (!selectedProduct.isAvailable || typeof addToCart !== 'function') {
            return;
        }
        const result = addToCart(selectedProduct.id, 1);
        if (typeof showToast === 'function') {
            const toastText =
                result && result.ok === false && result.reason === 'limit'
                    ? `В корзине уже максимум (10 шт.) для «${selectedProduct.title}»`
                    : `Добавлено в корзину: «${selectedProduct.title}»`;
            showToast(toastText);
        }
        return;
    }

    if (action === 'quick-order') {
        if (typeof openOrderModal === 'function') {
            openOrderModal(selectedProduct.id, actionButton);
        } else {
            window.location.href = `order.html?product=${encodeURIComponent(selectedProduct.slug)}`;
        }
        return;
    }

    if (action === 'toggle-favorite' && typeof toggleFavorite === 'function') {
        const added = toggleFavorite(selectedProduct.id);
        if (typeof showToast === 'function') {
            showToast(
                added
                    ? `«${selectedProduct.title}» в избранном`
                    : `«${selectedProduct.title}» удалено из избранного`
            );
        }
        if (typeof onStateMutated === 'function') {
            onStateMutated();
        }
    }
}

// ============================================================================
// 5. Отрисовка страницы каталога, пагинации и подключение обработчиков
// ============================================================================

function createPageButton(label, isCurrent, isDisabled, onClick) {
    const btn = createCardElement(
        'button',
        ['button', isCurrent ? 'button--primary' : 'button--secondary', 'pagination__button'],
        label
    );
    btn.type = 'button';
    btn.disabled = isDisabled;
    if (isCurrent) {
        btn.setAttribute('aria-current', 'page');
    }
    btn.addEventListener('click', onClick);
    return btn;
}

function renderPagination(paginationContainer, totalItems, onPageSelect) {
    if (!paginationContainer) {
        return;
    }

    paginationContainer.replaceChildren();
    const totalPages = Math.ceil(totalItems / catalogState.perPage);

    if (totalPages <= 1) {
        paginationContainer.hidden = true;
        return;
    }

    paginationContainer.hidden = false;

    paginationContainer.append(
        createPageButton('← Назад', false, catalogState.page <= 1, () => {
            onPageSelect(catalogState.page - 1);
        })
    );

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
        paginationContainer.append(
            createPageButton(String(pageNum), pageNum === catalogState.page, false, () => {
                onPageSelect(pageNum);
            })
        );
    }

    paginationContainer.append(
        createPageButton('Вперёд →', false, catalogState.page >= totalPages, () => {
            onPageSelect(catalogState.page + 1);
        })
    );
}

function initCatalogPage() {
    const productsContainer = document.querySelector('[data-products-container]');
    if (!productsContainer) {
        return;
    }

    const controls = {
        searchInput: document.querySelector('#catalog-search'),
        categoryFilter: document.querySelector('#category-filter'),
        sortSelect: document.querySelector('#sort-select'),
        priceFromInput: document.querySelector('#price-from'),
        priceToInput: document.querySelector('#price-to'),
        onlyAvailableInput: document.querySelector('#only-available'),
        onlyFavoritesInput: document.querySelector('#only-favorites'),
        perPageSelect: document.querySelector('#per-page-select'),
        filtersForm: document.querySelector('#catalog-filters-form'),
        catalogCount: document.querySelector('.catalog-count'),
        catalogEmpty: document.querySelector('.catalog-empty'),
        resetEmptyButton: document.querySelector('[data-reset-filters]'),
        paginationContainer: document.querySelector('[data-pagination-container]')
    };

    // Чтение стартовых параметров из URL (?category=..., #food, ?favorites=1)
    const urlParams = new URLSearchParams(window.location.search);
    const initialCategory = urlParams.get('category') || window.location.hash.replace('#', '').trim();

    if (initialCategory && Object.hasOwn(CATEGORIES, initialCategory) && initialCategory !== 'all') {
        catalogState.category = initialCategory;
        if (controls.categoryFilter) {
            controls.categoryFilter.value = initialCategory;
        }
    }

    if (urlParams.get('favorites') === '1') {
        catalogState.onlyFavorites = true;
        if (controls.onlyFavoritesInput) {
            controls.onlyFavoritesInput.checked = true;
        }
    }

    // Пересчёт и рендер карточек в соответствии с catalogState
    function updateCatalog(shouldScroll = false) {
        const prepared = getPreparedProducts(products, catalogState);
        const totalFound = prepared.length;
        const totalPages = Math.max(1, Math.ceil(totalFound / catalogState.perPage));

        if (catalogState.page > totalPages) {
            catalogState.page = totalPages;
        }

        const start = (catalogState.page - 1) * catalogState.perPage;
        const visibleItems = prepared.slice(start, start + catalogState.perPage);

        productsContainer.replaceChildren();
        visibleItems.forEach((item) => {
            productsContainer.append(createProductCard(item));
        });

        if (controls.catalogCount) {
            controls.catalogCount.textContent =
                totalFound > visibleItems.length
                    ? `Найдено товаров: ${totalFound} (показаны ${start + 1}–${start + visibleItems.length})`
                    : `Найдено товаров: ${totalFound}`;
        }

        if (controls.catalogEmpty) {
            controls.catalogEmpty.hidden = totalFound > 0;
        }

        renderPagination(controls.paginationContainer, totalFound, (nextPage) => {
            catalogState.page = nextPage;
            updateCatalog(true);
        });

        if (shouldScroll) {
            productsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // Полный сброс фильтров к начальному состоянию
    function resetAllFilters() {
        Object.assign(catalogState, {
            query: '',
            category: 'all',
            sort: 'default',
            priceFrom: null,
            priceTo: null,
            onlyAvailable: false,
            onlyFavorites: false,
            page: 1,
            perPage: 6
        });

        if (controls.searchInput) controls.searchInput.value = '';
        if (controls.categoryFilter) controls.categoryFilter.value = 'all';
        if (controls.sortSelect) controls.sortSelect.value = 'default';
        if (controls.perPageSelect) controls.perPageSelect.value = '6';
        if (controls.priceFromInput) controls.priceFromInput.value = '';
        if (controls.priceToInput) controls.priceToInput.value = '';
        if (controls.onlyAvailableInput) controls.onlyAvailableInput.checked = false;
        if (controls.onlyFavoritesInput) controls.onlyFavoritesInput.checked = false;

        if (window.location.search || window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname);
        }

        updateCatalog();
    }

    // Подписка на события элементов фильтрации и сортировки
    controls.searchInput?.addEventListener('input', (e) => {
        catalogState.query = e.target.value;
        catalogState.page = 1;
        updateCatalog();
    });

    controls.categoryFilter?.addEventListener('change', (e) => {
        catalogState.category = e.target.value;
        catalogState.page = 1;
        updateCatalog();
    });

    controls.sortSelect?.addEventListener('change', (e) => {
        catalogState.sort = e.target.value;
        catalogState.page = 1;
        updateCatalog();
    });

    controls.priceFromInput?.addEventListener('input', (e) => {
        catalogState.priceFrom = parseOptionalPrice(e.target.value);
        catalogState.page = 1;
        updateCatalog();
    });

    controls.priceToInput?.addEventListener('input', (e) => {
        catalogState.priceTo = parseOptionalPrice(e.target.value);
        catalogState.page = 1;
        updateCatalog();
    });

    controls.onlyAvailableInput?.addEventListener('change', (e) => {
        catalogState.onlyAvailable = e.target.checked;
        catalogState.page = 1;
        updateCatalog();
    });

    controls.onlyFavoritesInput?.addEventListener('change', (e) => {
        catalogState.onlyFavorites = e.target.checked;
        catalogState.page = 1;
        updateCatalog();
    });

    controls.perPageSelect?.addEventListener('change', (e) => {
        const parsed = Number(e.target.value);
        if (Number.isFinite(parsed) && parsed > 0) {
            catalogState.perPage = parsed;
            catalogState.page = 1;
            updateCatalog();
        }
    });

    controls.filtersForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        updateCatalog();
    });

    controls.filtersForm?.addEventListener('reset', (e) => {
        e.preventDefault();
        resetAllFilters();
    });

    controls.resetEmptyButton?.addEventListener('click', resetAllFilters);

    productsContainer.addEventListener('click', (e) => {
        handleCardContainerClick(e, () => updateCatalog());
    });

    updateCatalog();
}

// Секция «Популярные товары» на главной странице (index.html)
function initPopularProductsSection() {
    const popularContainer = document.querySelector('[data-popular-container]');
    if (!popularContainer) {
        return;
    }

    function renderPopular() {
        popularContainer.replaceChildren();
        products
            .filter((item) => item.isPopular)
            .forEach((item) => popularContainer.append(createProductCard(item)));
    }

    popularContainer.addEventListener('click', (e) => {
        handleCardContainerClick(e, renderPopular);
    });

    renderPopular();
}

if (typeof products !== 'undefined' && Array.isArray(products)) {
    initCatalogPage();
    initPopularProductsSection();
}
