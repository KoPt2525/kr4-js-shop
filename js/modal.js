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

    const modalForm = orderDialog.querySelector('.order-form');
    if (modalForm) {
        modalForm.reset();
        if (typeof modalForm._clearValidationUI === 'function') {
            modalForm._clearValidationUI();
        }
    }

    const pageSuccessBanner = document.querySelector('#success-message');
    if (pageSuccessBanner) {
        pageSuccessBanner.hidden = true;
        pageSuccessBanner.textContent = '';
    }

    const selectedProductInput = orderDialog.querySelector('#selected-product');
    const dialogProductText = orderDialog.querySelector('#order-dialog-product');

    const finalPrice = getEffectivePrice(selectedProduct);
    const labelText = `${selectedProduct.title} — ${formatPrice(finalPrice)}`;

    if (selectedProductInput) {
        selectedProductInput.value = labelText;
    }

    if (dialogProductText) {
        dialogProductText.textContent = `Вы заказываете: ${labelText}`;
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
        const modalForm = orderDialog.querySelector('.order-form');
        if (modalForm && typeof modalForm._clearValidationUI === 'function') {
            modalForm._clearValidationUI();
        }
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            lastModalTrigger.focus();
            lastModalTrigger = null;
        }
    });
}

initOrderModal();
