function extractPhoneDigits(rawValue) {
    const digits = String(rawValue ?? '').replace(/\D/g, '');
    if (digits === '') {
        return '';
    }
    if (digits.startsWith('8')) {
        return `7${digits.slice(1)}`;
    }
    if (digits.startsWith('7')) {
        return digits;
    }
    return `7${digits}`;
}

function formatRussianPhoneFromDigits(normalizedDigits) {
    if (!normalizedDigits) {
        return '';
    }

    const capped = normalizedDigits.slice(0, 11);
    const body = capped.slice(1);

    let formatted = '+7';
    if (body.length > 0) {
        formatted += ` (${body.slice(0, 3)}`;
    }
    if (body.length >= 3) {
        formatted += ')';
    }
    if (body.length > 3) {
        formatted += ` ${body.slice(3, 6)}`;
    }
    if (body.length > 6) {
        formatted += `-${body.slice(6, 8)}`;
    }
    if (body.length > 8) {
        formatted += `-${body.slice(8, 10)}`;
    }

    return formatted;
}

function formatRussianPhone(rawValue) {
    return formatRussianPhoneFromDigits(extractPhoneDigits(rawValue));
}

function countNormalizedDigitsBeforeCursor(rawValue, cursorIndex) {
    const fullDigits = extractPhoneDigits(rawValue);
    if (!fullDigits) {
        return 0;
    }

    const rawBefore = rawValue.slice(0, cursorIndex);
    const rawDigitsBefore = rawBefore.replace(/\D/g, '');
    if (rawDigitsBefore === '') {
        return 0;
    }

    const rawAllDigits = rawValue.replace(/\D/g, '');
    const hadImplicitPrefix = !rawAllDigits.startsWith('7') && !rawAllDigits.startsWith('8');
    const count = rawDigitsBefore.length + (hadImplicitPrefix ? 1 : 0);
    return Math.min(11, count);
}

function findCursorPositionAfterDigitCount(formattedPhone, targetDigitCount) {
    if (!formattedPhone || targetDigitCount <= 0) {
        return 0;
    }

    let seenDigits = 0;
    for (let i = 0; i < formattedPhone.length; i += 1) {
        if (/\d/.test(formattedPhone[i])) {
            seenDigits += 1;
            if (seenDigits === targetDigitCount) {
                return i + 1;
            }
        }
    }

    return formattedPhone.length;
}

