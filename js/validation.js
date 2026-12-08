// ============================================================================
// js/validation.js — Валидация форм заявки, маска телефона и предпросмотр цены
// ============================================================================

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ============================================================================
// 1. Телефон: нормализация 11 цифр, маска +7 (XXX) XXX-XX-XX и позиция курсора
// ============================================================================

// Оставляет только цифры и приводит ведущую 8 (или номер без кода) к коду 7
function extractPhoneDigits(rawValue) {
    const digits = String(rawValue ?? '').replace(/\D/g, '');
    if (digits === '') {
        return '';
    }
    if (digits.startsWith('8')) {
        return `7${digits.slice(1)}`;
    }
    return digits.startsWith('7') ? digits : `7${digits}`;
}

// Форматирует строку нормализованных цифр в вид "+7 (999) 123-45-67"
function formatRussianPhoneFromDigits(normalizedDigits) {
    if (!normalizedDigits) {
        return '';
    }

    const body = normalizedDigits.slice(0, 11).slice(1);
    let result = '+7';

    if (body.length > 0) result += ` (${body.slice(0, 3)}`;
    if (body.length >= 3) result += ')';
    if (body.length > 3) result += ` ${body.slice(3, 6)}`;
    if (body.length > 6) result += `-${body.slice(6, 8)}`;
    if (body.length > 8) result += `-${body.slice(8, 10)}`;

    return result;
}

function formatRussianPhone(rawValue) {
    return formatRussianPhoneFromDigits(extractPhoneDigits(rawValue));
}

// Считает, сколько цифр находилось слева от курсора до форматирования
function countDigitsBeforeCursor(rawValue, cursorIndex) {
    if (!extractPhoneDigits(rawValue)) {
        return 0;
    }

    const digitsBefore = rawValue.slice(0, cursorIndex).replace(/\D/g, '');
    if (digitsBefore === '') {
        return 0;
    }

    const allRawDigits = rawValue.replace(/\D/g, '');
    const addedImplicitSeven = !allRawDigits.startsWith('7') && !allRawDigits.startsWith('8');
    return Math.min(11, digitsBefore.length + (addedImplicitSeven ? 1 : 0));
}

// Находит позицию курсора сразу после N-й цифры в отформатированном номере
function findCursorAfterNthDigit(formattedPhone, targetCount) {
    if (!formattedPhone || targetCount <= 0) {
        return 0;
    }

    let seen = 0;
    for (let i = 0; i < formattedPhone.length; i += 1) {
        if (/\d/.test(formattedPhone[i])) {
            seen += 1;
            if (seen === targetCount) {
                return i + 1;
            }
        }
    }
    return formattedPhone.length;
}

// Подключает удобную маску ввода телефона без залипания Backspace на скобках/дефисах
function attachPhoneMask(phoneInput, onValidateIfTouched) {
    if (!phoneInput) {
        return;
    }

    phoneInput.addEventListener('keydown', (event) => {
        const pos = phoneInput.selectionStart;
        const hasNoSelection = pos !== null && pos === phoneInput.selectionEnd && pos > 0;

        // Если нажали Backspace сразу после символа маски — удаляем предыдущую цифру
        if (event.key !== 'Backspace' || !hasNoSelection) {
            return;
        }
        if (!/\D/.test(phoneInput.value[pos - 1])) {
            return;
        }

        event.preventDefault();
        const allDigits = extractPhoneDigits(phoneInput.value).slice(0, 11);
        const digitsLeft = countDigitsBeforeCursor(phoneInput.value, pos);

        if (digitsLeft <= 1 || allDigits.length <= 1) {
            phoneInput.value = '';
        } else {
            const nextDigits = allDigits.slice(0, digitsLeft - 1) + allDigits.slice(digitsLeft);
            if (nextDigits.length <= 1) {
                phoneInput.value = '';
            } else {
                const formatted = formatRussianPhoneFromDigits(nextDigits);
                const nextPos = findCursorAfterNthDigit(formatted, digitsLeft - 1);
                phoneInput.value = formatted;
                phoneInput.setSelectionRange(nextPos, nextPos);
            }
        }

        onValidateIfTouched();
    });

    phoneInput.addEventListener('input', (event) => {
        const rawVal = phoneInput.value;
        const cursor = phoneInput.selectionStart ?? rawVal.length;
        const normalized = extractPhoneDigits(rawVal).slice(0, 11);
        const isDeleteAction = Boolean(event.inputType && event.inputType.startsWith('delete'));

        if (isDeleteAction && normalized.length <= 1) {
            phoneInput.value = '';
        } else {
            const digitsLeft = countDigitsBeforeCursor(rawVal, cursor);
            const formatted = formatRussianPhoneFromDigits(normalized);
            const nextPos = findCursorAfterNthDigit(formatted, digitsLeft);
            phoneInput.value = formatted;
            phoneInput.setSelectionRange(nextPos, nextPos);
        }

        onValidateIfTouched();
    });
}

