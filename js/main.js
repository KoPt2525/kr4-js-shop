function searchProducts(productsList, query) {
    const normalizedQuery = String(query || '').trim().toLowerCase();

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

function sortProductsByPrice(productsList, direction = 'asc') {
    const productsCopy = [...productsList];

    if (direction === 'desc') {
        return productsCopy.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }

    return productsCopy.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
}

if (typeof products !== 'undefined' && Array.isArray(products)) {
    const messageElement = document.querySelector('.js-message');
    const productOutputElement = document.querySelector('.product-output');

    if (messageElement) {
        messageElement.textContent = 'Массив товаров и функции обработки данных подключены.';
    }

    if (productOutputElement) {
        productOutputElement.textContent = [
            `Всего товаров в каталоге: ${products.length}`,
            `Товаров в наличии: ${countAvailableProducts(products)}`,
            `Средняя цена (с учётом скидок): ${formatPrice(calculateAveragePrice(products))}`,
            `Общая стоимость коллекции: ${formatPrice(calculateTotalPrice(products))}`
        ].join('\n');
    }
}
