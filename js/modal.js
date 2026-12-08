// ============================================================================
// js/modal.js — Модальное окно быстрого заказа (<dialog id="order-dialog">)
// ============================================================================

let lastModalTrigger = null;

// Открывает модальное окно для выбранного товара и очищает прошлые ошибки
function openOrderModal(productId, triggerElement = null) {
    const orderDialog = document.querySelector('#order-dialog');
    const selectedProduct = findProductById(products, productId);

    if (!orderDialog || !selectedProduct) {
        return;
    }

    lastModalTrigger = triggerElement || document.activeElement;

    // Сбрасываем поля и сообщения валидации от предыдущего открытия
    const modalForm = orderDialog.querySelector('.order-form');
    if (modalForm) {
        modalForm.reset();
        modalForm._clearValidationUI?.();
    }

    const pageSuccessBanner = document.querySelector('#success-message');
    if (pageSuccessBanner) {
        pageSuccessBanner.hidden = true;
        pageSuccessBanner.textContent = '';
    }

    // Записываем название и актуальную цену выбранного фото
    const labelText = `${selectedProduct.title} — ${formatPrice(getEffectivePrice(selectedProduct))}`;
    const selectedProductInput = orderDialog.querySelector('#selected-product');
    const dialogProductText = orderDialog.querySelector('#order-dialog-product');

    if (selectedProductInput) {
        selectedProductInput.value = labelText;
    }
    if (dialogProductText) {
        dialogProductText.textContent = `Вы заказываете: ${labelText}`;
    }

    orderDialog.showModal();
}

// Подключает закрытие окна и возврат фокуса на кнопку-источник
function initOrderModal() {
    const orderDialog = document.querySelector('#order-dialog');
    if (!orderDialog) {
        return;
    }

    const closeBtn = orderDialog.querySelector('#close-order-dialog');
    closeBtn?.addEventListener('click', () => orderDialog.close());

    // Закрытие при клике по затемнённой подложке вокруг окна
    orderDialog.addEventListener('click', (event) => {
        if (event.target === orderDialog) {
            orderDialog.close();
        }
    });

    // Очистка ошибок и возврат фокуса после закрытия (в т.ч. по клавише Escape)
    orderDialog.addEventListener('close', () => {
        orderDialog.querySelector('.order-form')?._clearValidationUI?.();

        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            lastModalTrigger.focus();
            lastModalTrigger = null;
        }
    });
}

initOrderModal();
