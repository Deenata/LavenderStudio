// Checkout - Lavender Store
// Mengambil data keranjang dari localStorage, menampilkan ringkasan pesanan,
// form data pembeli, simulasi pembayaran QRIS, upload bukti, dan status pembayaran.

const CHECKOUT_CART_KEY = 'lavender_cart';
const ORDERS_STORAGE_KEY = 'lavender_orders';

function generateOrderCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'LV-';
    for (let i = 0; i < 6; i++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
}

function loadOrdersFromStorage() {
    try {
        const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.error('Gagal memuat orders dari localStorage', err);
        return [];
    }
}

function saveOrdersToStorage(orders) {
    try {
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (err) {
        console.error('Gagal menyimpan orders ke localStorage', err);
    }
}

function checkoutFormatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}

function loadCheckoutCart() {
    try {
        const raw = localStorage.getItem(CHECKOUT_CART_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data
            .map(item => ({
                id: Number(item.id),
                name: String(item.name || ''),
                price: Number(item.price),
                emoji: item.emoji || '🛍️',
                qty: Number(item.qty) || 0
            }))
            .filter(item => Number.isFinite(item.id) && Number.isFinite(item.price) && item.qty > 0);
    } catch (err) {
        console.error('Gagal membaca cart checkout', err);
        return [];
    }
}

let checkoutCartItems = [];
let paymentCountdownInterval = null;

function renderOrderSummary() {
    const tbody = document.getElementById('orderItems');
    const subtotalEl = document.getElementById('orderSubtotal');
    const totalEl = document.getElementById('orderTotal');
    const countEl = document.getElementById('orderItemCount');

    if (!tbody) return;

    if (!checkoutCartItems || checkoutCartItems.length === 0) {
        tbody.innerHTML = '';
        if (subtotalEl) subtotalEl.textContent = checkoutFormatRupiah(0);
        if (totalEl) totalEl.textContent = checkoutFormatRupiah(0);
        if (countEl) countEl.textContent = '0';
        return;
    }

    const rows = checkoutCartItems.map(item => {
        const subtotal = item.price * item.qty;
        return `
            <tr>
                <td>
                    <div class="order-product">
                        <div class="order-product-emoji">${item.emoji}</div>
                        <div>
                            <div class="order-product-name">${item.name}</div>
                            <div class="order-meta">Qty: ${item.qty}</div>
                        </div>
                    </div>
                </td>
                <td>${checkoutFormatRupiah(item.price)}</td>
                <td>${checkoutFormatRupiah(subtotal)}</td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rows;

    const subtotal = checkoutCartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const total = subtotal; // bisa ditambah ongkir/diskon jika dibutuhkan
    const count = checkoutCartItems.reduce((sum, item) => sum + item.qty, 0);

    if (subtotalEl) subtotalEl.textContent = checkoutFormatRupiah(subtotal);
    if (totalEl) totalEl.textContent = checkoutFormatRupiah(total);
    if (countEl) countEl.textContent = String(count);

    const paymentTotalEl = document.getElementById('paymentTotal');
    if (paymentTotalEl) paymentTotalEl.textContent = checkoutFormatRupiah(total);
}

function startPaymentCountdown(durationSeconds) {
    const timerEl = document.getElementById('paymentTimer');
    if (!timerEl) return;

    if (paymentCountdownInterval) clearInterval(paymentCountdownInterval);

    let remaining = durationSeconds;

    function update() {
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;
        timerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        if (remaining <= 0) {
            clearInterval(paymentCountdownInterval);
            const statusEl = document.getElementById('paymentStatus');
            if (statusEl && !statusEl.classList.contains('status-badge--success')) {
                statusEl.textContent = 'Waktu habis';
                statusEl.classList.remove('status-badge--pending');
            }
            const submitBtn = document.getElementById('submitProofBtn');
            if (submitBtn) submitBtn.disabled = true;
            return;
        }

        remaining -= 1;
    }

    update();
    paymentCountdownInterval = setInterval(update, 1000);
}

function initUploadArea() {
    const fileInput = document.getElementById('paymentProof');
    const previewImg = document.getElementById('paymentPreview');
    const submitBtn = document.getElementById('submitProofBtn');
    const statusEl = document.getElementById('paymentStatus');

    if (!fileInput || !submitBtn || !statusEl) return;

    if (previewImg) {
        previewImg.style.display = 'none';
    }
    submitBtn.disabled = true;

    fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
            if (previewImg) {
                previewImg.src = '';
                previewImg.style.display = 'none';
            }
            submitBtn.disabled = true;
            return;
        }

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        if (!validTypes.includes(file.type)) {
            alert('Format file tidak didukung. Gunakan JPG, JPEG, atau PNG.');
            fileInput.value = '';
            if (previewImg) {
                previewImg.src = '';
                previewImg.style.display = 'none';
            }
            submitBtn.disabled = true;
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            if (previewImg && e.target) {
                previewImg.src = e.target.result;
                previewImg.style.display = 'block';
            }
        };
        reader.readAsDataURL(file);

        submitBtn.disabled = false;
    });

    submitBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
            alert('Silakan unggah bukti pembayaran terlebih dahulu.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Memproses...';

        setTimeout(() => {
            if (paymentCountdownInterval) clearInterval(paymentCountdownInterval);

            statusEl.textContent = 'Pembayaran berhasil';
            statusEl.classList.remove('status-badge--pending');
            statusEl.classList.add('status-badge--success');

            const timerEl = document.getElementById('paymentTimer');
            if (timerEl) timerEl.textContent = 'Selesai';

            const successBox = document.getElementById('paymentSuccess');
            if (successBox) successBox.style.display = 'block';

            // Simpan pesanan (simulasi) ke localStorage
            try {
                const buyerNameInput = document.getElementById('buyerName');
                const buyerPhoneInput = document.getElementById('buyerPhone');
                const buyerEmailInput = document.getElementById('buyerEmail');

                const orderCode = generateOrderCode();
                const subtotal = checkoutCartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
                const order = {
                    orderCode,
                    status: 'Diproses',
                    createdAt: new Date().toISOString(),
                    buyer: {
                        name: buyerNameInput?.value || '',
                        phone: buyerPhoneInput?.value || '',
                        email: buyerEmailInput?.value || ''
                    },
                    items: checkoutCartItems,
                    total: subtotal
                };

                const orders = loadOrdersFromStorage();
                orders.unshift(order);
                saveOrdersToStorage(orders);

                // Update tombol "Lihat Pesanan" agar langsung membuka detail pesanan terbaru
                const viewOrderBtn = document.getElementById('viewOrderBtn');
                if (viewOrderBtn) viewOrderBtn.setAttribute('href', `pesanan.html?code=${encodeURIComponent(orderCode)}`);
            } catch (err) {
                console.error('Gagal menyimpan pesanan', err);
            }

            // Kosongkan keranjang dari localStorage (simulasi)
            try {
                localStorage.removeItem(CHECKOUT_CART_KEY);
            } catch (err) {
                console.error('Gagal menghapus cart dari localStorage', err);
            }

            const buyerNameInput = document.getElementById('buyerName');
            const buyerEmailInput = document.getElementById('buyerEmail');
            const successText = document.getElementById('paymentSuccessText');
            if (successText) {
                const name = buyerNameInput && buyerNameInput.value ? buyerNameInput.value : '';
                const email = buyerEmailInput && buyerEmailInput.value ? buyerEmailInput.value : '';
                const deliveryInfo = email
                    ? `Hasil desain akan dikirim ke ${email} atau via link Google Drive.`
                    : 'Hasil desain akan dikirim via email atau link Google Drive.';

                successText.textContent = name
                    ? `Terima kasih, ${name}. Pembayaran Anda telah kami terima dan pesanan segera diproses. ${deliveryInfo}`
                    : `Terima kasih. Pembayaran Anda telah kami terima dan pesanan segera diproses. ${deliveryInfo}`;
            }

            submitBtn.textContent = 'Bukti Terkirim';
        }, 1000);
    });
}

function initCheckoutPage() {
    const contentEl = document.getElementById('checkoutContent');
    const emptyEl = document.getElementById('emptyCartMessage');
    const buyerForm = document.getElementById('buyerForm');

    checkoutCartItems = loadCheckoutCart();

    if (!checkoutCartItems || checkoutCartItems.length === 0) {
        if (contentEl) contentEl.style.display = 'none';
        if (emptyEl) emptyEl.style.display = 'block';
        return;
    }

    if (emptyEl) emptyEl.style.display = 'none';
    if (contentEl) contentEl.style.display = 'block';

    renderOrderSummary();

    if (buyerForm) {
        buyerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!buyerForm.checkValidity()) {
                buyerForm.reportValidity();
                return;
            }

            const paymentSection = document.getElementById('paymentSection');
            if (paymentSection) {
                paymentSection.style.display = 'grid';
                paymentSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }

            // Kunci form agar tidak diubah setelah lanjut ke pembayaran
            Array.from(buyerForm.elements).forEach(el => {
                if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLButtonElement) {
                    el.disabled = true;
                }
            });

            const toPaymentBtn = document.getElementById('toPaymentBtn');
            if (toPaymentBtn) toPaymentBtn.setAttribute('disabled', 'true');

            // Mulai countdown pembayaran (10 menit)
            startPaymentCountdown(10 * 60);
        });
    }

    initUploadArea();
}

document.addEventListener('DOMContentLoaded', initCheckoutPage);