// ============================================================================
// 2. Вспомогательные функции вывода ошибок и даты
// ============================================================================

function getTodayIsoDate() {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function showFieldError(input, errorEl, message) {
    if (!input) {
        return false;
    }
    if (errorEl) {
        errorEl.textContent = message;
        if (errorEl.id) {
            input.setAttribute('aria-describedby', errorEl.id);
        }
    }
    input.setAttribute('aria-invalid', 'true');
    return false;
}

function clearFieldError(input, errorEl) {
    if (!input) {
        return true;
    }
    if (errorEl) {
        errorEl.textContent = '';
    }
    input.removeAttribute('aria-invalid');
    return true;
}

function hideGlobalSuccessBanner() {
    const banner = document.querySelector('#success-message');
    if (banner) {
        banner.hidden = true;
        banner.textContent = '';
    }
}

// ============================================================================
// 3. Настройка и валидация формы заявки (order.html и модальное окно)
// ============================================================================

function setupOrderForm(formElement) {
    if (!formElement) {
        return;
    }

    const fields = {
        name: formElement.querySelector('[name="name"]'),
        email: formElement.querySelector('[name="email"]'),
        phone: formElement.querySelector('[name="phone"]'),
        product: formElement.querySelector('[name="product"]'),
        topic: formElement.querySelector('[name="topic"]'),
        quantity: formElement.querySelector('[name="quantity"]'),
        date: formElement.querySelector('[name="date"]'),
        agreement: formElement.querySelector('[name="agreement"]')
    };

    const errors = {
        name: formElement.querySelector('[data-error-for="name"]'),
        email: formElement.querySelector('[data-error-for="email"]'),
        phone: formElement.querySelector('[data-error-for="phone"]'),
        product: formElement.querySelector('[data-error-for="product"]'),
        topic: formElement.querySelector('[data-error-for="topic"]'),
        quantity: formElement.querySelector('[data-error-for="quantity"]'),
        date: formElement.querySelector('[data-error-for="date"]'),
        agreement: formElement.querySelector('[data-error-for="agreement"]')
    };

    const formMessage = formElement.querySelector('.form-message');
    const orderPreview = formElement.querySelector('[data-order-preview]');

    if (fields.date) {
        fields.date.min = getTodayIsoDate();
    }

    // Заполняет select доступными товарами и опцией «Вся корзина»
    function populateProductOptions() {
        if (!fields.product || typeof products === 'undefined') {
            return;
        }

        fields.product.replaceChildren();

        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Выберите фото или корзину';
        fields.product.append(placeholder);

        if (typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            if (totals.totalCount > 0) {
                const cartOpt = document.createElement('option');
                cartOpt.value = 'cart';
                cartOpt.textContent = `Вся корзина (${totals.totalCount} шт. — ${formatPrice(totals.finalTotal)})`;
                fields.product.append(cartOpt);
            }
        }

        products.forEach((item) => {
            if (!item.isAvailable) {
                return;
            }
            const opt = document.createElement('option');
            opt.value = item.slug;
            opt.textContent = `${item.title} — ${formatPrice(getEffectivePrice(item))}`;
            fields.product.append(opt);
        });

        const params = new URLSearchParams(window.location.search);
        const requestedProduct = params.get('product');
        const hasCartOption = Boolean(fields.product.querySelector('option[value="cart"]'));

        if (params.get('source') === 'cart' && hasCartOption) {
            fields.product.value = 'cart';
        } else if (
            requestedProduct &&
            fields.product.querySelector(`option[value="${CSS.escape(requestedProduct)}"]`)
        ) {
            fields.product.value = requestedProduct;
        } else if (hasCartOption) {
            fields.product.value = 'cart';
        }
    }

    // Обновляет блок живого расчёта стоимости выбранного товара/корзины
    function updateOrderPreview() {
        const selectedVal = fields.product ? fields.product.value : '';

        if (fields.quantity) {
            fields.quantity.disabled = selectedVal === 'cart';
        }
        if (!orderPreview || !fields.product) {
            return;
        }
        if (!selectedVal) {
            orderPreview.hidden = true;
            orderPreview.textContent = '';
            return;
        }

        if (selectedVal === 'cart' && typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            if (totals.totalCount > 0) {
                orderPreview.hidden = false;
                orderPreview.textContent = `Оформление корзины: ${totals.totalCount} шт. на сумму ${formatPrice(totals.finalTotal)}`;
                return;
            }
        }

        const item = findProductBySlug(products, selectedVal);
        if (!item) {
            orderPreview.hidden = true;
            orderPreview.textContent = '';
            return;
        }

        const rawQty = fields.quantity ? fields.quantity.value.trim() : '1';
        const qty = Number(rawQty);

        if (rawQty === '' || !Number.isInteger(qty) || qty < 1 || qty > 10) {
            orderPreview.hidden = false;
            orderPreview.textContent = 'Укажите целое количество от 1 до 10 шт. для расчёта суммы.';
            return;
        }

        orderPreview.hidden = false;
        orderPreview.textContent = `К оплате за «${item.title}» (${qty} шт.): ${formatPrice(getEffectivePrice(item) * qty)}`;
    }

    // Функции проверки каждого поля
    function validateName() {
        if (!fields.name) return true;
        return fields.name.value.trim().length < 2
            ? showFieldError(fields.name, errors.name, 'Введите имя не короче 2 символов.')
            : clearFieldError(fields.name, errors.name);
    }

    function validateEmail() {
        if (!fields.email) return true;
        return !EMAIL_PATTERN.test(fields.email.value.trim())
            ? showFieldError(fields.email, errors.email, 'Введите корректный e-mail (например, ivan@mail.ru).')
            : clearFieldError(fields.email, errors.email);
    }

    function validatePhone() {
        if (!fields.phone) return true;
        const digits = extractPhoneDigits(fields.phone.value);
        return digits.length !== 11 || !digits.startsWith('7')
            ? showFieldError(fields.phone, errors.phone, 'Введите корректный номер телефона из 11 цифр.')
            : clearFieldError(fields.phone, errors.phone);
    }

    function validateProduct() {
        if (!fields.product) return true;
        return fields.product.value.trim() === ''
            ? showFieldError(fields.product, errors.product, 'Выберите фотографию или корзину для заказа.')
            : clearFieldError(fields.product, errors.product);
    }

    function validateTopic() {
        if (!fields.topic) return true;
        return fields.topic.value.trim() === ''
            ? showFieldError(fields.topic, errors.topic, 'Выберите тему заявки.')
            : clearFieldError(fields.topic, errors.topic);
    }

    function validateQuantity() {
        if (!fields.quantity || fields.quantity.disabled) {
            return clearFieldError(fields.quantity, errors.quantity);
        }
        const raw = fields.quantity.value.trim();
        const num = Number(raw);
        return raw === '' || !Number.isInteger(num) || num < 1 || num > 10
            ? showFieldError(fields.quantity, errors.quantity, 'Укажите целое количество от 1 до 10.')
            : clearFieldError(fields.quantity, errors.quantity);
    }

    function validateDate() {
        if (!fields.date || fields.date.value.trim() === '') {
            return clearFieldError(fields.date, errors.date);
        }
        return fields.date.value.trim() < getTodayIsoDate()
            ? showFieldError(fields.date, errors.date, 'Дата связи не может быть в прошлом.')
            : clearFieldError(fields.date, errors.date);
    }

    function validateAgreement() {
        if (!fields.agreement) return true;
        return !fields.agreement.checked
            ? showFieldError(fields.agreement, errors.agreement, 'Подтвердите согласие на обработку данных.')
            : clearFieldError(fields.agreement, errors.agreement);
    }

    function setFormStatus(message, statusType = '') {
        if (!formMessage) {
            return;
        }
        formMessage.textContent = message;
        formMessage.classList.toggle('form-message--error', statusType === 'error');
        formMessage.classList.toggle('form-message--success', statusType === 'success');
    }

    function clearAllErrorsAndMessages() {
        Object.keys(fields).forEach((key) => {
            clearFieldError(fields[key], errors[key]);
        });
        setFormStatus('');
    }

    // Используется из modal.js при повторном открытии модального окна
    formElement._clearValidationUI = clearAllErrorsAndMessages;

    populateProductOptions();
    updateOrderPreview();

    // Подписка на ввод и потерю фокуса
    fields.name?.addEventListener('input', () => {
        if (fields.name.hasAttribute('aria-invalid') || fields.name.value.trim().length >= 2) {
            validateName();
        }
    });
    fields.name?.addEventListener('blur', () => {
        if (fields.name.value.trim() !== '') validateName();
    });

    fields.email?.addEventListener('input', () => {
        if (fields.email.hasAttribute('aria-invalid')) validateEmail();
    });
    fields.email?.addEventListener('blur', () => {
        if (fields.email.value.trim() !== '') validateEmail();
    });

    attachPhoneMask(fields.phone, () => {
        if (fields.phone.hasAttribute('aria-invalid')) validatePhone();
    });
    fields.phone?.addEventListener('blur', () => {
        if (fields.phone.value.trim() !== '') validatePhone();
    });

    fields.product?.addEventListener('change', () => {
        validateProduct();
        updateOrderPreview();
        if (fields.quantity?.disabled) {
            clearFieldError(fields.quantity, errors.quantity);
        }
    });

    fields.topic?.addEventListener('change', validateTopic);

    fields.quantity?.addEventListener('input', () => {
        validateQuantity();
        updateOrderPreview();
    });

    fields.date?.addEventListener('change', validateDate);
    fields.date?.addEventListener('input', () => {
        if (fields.date.hasAttribute('aria-invalid')) validateDate();
    });

    fields.agreement?.addEventListener('change', validateAgreement);

    // Сброс формы кнопкой «Очистить»
    formElement.addEventListener('reset', () => {
        clearAllErrorsAndMessages();
        hideGlobalSuccessBanner();
        window.setTimeout(() => {
            clearAllErrorsAndMessages();
            updateOrderPreview();
        }, 0);
    });

    // Отправка формы
    formElement.addEventListener('submit', (event) => {
        event.preventDefault();
        hideGlobalSuccessBanner();

        // Выполняем все проверки, чтобы подсветить сразу все ошибочные поля
        const results = [
            validateName(),
            validateEmail(),
            validatePhone(),
            validateProduct(),
            validateTopic(),
            validateQuantity(),
            validateDate(),
            validateAgreement()
        ];

        if (results.includes(false)) {
            setFormStatus('Проверьте выделенные поля формы.', 'error');
            formElement.querySelector('[aria-invalid="true"]')?.focus();
            return;
        }

        // Формирование данных учебной заявки
        const selectedHidden = formElement.querySelector('[name="selected-product"]');
        const orderedCart = fields.product && fields.product.value === 'cart';
        let orderTitle = 'Индивидуальная заявка';
        let amountInfo = '';

        if (orderedCart && typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            orderTitle = `Корзина (${totals.totalCount} шт.)`;
            amountInfo = ` на сумму ${formatPrice(totals.finalTotal)}`;
        } else if (fields.product?.value) {
            const item = findProductBySlug(products, fields.product.value);
            const qty = fields.quantity ? Number(fields.quantity.value) || 1 : 1;
            if (item) {
                orderTitle = `${item.title} (${qty} шт.)`;
                amountInfo = ` на сумму ${formatPrice(getEffectivePrice(item) * qty)}`;
            }
        } else if (selectedHidden?.value) {
            orderTitle = selectedHidden.value;
        }

        const orderNumber = Math.floor(100000 + Math.random() * 900000);
        console.log('Форма прошла учебную проверку; данные не отправлены.');
        console.table({
            orderNumber,
            name: fields.name?.value.trim() ?? '',
            email: fields.email?.value.trim() ?? '',
            phone: fields.phone?.value.trim() ?? '',
            item: orderTitle
        });

        if (orderedCart && typeof clearCart === 'function') {
            clearCart();
            populateProductOptions();
        }

        const successText = `Заявка №${orderNumber} (${orderTitle}${amountInfo}) принята! Это учебная демонстрация — данные на сервер не отправляются.`;
        const parentDialog = formElement.closest('dialog');

        formElement.reset();

        if (parentDialog?.open) {
            parentDialog.close();
            const pageBanner = document.querySelector('#success-message');
            if (pageBanner) {
                pageBanner.textContent = successText;
                pageBanner.hidden = false;
            }
            if (typeof showToast === 'function') {
                showToast(`Заявка №${orderNumber} оформлена!`);
            }
        } else {
            window.setTimeout(() => {
                setFormStatus(successText, 'success');
                formMessage?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 0);
        }
    });
}

document.querySelectorAll('.order-form').forEach(setupOrderForm);
