// ============================================================================
// js/storage.js — Безопасное сохранение и чтение состояния из localStorage
// ============================================================================

const STORAGE_KEYS = {
    cart: 'kr4_onlyfollowers_cart',
    favorites: 'kr4_onlyfollowers_favorites',
    theme: 'kr4_onlyfollowers_theme',
    promo: 'kr4_onlyfollowers_promo'
};

// Безопасно читает и парсит JSON из localStorage
function readJsonFromStorage(key, fallbackValue) {
    try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? fallbackValue : JSON.parse(raw);
    } catch {
        return fallbackValue;
    }
}

// Безопасно записывает значение в localStorage
function writeToStorage(key, value) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        console.warn(`Не удалось сохранить ключ ${key} в localStorage.`);
    }
}

// Загружает корзину и отсеивает некорректные или недоступные позиции
function loadCartFromStorage() {
    const parsed = readJsonFromStorage(STORAGE_KEYS.cart, []);
    if (!Array.isArray(parsed)) {
        return [];
    }

    const validItems = [];

    parsed.forEach((entry) => {
        if (!entry || typeof entry !== 'object') {
            return;
        }

        const productId = Number(entry.productId);
        const quantity = Number(entry.quantity);
        if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
            return;
        }

        const productItem = typeof products !== 'undefined' ? findProductById(products, productId) : true;
        if (!productItem || productItem.isAvailable === false) {
            return;
        }

        validItems.push({
            productId,
            quantity: Math.min(quantity, 10)
        });
    });

    return validItems;
}

function saveCartToStorage(cartItems) {
    writeToStorage(STORAGE_KEYS.cart, JSON.stringify(cartItems));
}

// Загружает массив уникальных ID избранных товаров
function loadFavoritesFromStorage() {
    const parsed = readJsonFromStorage(STORAGE_KEYS.favorites, []);
    if (!Array.isArray(parsed)) {
        return [];
    }

    const uniqueIds = new Set();

    parsed.forEach((rawId) => {
        const numericId = Number(rawId);
        if (!Number.isInteger(numericId)) {
            return;
        }
        if (typeof products !== 'undefined' && !findProductById(products, numericId)) {
            return;
        }
        uniqueIds.add(numericId);
    });

    return Array.from(uniqueIds);
}

function saveFavoritesToStorage(favoriteIds) {
    writeToStorage(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
}

// Загружает и сохраняет выбранную тему ('light' или 'dark')
function loadThemeFromStorage() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
        return saved === 'dark' ? 'dark' : 'light';
    } catch {
        return 'light';
    }
}

function saveThemeToStorage(theme) {
    writeToStorage(STORAGE_KEYS.theme, theme === 'dark' ? 'dark' : 'light');
}

// Загружает и сохраняет активный промокод
function loadPromoFromStorage() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.promo);
        if (!saved) {
            return '';
        }
        const code = saved.trim().toUpperCase();
        const isKnownPromo = typeof PROMO_CODES !== 'undefined' && Object.hasOwn(PROMO_CODES, code);
        return isKnownPromo ? code : '';
    } catch {
        return '';
    }
}

function savePromoToStorage(code) {
    try {
        if (!code) {
            window.localStorage.removeItem(STORAGE_KEYS.promo);
        } else {
            window.localStorage.setItem(STORAGE_KEYS.promo, code);
        }
    } catch {
        console.warn('Не удалось сохранить промокод в localStorage.');
    }
}
