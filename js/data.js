// ============================================================================
// js/data.js — Данные магазина (категории, промокоды, товары) и расчёты цен
// ============================================================================

// Справочник категорий каталога (ключи совпадают с value в фильтре)
const CATEGORIES = {
    all: 'Все категории',
    pets: 'Котята и щенки',
    food: 'Еда',
    cars: 'Машинки',
    places: 'Достопримечательности'
};

// Доступные промокоды для корзины
const PROMO_CODES = {
    JAPAN10: {
        code: 'JAPAN10',
        percent: 10,
        description: 'Скидка 10% на коллекцию из поездки'
    },
    FUJI15: {
        code: 'FUJI15',
        percent: 15,
        description: 'Скидка 15% по промокоду Фудзи'
    }
};

// Массив из 12 товаров с единой структурой свойств
const products = [
    {
        id: 1,
        slug: 'kittens-trio',
        title: 'Трое котят',
        category: 'pets',
        categoryLabel: 'Котята и щенки',
        price: 900,
        discountPercent: 0,
        rating: 4.9,
        isAvailable: true,
        isPopular: true,
        isFeatured: false,
        badgeType: 'hit',
        badgeText: 'Хит',
        image: 'images/kittens-trio.jpg',
        imageSmall: 'images/responsive/kittens-trio-400.jpg',
        alt: 'Трое котят играют в вольере зоомагазина',
        description: 'Пушистая компания в зоомагазине Токио.',
        fullDescription: 'Трое котят — рыжеватый, белый и трёхцветный — играют в вольере зоомагазина в Японии. Тёплая домашняя фотография: подойдёт для обоев, открытки или поста в соцсетях.',
        location: 'Токио, Япония'
    },
    {
        id: 2,
        slug: 'cat-sphynx',
        title: 'Сфинкс в свитере',
        category: 'pets',
        categoryLabel: 'Котята и щенки',
        price: 700,
        discountPercent: 0,
        rating: 4.6,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: null,
        badgeText: '',
        image: 'images/cat-sphynx.jpg',
        imageSmall: 'images/responsive/cat-sphynx-400.jpg',
        alt: 'Сфинкс в полосатом свитере',
        description: 'Строгий взгляд и тёплый свитер.',
        fullDescription: 'Харизматичный кот породы сфинкс в уютном полосатом свитере внимательно смотрит в объектив. Отличный кадр для любителей необычных портретов животных.',
        location: 'Токио, Япония'
    },
    {
        id: 3,
        slug: 'cat-sphynx-smile',
        title: 'Довольный сфинкс',
        category: 'pets',
        categoryLabel: 'Котята и щенки',
        price: 750,
        discountPercent: 0,
        rating: 4.8,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: 'new',
        badgeText: 'Новинка',
        image: 'images/cat-sphynx-smile.jpg',
        imageSmall: 'images/responsive/cat-sphynx-smile-400.jpg',
        alt: 'Сфинкс зажмурился от удовольствия',
        description: 'Тот же сфинкс, но уже в отличном настроении.',
        fullDescription: 'Редкий момент: строгий сфинкс зажмурился от удовольствия и улыбается в кадре. Мягкий свет и живая эмоция.',
        location: 'Токио, Япония'
    },
    {
        id: 4,
        slug: 'kitten-ragdoll',
        title: 'Котёнок рэгдолл',
        category: 'pets',
        categoryLabel: 'Котята и щенки',
        price: 650,
        discountPercent: 0,
        rating: 4.7,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: null,
        badgeText: '',
        image: 'images/kitten-ragdoll.jpg',
        imageSmall: 'images/responsive/kitten-ragdoll-400.jpg',
        alt: 'Котёнок рэгдолл с голубыми глазами',
        description: 'Голубые глаза и пушистые лапки.',
        fullDescription: 'Нежный пушистый котёнок породы рэгдолл с ярко-голубыми глазами. Высокое разрешение позволяет рассмотреть каждую деталь шерсти.',
        location: 'Токио, Япония'
    },
    {
        id: 5,
        slug: 'puppy-poodle',
        title: 'Щенок пуделя',
        category: 'pets',
        categoryLabel: 'Котята и щенки',
        price: 600,
        discountPercent: 0,
        rating: 4.5,
        isAvailable: false,
        isPopular: false,
        isFeatured: false,
        badgeType: null,
        badgeText: '',
        image: 'images/puppy-poodle.jpg',
        imageSmall: 'images/responsive/puppy-poodle-400.jpg',
        alt: 'Рыжий щенок той-пуделя',
        description: 'Рыжий кудрявый той-пудель (тираж распродан).',
        fullDescription: 'Очаровательный рыжий щенок той-пуделя. Лимитированный цифровой тираж этой фотографии полностью выкуплен.',
        location: 'Токио, Япония'
    },
    {
        id: 6,
        slug: 'ramen-tonkotsu',
        title: 'Рамен тонкоцу',
        category: 'food',
        categoryLabel: 'Еда',
        price: 500,
        discountPercent: 0,
        rating: 4.9,
        isAvailable: true,
        isPopular: true,
        isFeatured: true,
        badgeType: 'new',
        badgeText: 'Новинка',
        image: 'images/ramen-tonkotsu.jpg',
        imageSmall: 'images/responsive/ramen-tonkotsu-400.jpg',
        alt: 'Миска рамена тонкоцу',
        description: 'Густой свиной бульон и тонкая пшеничная лапша.',
        fullDescription: 'Аутентичный японский рамен тонкоцу с наваристым бульоном, зелёным луком и нежной свининой. Фуд-фотография с естественным освещением.',
        location: 'Токио, Япония'
    },
    {
        id: 7,
        slug: 'ramen-iekei',
        title: 'Рамен иэкэй',
        category: 'food',
        categoryLabel: 'Еда',
        price: 550,
        discountPercent: 0,
        rating: 4.7,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: null,
        badgeText: '',
        image: 'images/ramen-iekei.jpg',
        imageSmall: 'images/responsive/ramen-iekei-400.jpg',
        alt: 'Рамен иэкэй с нори, яйцом и чашу',
        description: 'Хрустящие листы нори, маринованное яйцо и чашу.',
        fullDescription: 'Классический йокогамский стиль иэкэй: плотный бульон, крупные листы нори, яйцо адзитама и ломтики чашу.',
        location: 'Иокогама, Япония'
    },
    {
        id: 8,
        slug: 'dessert-matcha',
        title: 'Десерт с матчей',
        category: 'food',
        categoryLabel: 'Еда',
        price: 500,
        discountPercent: 10,
        rating: 4.6,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: 'sale',
        badgeText: '−10%',
        image: 'images/dessert-matcha.jpg',
        imageSmall: 'images/responsive/dessert-matcha-400.jpg',
        alt: 'Десерт с матчей в раменной',
        description: 'Нежный зелёный десерт с японским чаем матча.',
        fullDescription: 'Традиционный десерт на основе пудры зелёного чая матча, поданный в уютной токийской раменной.',
        location: 'Токио, Япония'
    },
    {
        id: 9,
        slug: 'porsche-911',
        title: 'Porsche 911 Gulf',
        category: 'cars',
        categoryLabel: 'Машинки',
        price: 1200,
        discountPercent: 10,
        rating: 5.0,
        isAvailable: true,
        isPopular: true,
        isFeatured: false,
        badgeType: 'sale',
        badgeText: '−10%',
        image: 'images/porsche-911.jpg',
        imageSmall: 'images/responsive/porsche-911-400.jpg',
        alt: 'Porsche 911 в ливрее Gulf и Heuer',
        description: 'Классика в культовой гоночной ливрее Gulf.',
        fullDescription: 'Легендарный классический Porsche 911 в голубо-оранжевой гоночной ливрее Gulf и логотипом Heuer. Идеальный постер для ценителей автоспорта.',
        location: 'Токио, Япония'
    },
    {
        id: 10,
        slug: 'fuji-coast',
        title: 'Фудзи с побережья',
        category: 'places',
        categoryLabel: 'Достопримечательности',
        price: 1000,
        discountPercent: 0,
        rating: 5.0,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: 'hit',
        badgeText: 'Хит',
        image: 'images/fuji-coast.jpg',
        imageSmall: 'images/responsive/fuji-coast-400.jpg',
        alt: 'Вид на гору Фудзи с побережья',
        description: 'Снежная вершина Фудзиямы над облаками и океаном.',
        fullDescription: 'Панорамный вид на заснеженный конус горы Фудзи с тихоокеанского побережья в ясный день.',
        location: 'Префектура Канагава, Япония'
    },
    {
        id: 11,
        slug: 'kaws-doha',
        title: 'Статуя KAWS',
        category: 'places',
        categoryLabel: 'Достопримечательности',
        price: 800,
        discountPercent: 0,
        rating: 4.5,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: null,
        badgeText: '',
        image: 'images/kaws-doha.jpg',
        imageSmall: 'images/responsive/kaws-doha-400.jpg',
        alt: 'Деревянная статуя KAWS в аэропорту Дохи',
        description: 'Монументальная скульптура SMALL LIE в аэропорту Дохи.',
        fullDescription: 'Гигантская деревянная скульптура KAWS «SMALL LIE» в центральном зале международного аэропорта Хамад.',
        location: 'Доха, Катар'
    },
    {
        id: 12,
        slug: 'garden-doha',
        title: 'Сад под куполом',
        category: 'places',
        categoryLabel: 'Достопримечательности',
        price: 1000,
        discountPercent: 15,
        rating: 4.8,
        isAvailable: true,
        isPopular: false,
        isFeatured: false,
        badgeType: 'sale',
        badgeText: '−15%',
        image: 'images/garden-doha.jpg',
        imageSmall: 'images/responsive/garden-doha-400.jpg',
        alt: 'Тропический сад под куполом аэропорта Дохи',
        description: 'Тропические джунгли The Orchard прямо в терминале.',
        fullDescription: 'Крытый тропический сад The Orchard под стеклянным сетчатым куполом в аэропорту Дохи: живые деревья, водные дорожки и естественный свет.',
        location: 'Доха, Катар'
    }
];

