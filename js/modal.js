let lastModalTrigger = null;

function openOrderModal(productId, triggerElement = null) {
    const orderDialog = document.querySelector('#order-dialog');
    if (!orderDialog) {
        return;
    }

    const selectedProduct = findProductById(products, productId);
    if (!selectedProduct) {
        return;
    }

    lastModalTrigger = triggerElement || document.activeElement;

    const selectedProductInput = orderDialog.querySelector('#selected-product');
    const dialogProductText = orderDialog.querySelector('#order-dialog-product');
    const formMessage = orderDialog.querySelector('.form-message');

    const finalPrice = getEffectivePrice(selectedProduct);
    const labelText = `${selectedProduct.title} — ${formatPrice(finalPrice)}`;

    if (selectedProductInput) {
        selectedProductInput.value = labelText;
    }

    if (dialogProductText) {
        dialogProductText.textContent = `Вы заказываете: ${labelText}`;
    }

    if (formMessage) {
        formMessage.textContent = '';
        formMessage.classList.remove('form-message--error', 'form-message--success');
    }

    orderDialog.showModal();
}

function initOrderModal() {
    const orderDialog = document.querySelector('#order-dialog');
    if (!orderDialog) {
        return;
    }

    const closeDialogButton = orderDialog.querySelector('#close-order-dialog');
    if (closeDialogButton) {
        closeDialogButton.addEventListener('click', () => {
            orderDialog.close();
        });
    }

    orderDialog.addEventListener('click', (event) => {
        if (event.target === orderDialog) {
            orderDialog.close();
        }
    });

    orderDialog.addEventListener('close', () => {
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            lastModalTrigger.focus();
            lastModalTrigger = null;
        }
    });
}

initOrderModal();