function getTodayIsoLocal() {
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function showFieldError(input, errorElement, message) {
    if (!input) {
        return;
    }
    if (errorElement) {
        errorElement.textContent = message;
        if (errorElement.id) {
            input.setAttribute('aria-describedby', errorElement.id);
        }
    }
    input.setAttribute('aria-invalid', 'true');
}

function clearFieldError(input, errorElement) {
    if (!input) {
        return;
    }
    if (errorElement) {
        errorElement.textContent = '';
    }
    input.removeAttribute('aria-invalid');
}

function setupOrderForm(formElement) {
    if (!formElement) {
        return;
    }

    const nameInput = formElement.querySelector('[name="name"]');
    const emailInput = formElement.querySelector('[name="email"]');
    const phoneInput = formElement.querySelector('[name="phone"]');
    const productSelect = formElement.querySelector('[name="product"]');
    const topicSelect = formElement.querySelector('[name="topic"]');
    const quantityInput = formElement.querySelector('[name="quantity"]');
    const dateInput = formElement.querySelector('[name="date"]');
    const agreementInput = formElement.querySelector('[name="agreement"]');

    const nameError = formElement.querySelector('[data-error-for="name"]');
    const emailError = formElement.querySelector('[data-error-for="email"]');
    const phoneError = formElement.querySelector('[data-error-for="phone"]');
    const productError = formElement.querySelector('[data-error-for="product"]');
    const topicError = formElement.querySelector('[data-error-for="topic"]');
    const quantityError = formElement.querySelector('[data-error-for="quantity"]');
    const dateError = formElement.querySelector('[data-error-for="date"]');
    const agreementError = formElement.querySelector('[data-error-for="agreement"]');

    const formMessage = formElement.querySelector('.form-message');
    const orderPreview = formElement.querySelector('[data-order-preview]');

    if (dateInput) {
        dateInput.min = getTodayIsoLocal();
    }

    function hideGlobalSuccessBanner() {
        const pageSuccessBanner = document.querySelector('#success-message');
        if (pageSuccessBanner) {
            pageSuccessBanner.hidden = true;
            pageSuccessBanner.textContent = '';
        }
    }

    function populateProductOptions() {
        if (!productSelect || typeof products === 'undefined') {
            return;
        }

        productSelect.replaceChildren();

        const placeholderOption = document.createElement('option');
        placeholderOption.value = '';
        placeholderOption.textContent = 'Выберите фото или корзину';
        productSelect.append(placeholderOption);

        if (typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            if (totals.totalCount > 0) {
                const cartOption = document.createElement('option');
                cartOption.value = 'cart';
                cartOption.textContent = `Вся корзина (${totals.totalCount} шт. — ${formatPrice(totals.finalTotal)})`;
                productSelect.append(cartOption);
            }
        }

        products.forEach((item) => {
            if (!item.isAvailable) {
                return;
            }
            const option = document.createElement('option');
            option.value = item.slug;
            option.textContent = `${item.title} — ${formatPrice(getEffectivePrice(item))}`;
            productSelect.append(option);
        });

        const params = new URLSearchParams(window.location.search);
        const requestedProduct = params.get('product');
        const requestedSource = params.get('source');

        let initialValue = '';
        if (requestedSource === 'cart' && productSelect.querySelector('option[value="cart"]')) {
            initialValue = 'cart';
        } else if (
            requestedProduct &&
            productSelect.querySelector(`option[value="${CSS.escape(requestedProduct)}"]`)
        ) {
            initialValue = requestedProduct;
        } else if (productSelect.querySelector('option[value="cart"]')) {
            initialValue = 'cart';
        }

        productSelect.value = initialValue;
    }

    function updateOrderPreview() {
        const selectedValue = productSelect ? productSelect.value : '';

        if (quantityInput) {
            quantityInput.disabled = selectedValue === 'cart';
        }

        if (!orderPreview || !productSelect) {
            return;
        }

        if (!selectedValue) {
            orderPreview.hidden = true;
            orderPreview.textContent = '';
            return;
        }

        if (selectedValue === 'cart' && typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            if (totals.totalCount > 0) {
                orderPreview.hidden = false;
                orderPreview.textContent = `Оформление корзины: ${totals.totalCount} шт. на сумму ${formatPrice(totals.finalTotal)}`;
                return;
            }
        }

        const selectedProduct = findProductBySlug(products, selectedValue);
        if (!selectedProduct) {
            orderPreview.hidden = true;
            orderPreview.textContent = '';
            return;
        }

        const rawQty = quantityInput ? quantityInput.value.trim() : '1';
        const parsedQty = Number(rawQty);
        if (rawQty === '' || !Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 10) {
            orderPreview.hidden = false;
            orderPreview.textContent = 'Укажите целое количество от 1 до 10 шт. для расчёта суммы.';
            return;
        }

        const sum = getEffectivePrice(selectedProduct) * parsedQty;
        orderPreview.hidden = false;
        orderPreview.textContent = `К оплате за «${selectedProduct.title}» (${parsedQty} шт.): ${formatPrice(sum)}`;
    }

    function validateName() {
        if (!nameInput) {
            return true;
        }
        const value = nameInput.value.trim();
        if (value.length < 2) {
            showFieldError(nameInput, nameError, 'Введите имя не короче 2 символов.');
            return false;
        }
        clearFieldError(nameInput, nameError);
        return true;
    }

    function validateEmail() {
        if (!emailInput) {
            return true;
        }
        const value = emailInput.value.trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(value)) {
            showFieldError(emailInput, emailError, 'Введите корректный e-mail (например, ivan@mail.ru).');
            return false;
        }
        clearFieldError(emailInput, emailError);
        return true;
    }

    function validatePhone() {
        if (!phoneInput) {
            return true;
        }
        const normalized = extractPhoneDigits(phoneInput.value);
        if (normalized.length !== 11 || !normalized.startsWith('7')) {
            showFieldError(phoneInput, phoneError, 'Введите корректный номер телефона из 11 цифр.');
            return false;
        }
        clearFieldError(phoneInput, phoneError);
        return true;
    }

    function validateProduct() {
        if (!productSelect) {
            return true;
        }
        if (productSelect.value.trim() === '') {
            showFieldError(productSelect, productError, 'Выберите фотографию или корзину для заказа.');
            return false;
        }
        clearFieldError(productSelect, productError);
        return true;
    }

    function validateTopic() {
        if (!topicSelect) {
            return true;
        }
        if (topicSelect.value.trim() === '') {
            showFieldError(topicSelect, topicError, 'Выберите тему заявки.');
            return false;
        }
        clearFieldError(topicSelect, topicError);
        return true;
    }

    function validateQuantity() {
        if (!quantityInput || quantityInput.disabled) {
            clearFieldError(quantityInput, quantityError);
            return true;
        }
        const raw = quantityInput.value.trim();
        const num = Number(raw);
        if (raw === '' || !Number.isInteger(num) || num < 1 || num > 10) {
            showFieldError(quantityInput, quantityError, 'Укажите целое количество от 1 до 10.');
            return false;
        }
        clearFieldError(quantityInput, quantityError);
        return true;
    }

    function validateDate() {
        if (!dateInput) {
            return true;
        }
        const raw = dateInput.value.trim();
        if (raw === '') {
            clearFieldError(dateInput, dateError);
            return true;
        }
        const today = getTodayIsoLocal();
        if (raw < today) {
            showFieldError(dateInput, dateError, 'Дата связи не может быть в прошлом.');
            return false;
        }
        clearFieldError(dateInput, dateError);
        return true;
    }

    function validateAgreement() {
        if (!agreementInput) {
            return true;
        }
        if (!agreementInput.checked) {
            showFieldError(agreementInput, agreementError, 'Подтвердите согласие на обработку данных.');
            return false;
        }
        clearFieldError(agreementInput, agreementError);
        return true;
    }

    function setFormStatus(message, type) {
        if (!formMessage) {
            return;
        }
        formMessage.textContent = message;
        formMessage.classList.remove('form-message--error', 'form-message--success');
        if (type === 'error') {
            formMessage.classList.add('form-message--error');
        } else if (type === 'success') {
            formMessage.classList.add('form-message--success');
        }
    }

    function clearAllErrorsAndMessages() {
        clearFieldError(nameInput, nameError);
        clearFieldError(emailInput, emailError);
        clearFieldError(phoneInput, phoneError);
        clearFieldError(productSelect, productError);
        clearFieldError(topicSelect, topicError);
        clearFieldError(quantityInput, quantityError);
        clearFieldError(dateInput, dateError);
        clearFieldError(agreementInput, agreementError);
        setFormStatus('', '');
    }

    formElement._clearValidationUI = clearAllErrorsAndMessages;

    populateProductOptions();
    updateOrderPreview();

    if (nameInput) {
        nameInput.addEventListener('input', () => {
            if (nameInput.hasAttribute('aria-invalid') || nameInput.value.trim().length >= 2) {
                validateName();
            }
        });
        nameInput.addEventListener('blur', () => {
            if (nameInput.value.trim() !== '') {
                validateName();
            }
        });
    }

    if (emailInput) {
        emailInput.addEventListener('input', () => {
            if (emailInput.hasAttribute('aria-invalid')) {
                validateEmail();
            }
        });
        emailInput.addEventListener('blur', () => {
            if (emailInput.value.trim() !== '') {
                validateEmail();
            }
        });
    }

    if (phoneInput) {
        phoneInput.addEventListener('keydown', (event) => {
            if (event.key !== 'Backspace') {
                return;
            }
            const start = phoneInput.selectionStart;
            const end = phoneInput.selectionEnd;
            if (start === null || start !== end || start === 0) {
                return;
            }

            const currentVal = phoneInput.value;
            const prevChar = currentVal[start - 1];
            if (!/\D/.test(prevChar)) {
                return;
            }

            event.preventDefault();
            const allDigits = extractPhoneDigits(currentVal).slice(0, 11);
            const digitsLeft = countNormalizedDigitsBeforeCursor(currentVal, start);

            if (digitsLeft <= 1 || allDigits.length <= 1) {
                phoneInput.value = '';
            } else {
                const nextDigits =
                    allDigits.slice(0, digitsLeft - 1) + allDigits.slice(digitsLeft);
                if (nextDigits.length <= 1) {
                    phoneInput.value = '';
                } else {
                    const formatted = formatRussianPhoneFromDigits(nextDigits);
                    const nextPos = findCursorPositionAfterDigitCount(formatted, digitsLeft - 1);
                    phoneInput.value = formatted;
                    phoneInput.setSelectionRange(nextPos, nextPos);
                }
            }

            if (phoneInput.hasAttribute('aria-invalid')) {
                validatePhone();
            }
        });

        phoneInput.addEventListener('input', (event) => {
            const rawVal = phoneInput.value;
            const cursor = phoneInput.selectionStart ?? rawVal.length;
            const normalizedDigits = extractPhoneDigits(rawVal).slice(0, 11);

            if (
                event.inputType &&
                event.inputType.startsWith('delete') &&
                normalizedDigits.length <= 1
            ) {
                phoneInput.value = '';
            } else {
                const targetDigitsLeft = countNormalizedDigitsBeforeCursor(rawVal, cursor);
                const formatted = formatRussianPhoneFromDigits(normalizedDigits);
                const nextPos = findCursorPositionAfterDigitCount(formatted, targetDigitsLeft);
                phoneInput.value = formatted;
                phoneInput.setSelectionRange(nextPos, nextPos);
            }

            if (phoneInput.hasAttribute('aria-invalid')) {
                validatePhone();
            }
        });

        phoneInput.addEventListener('blur', () => {
            if (phoneInput.value.trim() !== '') {
                validatePhone();
            }
        });
    }

    if (productSelect) {
        productSelect.addEventListener('change', () => {
            validateProduct();
            updateOrderPreview();
            if (quantityInput && quantityInput.disabled) {
                clearFieldError(quantityInput, quantityError);
            }
        });
    }

    if (topicSelect) {
        topicSelect.addEventListener('change', validateTopic);
    }

    if (quantityInput) {
        quantityInput.addEventListener('input', () => {
            validateQuantity();
            updateOrderPreview();
        });
    }

    if (dateInput) {
        dateInput.addEventListener('change', validateDate);
        dateInput.addEventListener('input', () => {
            if (dateInput.hasAttribute('aria-invalid')) {
                validateDate();
            }
        });
    }

    if (agreementInput) {
        agreementInput.addEventListener('change', validateAgreement);
    }

    formElement.addEventListener('reset', () => {
        clearAllErrorsAndMessages();
        hideGlobalSuccessBanner();
        window.setTimeout(() => {
            clearAllErrorsAndMessages();
            updateOrderPreview();
        }, 0);
    });

    formElement.addEventListener('submit', (event) => {
        event.preventDefault();
        hideGlobalSuccessBanner();

        const isNameValid = validateName();
        const isEmailValid = validateEmail();
        const isPhoneValid = validatePhone();
        const isProductValid = validateProduct();
        const isTopicValid = validateTopic();
        const isQuantityValid = validateQuantity();
        const isDateValid = validateDate();
        const isAgreementValid = validateAgreement();

        const isFormValid =
            isNameValid &&
            isEmailValid &&
            isPhoneValid &&
            isProductValid &&
            isTopicValid &&
            isQuantityValid &&
            isDateValid &&
            isAgreementValid;

        if (!isFormValid) {
            setFormStatus('Проверьте выделенные поля формы.', 'error');
            const firstInvalid = formElement.querySelector('[aria-invalid="true"]');
            if (firstInvalid) {
                firstInvalid.focus();
            }
            return;
        }

        const selectedProductField = formElement.querySelector('[name="selected-product"]');
        const orderedCart = productSelect && productSelect.value === 'cart';

        let orderTitle = 'Индивидуальная заявка';
        let orderAmountText = '';

        if (orderedCart && typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            orderTitle = `Корзина (${totals.totalCount} шт.)`;
            orderAmountText = ` на сумму ${formatPrice(totals.finalTotal)}`;
        } else if (productSelect && productSelect.value) {
            const item = findProductBySlug(products, productSelect.value);
            const qty = quantityInput ? Number(quantityInput.value) || 1 : 1;
            if (item) {
                orderTitle = `${item.title} (${qty} шт.)`;
                orderAmountText = ` на сумму ${formatPrice(getEffectivePrice(item) * qty)}`;
            }
        } else if (selectedProductField && selectedProductField.value) {
            orderTitle = selectedProductField.value;
        }

        const orderNumber = Math.floor(100000 + Math.random() * 900000);
        const requestData = {
            orderNumber,
            name: nameInput ? nameInput.value.trim() : '',
            email: emailInput ? emailInput.value.trim() : '',
            phone: phoneInput ? phoneInput.value.trim() : '',
            item: orderTitle
        };

        console.log('Форма прошла учебную проверку; данные не отправлены.');
        console.table(requestData);

        if (orderedCart && typeof clearCart === 'function') {
            clearCart();
            populateProductOptions();
        }

        const confirmationText = `Заявка №${orderNumber} (${orderTitle}${orderAmountText}) принята! Это учебная демонстрация — данные на сервер не отправляются.`;

        const parentDialog = formElement.closest('dialog');
        formElement.reset();

        if (parentDialog && parentDialog.open) {
            parentDialog.close();
            const pageSuccessBanner = document.querySelector('#success-message');
            if (pageSuccessBanner) {
                pageSuccessBanner.textContent = confirmationText;
                pageSuccessBanner.hidden = false;
            }
            if (typeof showToast === 'function') {
                showToast(`Заявка №${orderNumber} оформлена!`);
            }
        } else {
            window.setTimeout(() => {
                setFormStatus(confirmationText, 'success');
                if (formMessage) {
                    formMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 0);
        }
    });
}

document.querySelectorAll('.order-form').forEach((formElement) => {
    setupOrderForm(formElement);
});