// ============================================================================
// Базовые функции расчёта цены, поиска по ID и статистики каталога
// ============================================================================

// Форматирует число в строку вида "1 080 руб."
function formatPrice(price) {
    return `${Math.round(price).toLocaleString('ru-RU')} руб.`;
}

// Считает размер скидки в рублях
function calculateDiscount(price, discountPercent) {
    if (!discountPercent || discountPercent <= 0) {
        return 0;
    }
    return Math.round((price * discountPercent) / 100);
}

// Возвращает цену после вычета скидки
function calculateFinalPrice(price, discountPercent) {
    return price - calculateDiscount(price, discountPercent);
}

// Возвращает итоговую цену конкретного объекта товара
function getEffectivePrice(productItem) {
    return calculateFinalPrice(productItem.price, productItem.discountPercent);
}

// Возвращает текстовый статус наличия товара
function getProductStatus(productItem) {
    return productItem.isAvailable ? 'В наличии' : 'Нет в наличии';
}

// Собирает короткую текстовую сводку по одному товару
function createProductSummary(productItem) {
    const finalPrice = getEffectivePrice(productItem);
    const status = getProductStatus(productItem);
    return `${productItem.title}: ${formatPrice(finalPrice)} (статус: ${status})`;
}

// Возвращает массив названий товаров
function getProductTitles(productsList) {
    return productsList.map((item) => item.title);
}

// Возвращает только товары в наличии
function getAvailableProducts(productsList) {
    return productsList.filter((item) => item.isAvailable);
}

// Ищет товар по числовому id
function findProductById(productsList, id) {
    const numericId = Number(id);
    return productsList.find((item) => item.id === numericId);
}

// Ищет товар по символьному коду slug
function findProductBySlug(productsList, slug) {
    return productsList.find((item) => item.slug === slug);
}

// Считает суммарную стоимость списка товаров (с учётом скидок)
function calculateTotalPrice(productsList) {
    return productsList.reduce((sum, item) => sum + getEffectivePrice(item), 0);
}

// Считает количество доступных к покупке товаров
function countAvailableProducts(productsList) {
    return getAvailableProducts(productsList).length;
}

// Считает среднюю цену товара в списке
function calculateAveragePrice(productsList) {
    if (productsList.length === 0) {
        return 0;
    }
    return Math.round(calculateTotalPrice(productsList) / productsList.length);
}
