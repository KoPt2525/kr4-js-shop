const STORAGE_KEYS = {
    cart: 'kr4_onlyfollowers_cart',
    favorites: 'kr4_onlyfollowers_favorites',
    theme: 'kr4_onlyfollowers_theme',
    promo: 'kr4_onlyfollowers_promo'
};

function loadCartFromStorage() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEYS.cart);
        if (raw === null) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }

        const sanitized = [];
        parsed.forEach((entry) => {
            if (!entry || typeof entry !== 'object') {
                return;
            }
            const productId = Number(entry.productId);
            const quantity = Number(entry.quantity);
            if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
                return;
            }
            const existingProduct =
                typeof products !== 'undefined' ? findProductById(products, productId) : true;
            if (!existingProduct || existingProduct.isAvailable === false) {
                return;
            }
            sanitized.push({
                productId,
                quantity: Math.min(quantity, 10)
            });
        });

        return sanitized;
    } catch {
        return [];
    }
}

function saveCartToStorage(cartItems) {
    try {
        window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartItems));
    } catch {
        console.warn('Не удалось сохранить корзину в localStorage.');
    }
}

function loadFavoritesFromStorage() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEYS.favorites);
        if (raw === null) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }

        const uniqueIds = new Set();
        parsed.forEach((idValue) => {
            const numericId = Number(idValue);
            if (!Number.isInteger(numericId)) {
                return;
            }
            if (typeof products !== 'undefined' && !findProductById(products, numericId)) {
                return;
            }
            uniqueIds.add(numericId);
        });

        return Array.from(uniqueIds);
    } catch {
        return [];
    }
}

function saveFavoritesToStorage(favoriteIds) {
    try {
        window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
        console.warn('Не удалось сохранить избранное в localStorage.');
    }
}

function loadThemeFromStorage() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
        return saved === 'dark' ? 'dark' : 'light';
    } catch {
        return 'light';
    }
}

function saveThemeToStorage(theme) {
    try {
        window.localStorage.setItem(STORAGE_KEYS.theme, theme === 'dark' ? 'dark' : 'light');
    } catch {
        console.warn('Не удалось сохранить тему в localStorage.');
    }
}

function loadPromoFromStorage() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.promo);
        if (!saved) {
            return '';
        }
        const code = saved.trim().toUpperCase();
        if (typeof PROMO_CODES !== 'undefined' && Object.hasOwn(PROMO_CODES, code)) {
            return code;
        }
        return '';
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
