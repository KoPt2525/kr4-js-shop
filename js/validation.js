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

function formatRussianPhone(rawValue) {
    const digits = extractPhoneDigits(rawValue);
    if (!digits) {
        return '';
    }

    const visible = digits.slice(0, 11);
    const extra = digits.slice(11);
    const body = visible.slice(1);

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
    if (extra.length > 0) {
        formatted += ` ${extra}`;
    }

    return formatted;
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
    const agreementInput = formElement.querySelector('[name="agreement"]');

    const nameError = formElement.querySelector('[data-error-for="name"]');
    const emailError = formElement.querySelector('[data-error-for="email"]');
    const phoneError = formElement.querySelector('[data-error-for="phone"]');
    const productError = formElement.querySelector('[data-error-for="product"]');
    const topicError = formElement.querySelector('[data-error-for="topic"]');
    const quantityError = formElement.querySelector('[data-error-for="quantity"]');
    const agreementError = formElement.querySelector('[data-error-for="agreement"]');

    const formMessage = formElement.querySelector('.form-message');
    const orderPreview = formElement.querySelector('[data-order-preview]');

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

        if (requestedSource === 'cart' && productSelect.querySelector('option[value="cart"]')) {
            productSelect.value = 'cart';
        } else if (requestedProduct && productSelect.querySelector(`option[value="${CSS.escape(requestedProduct)}"]`)) {
            productSelect.value = requestedProduct;
        } else if (productSelect.querySelector('option[value="cart"]')) {
            productSelect.value = 'cart';
        }
    }

    function updateOrderPreview() {
        if (!orderPreview || !productSelect) {
            return;
        }

        const selectedValue = productSelect.value;
        if (!selectedValue) {
            orderPreview.hidden = true;
            orderPreview.textContent = '';
            return;
        }

        if (selectedValue === 'cart' && typeof calculateCartTotals === 'function') {
            const totals = calculateCartTotals();
            if (totals.totalCount > 0) {
                if (quantityInput) {
                    quantityInput.disabled = true;
                }
                orderPreview.hidden = false;
                orderPreview.textContent = `Оформление корзины: ${totals.totalCount} шт. на сумму ${formatPrice(totals.finalTotal)}.`;
                return;
            }
        }

        if (quantityInput) {
            quantityInput.disabled = false;
        }

        const selectedProduct = findProductBySlug(products, selectedValue);
        if (!selectedProduct) {
            orderPreview.hidden = true;
            return;
        }

        const rawQty = quantityInput ? quantityInput.value.trim() : '1';
        const qty = rawQty !== '' && Number.isFinite(Number(rawQty)) ? Math.max(1, Number(rawQty)) : 1;
        const sum = getEffectivePrice(selectedProduct) * qty;

        orderPreview.hidden = false;
        orderPreview.textContent = `К оплате за «${selectedProduct.title}» (${qty} шт.): ${formatPrice(sum)}`;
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
        const rawDigits = phoneInput.value.replace(/\D/g, '');
        const normalized = extractPhoneDigits(phoneInput.value);
        if (rawDigits.length !== 11 || normalized.length !== 11 || !normalized.startsWith('7')) {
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

    populateProductOptions();
    updateOrderPreview();

    if (nameInput) {
        nameInput.addEventListener('input', validateName);
    }

    if (emailInput) {
        emailInput.addEventListener('input', validateEmail);
    }

    if (phoneInput) {
        phoneInput.addEventListener('input', () => {
            const cursorAtEnd = phoneInput.selectionStart === phoneInput.value.length;
            const formatted = formatRussianPhone(phoneInput.value);
            phoneInput.value = formatted;
            if (cursorAtEnd) {
                phoneInput.setSelectionRange(formatted.length, formatted.length);
            }
            validatePhone();
        });
    }

    if (productSelect) {
        productSelect.addEventListener('change', () => {
            validateProduct();
            updateOrderPreview();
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

    if (agreementInput) {
        agreementInput.addEventListener('change', validateAgreement);
    }

    formElement.addEventListener('reset', () => {
        clearFieldError(nameInput, nameError);
        clearFieldError(emailInput, emailError);
        clearFieldError(phoneInput, phoneError);
        clearFieldError(productSelect, productError);
        clearFieldError(topicSelect, topicError);
        clearFieldError(quantityInput, quantityError);
        clearFieldError(agreementInput, agreementError);
        if (quantityInput) {
            quantityInput.disabled = false;
        }
        setFormStatus('', '');
        window.setTimeout(updateOrderPreview, 0);
    });

    formElement.addEventListener('submit', (event) => {
        event.preventDefault();

        const isNameValid = validateName();
        const isEmailValid = validateEmail();
        const isPhoneValid = validatePhone();
        const isProductValid = validateProduct();
        const isTopicValid = validateTopic();
        const isQuantityValid = validateQuantity();
        const isAgreementValid = validateAgreement();

        const isFormValid =
            isNameValid &&
            isEmailValid &&
            isPhoneValid &&
            isProductValid &&
            isTopicValid &&
            isQuantityValid &&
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

        formElement.reset();
        setFormStatus(confirmationText, 'success');

        const pageSuccessBanner = document.querySelector('#success-message');
        if (pageSuccessBanner) {
            pageSuccessBanner.textContent = confirmationText;
            pageSuccessBanner.hidden = false;
        }

        const parentDialog = formElement.closest('dialog');
        if (parentDialog && parentDialog.open) {
            parentDialog.close();
            if (typeof showToast === 'function') {
                showToast(`Заявка №${orderNumber} оформлена!`);
            }
            if (pageSuccessBanner) {
                pageSuccessBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        } else if (formMessage) {
            formMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

document.querySelectorAll('.order-form').forEach((formElement) => {
    setupOrderForm(formElement);
});
