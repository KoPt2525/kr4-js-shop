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

function parseOptionalPrice(rawValue) {
    const trimmed = String(rawValue ?? '').trim();
    if (trimmed === '') {
        return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
        return null;
    }
    return parsed;
}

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

function filterProductsByCategory(productsList, category) {
    if (!category || category === 'all') {
        return productsList;
    }

    return productsList.filter((item) => item.category === category);
}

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

function sortProducts(productsList, sortType) {
    const productsCopy = [...productsList];

    if (sortType === 'price-asc') {
        return productsCopy.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }

    if (sortType === 'price-desc') {
        return productsCopy.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }

    if (sortType === 'title-asc') {
        return productsCopy.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    }

    if (sortType === 'rating-desc') {
        return productsCopy.sort((a, b) => b.rating - a.rating);
    }

    return productsCopy;
}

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

    result = sortProducts(result, state.sort);

    return result;
}

function createProductCard(productItem) {
    const card = document.createElement('article');
    card.classList.add('product-card');

    if (productItem.isFeatured) {
        card.classList.add('product-card--featured');
    }
    if (productItem.discountPercent > 0) {
        card.classList.add('product-card--discount');
    }
    if (!productItem.isAvailable) {
        card.classList.add('product-card--unavailable');
    }

    if (productItem.badgeType && productItem.badgeText) {
        const badge = document.createElement('span');
        badge.classList.add('badge', `badge--${productItem.badgeType}`, 'product-card__badge');
        badge.textContent = productItem.badgeText;
        card.append(badge);
    }

    if (typeof isFavorite === 'function') {
        const favButton = document.createElement('button');
        favButton.type = 'button';
        favButton.classList.add('product-card__fav');
        favButton.dataset.action = 'toggle-favorite';
        favButton.dataset.productId = String(productItem.id);
        const activeFav = isFavorite(productItem.id);
        if (activeFav) {
            favButton.classList.add('product-card__fav--active');
        }
        favButton.setAttribute('aria-pressed', String(activeFav));
        favButton.setAttribute(
            'aria-label',
            activeFav
                ? `Убрать «${productItem.title}» из избранного`
                : `Добавить «${productItem.title}» в избранное`
        );
        favButton.textContent = activeFav ? '♥' : '♡';
        card.append(favButton);
    }

    const imageLink = document.createElement('a');
    imageLink.classList.add('product-card__image-link');
    imageLink.href = `product.html?id=${productItem.id}`;

    const image = document.createElement('img');
    image.classList.add('product-card__image');
    image.src = productItem.image;
    if (productItem.imageSmall) {
        image.srcset = `${productItem.imageSmall} 300w, ${productItem.image} 800w`;
        image.sizes = '(min-width: 1024px) 350px, (min-width: 600px) 50vw, 100vw';
    }
    image.alt = productItem.alt || productItem.title;
    image.width = 800;
    image.height = 1066;
    image.loading = 'lazy';
    imageLink.append(image);

    const metaRow = document.createElement('div');
    metaRow.classList.add('product-card__meta');

    const categoryText = document.createElement('p');
    categoryText.classList.add('product-card__category');
    categoryText.textContent = productItem.categoryLabel;

    const ratingText = document.createElement('span');
    ratingText.classList.add('product-card__rating');
    ratingText.setAttribute('aria-label', `Рейтинг ${productItem.rating} из 5`);
    ratingText.textContent = `★ ${productItem.rating.toFixed(1)}`;

    metaRow.append(categoryText, ratingText);

    const title = document.createElement('h3');
    title.classList.add('product-card__title');
    const titleLink = document.createElement('a');
    titleLink.classList.add('product-card__title-link');
    titleLink.href = `product.html?id=${productItem.id}`;
    titleLink.textContent = productItem.title;
    title.append(titleLink);

    const description = document.createElement('p');
    description.classList.add('product-card__description');
    description.textContent = productItem.description;

    const priceRow = document.createElement('div');
    priceRow.classList.add('product-card__price-row');

    const finalPrice = getEffectivePrice(productItem);
    const priceText = document.createElement('p');
    priceText.classList.add('product-card__price');
    priceText.textContent = formatPrice(finalPrice);
    priceRow.append(priceText);

    if (productItem.discountPercent > 0) {
        const oldPrice = document.createElement('s');
        oldPrice.classList.add('product-card__old-price');
        oldPrice.textContent = formatPrice(productItem.price);
        priceRow.append(oldPrice);
    }

    const status = document.createElement('p');
    status.classList.add('product-card__status');
    status.classList.add(
        productItem.isAvailable
            ? 'product-card__status--available'
            : 'product-card__status--unavailable'
    );
    status.textContent = getProductStatus(productItem);

    const actions = document.createElement('div');
    actions.classList.add('product-card__actions');

    const cartButton = document.createElement('button');
    cartButton.type = 'button';
    cartButton.classList.add('button', 'button--primary', 'product-card__button');
    cartButton.dataset.action = 'add-to-cart';
    cartButton.dataset.productId = String(productItem.id);

    if (productItem.isAvailable) {
        cartButton.textContent = 'В корзину';
    } else {
        cartButton.disabled = true;
        cartButton.textContent = 'Продано';
    }

    const quickOrderButton = document.createElement('button');
    quickOrderButton.type = 'button';
    quickOrderButton.classList.add('button', 'button--secondary');
    quickOrderButton.dataset.action = 'quick-order';
    quickOrderButton.dataset.productId = String(productItem.id);
    quickOrderButton.textContent = 'Заказать';
    if (!productItem.isAvailable) {
        quickOrderButton.disabled = true;
    }

    const detailsLink = document.createElement('a');
    detailsLink.classList.add('button', 'button--secondary');
    detailsLink.href = `product.html?id=${productItem.id}`;
    detailsLink.textContent = 'Подробнее';

    actions.append(cartButton, quickOrderButton, detailsLink);
    card.append(imageLink, metaRow, title, description, priceRow, status, actions);

    return card;
}

