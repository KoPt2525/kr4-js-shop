function formatPrice(price) {
    return `${price.toLocaleString('ru-RU')} руб.`;
}

function calculateDiscount(price, discountPercent) {
    return Math.round((price * discountPercent) / 100);
}

function calculateFinalPrice(price, discountPercent) {
    const discountValue = calculateDiscount(price, discountPercent);
    return price - discountValue;
}

function getProductStatus(productItem) {
    if (productItem.isAvailable) {
        return 'В наличии';
    }

    return 'Нет в наличии';
}

function createProductSummary(productItem) {
    const finalPrice = calculateFinalPrice(productItem.price, productItem.discountPercent);
    const status = getProductStatus(productItem);

    return `${productItem.title}: ${formatPrice(finalPrice)}. Статус: ${status}.`;
}

if (typeof product !== 'undefined') {
    console.log('Файл main.js подключён');
    console.table(product);

    const productSummary = createProductSummary(product);
    console.log(productSummary);

    const messageElement = document.querySelector('.js-message');
    const productOutputElement = document.querySelector('.product-output');

    if (messageElement) {
        messageElement.textContent = 'JavaScript подключён корректно.';
    }

    if (productOutputElement) {
        productOutputElement.textContent = productSummary;
    }
}

const orderDialog = document.getElementById('order-dialog');
const orderButtons = document.querySelectorAll('.product-card__button');
const closeDialogButton = document.getElementById('close-order-dialog');
const selectedProductInput = document.getElementById('selected-product');
const dialogProductText = document.getElementById('order-dialog-product');

if (orderDialog) {
    orderButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const productName = button.dataset.product;
            selectedProductInput.value = productName;
            dialogProductText.textContent = `Вы заказываете: ${productName}`;
            orderDialog.showModal();
        });
    });

    if (closeDialogButton) {
        closeDialogButton.addEventListener('click', () => {
            orderDialog.close();
        });
    }
}

const orderForm = document.getElementById('order-form');
const successMessage = document.getElementById('success-message');

if (orderForm) {
    orderForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const formElements = Array.from(orderForm.elements);
        formElements.forEach((element) => {
            if (element.willValidate) {
                element.removeAttribute('aria-invalid');
            }
        });

        if (!orderForm.checkValidity()) {
            formElements.forEach((element) => {
                if (element.willValidate && !element.checkValidity()) {
                    element.setAttribute('aria-invalid', 'true');
                }
            });

            orderForm.reportValidity();
            return;
        }

        if (successMessage) {
            successMessage.hidden = false;
            successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        orderForm.reset();

        if (orderDialog) {
            orderDialog.close();
        }
    });

    orderForm.addEventListener('reset', () => {
        Array.from(orderForm.elements).forEach((element) => {
            element.removeAttribute('aria-invalid');
        });
    });
}