function handleCardContainerClick(event, onStateMutated) {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) {
        return;
    }

    const action = actionButton.dataset.action;
    const productId = Number(actionButton.dataset.productId);
    const selectedProduct = findProductById(products, productId);

    if (!selectedProduct) {
        console.warn('Товар не найден:', productId);
        return;
    }

    if (action === 'add-to-cart') {
        if (!selectedProduct.isAvailable) {
            return;
        }
        if (typeof addToCart === 'function') {
            const result = addToCart(selectedProduct.id, 1);
            if (typeof showToast === 'function') {
                if (result && result.ok === false && result.reason === 'limit') {
                    showToast(`В корзине уже максимум (10 шт.) для «${selectedProduct.title}»`);
                } else if (!result || result.ok !== false) {
                    showToast(`Добавлено в корзину: «${selectedProduct.title}»`);
                }
            }
        } else {
            console.log(`Товар добавлен в корзину: ${selectedProduct.title}`);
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

function initCatalogPage() {
    const productsContainer = document.querySelector('[data-products-container]');
    if (!productsContainer) {
        return;
    }

    const searchInput = document.querySelector('#catalog-search');
    const categoryFilter = document.querySelector('#category-filter');
    const sortSelect = document.querySelector('#sort-select');
    const priceFromInput = document.querySelector('#price-from');
    const priceToInput = document.querySelector('#price-to');
    const onlyAvailableInput = document.querySelector('#only-available');
    const onlyFavoritesInput = document.querySelector('#only-favorites');
    const perPageSelect = document.querySelector('#per-page-select');
    const filtersForm = document.querySelector('#catalog-filters-form');
    const catalogCount = document.querySelector('.catalog-count');
    const catalogEmpty = document.querySelector('.catalog-empty');
    const resetEmptyButton = document.querySelector('[data-reset-filters]');
    const paginationContainer = document.querySelector('[data-pagination-container]');

    const hashCategory = window.location.hash.replace('#', '').trim();
    const urlParams = new URLSearchParams(window.location.search);
    const paramCategory = urlParams.get('category');
    const initialCategory = paramCategory || hashCategory;

    if (initialCategory && Object.hasOwn(CATEGORIES, initialCategory) && initialCategory !== 'all') {
        catalogState.category = initialCategory;
        if (categoryFilter) {
            categoryFilter.value = initialCategory;
        }
    }

    if (urlParams.get('favorites') === '1') {
        catalogState.onlyFavorites = true;
        if (onlyFavoritesInput) {
            onlyFavoritesInput.checked = true;
        }
    }

    function renderPagination(totalItems) {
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

        const prevButton = document.createElement('button');
        prevButton.type = 'button';
        prevButton.classList.add('button', 'button--secondary', 'pagination__button');
        prevButton.textContent = '← Назад';
        prevButton.disabled = catalogState.page <= 1;
        prevButton.addEventListener('click', () => {
            if (catalogState.page > 1) {
                catalogState.page -= 1;
                updateCatalog(true);
            }
        });
        paginationContainer.append(prevButton);

        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
            const pageButton = document.createElement('button');
            pageButton.type = 'button';
            pageButton.classList.add('button', 'pagination__button');
            if (pageNumber === catalogState.page) {
                pageButton.classList.add('button--primary');
                pageButton.setAttribute('aria-current', 'page');
            } else {
                pageButton.classList.add('button--secondary');
            }
            pageButton.textContent = String(pageNumber);
            pageButton.addEventListener('click', () => {
                catalogState.page = pageNumber;
                updateCatalog(true);
            });
            paginationContainer.append(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.type = 'button';
        nextButton.classList.add('button', 'button--secondary', 'pagination__button');
        nextButton.textContent = 'Вперёд →';
        nextButton.disabled = catalogState.page >= totalPages;
        nextButton.addEventListener('click', () => {
            if (catalogState.page < totalPages) {
                catalogState.page += 1;
                updateCatalog(true);
            }
        });
        paginationContainer.append(nextButton);
    }

    function renderProducts(productsToRender) {
        productsContainer.replaceChildren();

        const totalFound = productsToRender.length;
        const totalPages = Math.max(1, Math.ceil(totalFound / catalogState.perPage));
        if (catalogState.page > totalPages) {
            catalogState.page = totalPages;
        }

        const startIndex = (catalogState.page - 1) * catalogState.perPage;
        const visibleProducts = productsToRender.slice(startIndex, startIndex + catalogState.perPage);

        if (catalogCount) {
            if (totalFound === 0) {
                catalogCount.textContent = 'Найдено товаров: 0';
            } else if (totalFound > visibleProducts.length) {
                const endIndex = startIndex + visibleProducts.length;
                catalogCount.textContent = `Найдено товаров: ${totalFound} (показаны ${startIndex + 1}–${endIndex})`;
            } else {
                catalogCount.textContent = `Найдено товаров: ${totalFound}`;
            }
        }

        if (catalogEmpty) {
            catalogEmpty.hidden = totalFound > 0;
        }

        visibleProducts.forEach((item) => {
            const card = createProductCard(item);
            productsContainer.append(card);
        });

        renderPagination(totalFound);
    }

    function updateCatalog(shouldScroll = false) {
        const preparedProducts = getPreparedProducts(products, catalogState);
        renderProducts(preparedProducts);

        if (shouldScroll) {
            productsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function resetAllFilters() {
        catalogState.query = '';
        catalogState.category = 'all';
        catalogState.sort = 'default';
        catalogState.priceFrom = null;
        catalogState.priceTo = null;
        catalogState.onlyAvailable = false;
        catalogState.onlyFavorites = false;
        catalogState.page = 1;
        catalogState.perPage = 6;

        if (searchInput) {
            searchInput.value = '';
        }
        if (categoryFilter) {
            categoryFilter.value = 'all';
        }
        if (sortSelect) {
            sortSelect.value = 'default';
        }
        if (perPageSelect) {
            perPageSelect.value = '6';
        }
        if (priceFromInput) {
            priceFromInput.value = '';
        }
        if (priceToInput) {
            priceToInput.value = '';
        }
        if (onlyAvailableInput) {
            onlyAvailableInput.checked = false;
        }
        if (onlyFavoritesInput) {
            onlyFavoritesInput.checked = false;
        }

        if (window.location.search || window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname);
        }

        updateCatalog();
    }

    if (searchInput) {
        searchInput.addEventListener('input', (event) => {
            catalogState.query = event.target.value;
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (categoryFilter) {
        categoryFilter.addEventListener('change', (event) => {
            catalogState.category = event.target.value;
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (event) => {
            catalogState.sort = event.target.value;
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (priceFromInput) {
        priceFromInput.addEventListener('input', (event) => {
            catalogState.priceFrom = parseOptionalPrice(event.target.value);
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (priceToInput) {
        priceToInput.addEventListener('input', (event) => {
            catalogState.priceTo = parseOptionalPrice(event.target.value);
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (onlyAvailableInput) {
        onlyAvailableInput.addEventListener('change', (event) => {
            catalogState.onlyAvailable = event.target.checked;
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (onlyFavoritesInput) {
        onlyFavoritesInput.addEventListener('change', (event) => {
            catalogState.onlyFavorites = event.target.checked;
            catalogState.page = 1;
            updateCatalog();
        });
    }

    if (perPageSelect) {
        perPageSelect.addEventListener('change', (event) => {
            const parsedPerPage = Number(event.target.value);
            if (Number.isFinite(parsedPerPage) && parsedPerPage > 0) {
                catalogState.perPage = parsedPerPage;
                catalogState.page = 1;
                updateCatalog();
            }
        });
    }

    if (filtersForm) {
        filtersForm.addEventListener('submit', (event) => {
            event.preventDefault();
            updateCatalog();
        });

        filtersForm.addEventListener('reset', (event) => {
            event.preventDefault();
            resetAllFilters();
        });
    }

    if (resetEmptyButton) {
        resetEmptyButton.addEventListener('click', () => {
            resetAllFilters();
        });
    }

    productsContainer.addEventListener('click', (event) => {
        handleCardContainerClick(event, () => updateCatalog());
    });

    updateCatalog();
}

function initPopularProductsSection() {
    const popularContainer = document.querySelector('[data-popular-container]');
    if (!popularContainer) {
        return;
    }

    function renderPopular() {
        popularContainer.replaceChildren();
        const popularItems = products.filter((item) => item.isPopular);
        popularItems.forEach((item) => {
            popularContainer.append(createProductCard(item));
        });
    }

    popularContainer.addEventListener('click', (event) => {
        handleCardContainerClick(event, renderPopular);
    });

    renderPopular();
}

if (typeof products !== 'undefined' && Array.isArray(products)) {
    initCatalogPage();
    initPopularProductsSection();
}
