// Pesanan Saya - Lavender Store (Simulasi)
// Menampilkan daftar pesanan dari localStorage.

const ORDERS_STORAGE_KEY = 'lavender_orders';

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}

function formatDateTimeISO(iso) {
    try {
        const d = new Date(iso);
        return new Intl.DateTimeFormat('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short'
        }).format(d);
    } catch {
        return iso || '-';
    }
}

function loadOrders() {
    try {
        const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data
            .map(o => ({
                orderCode: String(o.orderCode || ''),
                status: String(o.status || 'Diproses'),
                createdAt: String(o.createdAt || ''),
                buyer: {
                    name: String(o.buyer?.name || ''),
                    email: String(o.buyer?.email || ''),
                    phone: String(o.buyer?.phone || '')
                },
                items: Array.isArray(o.items) ? o.items.map(it => ({
                    id: Number(it.id),
                    name: String(it.name || ''),
                    price: Number(it.price),
                    qty: Number(it.qty) || 0,
                    emoji: it.emoji || '🛍️'
                })).filter(it => it.qty > 0 && Number.isFinite(it.price)) : [],
                total: Number(o.total) || 0
            }))
            .filter(o => o.orderCode && o.items.length > 0);
    } catch (e) {
        console.error('Gagal memuat pesanan', e);
        return [];
    }
}

function saveOrders(orders) {
    try {
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (e) {
        console.error('Gagal menyimpan pesanan', e);
    }
}

function getQueryParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
}

function renderOrdersList(orders, selectedCode = '') {
    const listEl = document.getElementById('ordersList');
    const emptyEl = document.getElementById('ordersEmpty');
    const countEl = document.getElementById('ordersCount');
    if (!listEl || !emptyEl || !countEl) return;

    countEl.textContent = `${orders.length} pesanan`;

    if (orders.length === 0) {
        listEl.style.display = 'none';
        emptyEl.style.display = 'block';
        return;
    }

    emptyEl.style.display = 'none';
    listEl.style.display = 'block';

    listEl.innerHTML = orders.map(o => {
        const isActive = selectedCode && o.orderCode === selectedCode;
        const totalItems = o.items.reduce((s, it) => s + it.qty, 0);
        return `
            <button type="button" class="cart-item" data-code="${o.orderCode}" style="width:100%; text-align:left; ${isActive ? 'border-color: var(--purple-main);' : ''}">
                <div class="cart-item-image">${o.items[0]?.emoji || '🧾'}</div>
                <div class="cart-item-details">
                    <div class="cart-item-name"><strong>${o.orderCode}</strong> • ${o.status}</div>
                    <div class="cart-item-price">${formatRupiah(o.total)} • ${totalItems} item • ${formatDateTimeISO(o.createdAt)}</div>
                </div>
            </button>
        `;
    }).join('');

    listEl.querySelectorAll('[data-code]').forEach(btn => {
        btn.addEventListener('click', () => {
            const code = btn.getAttribute('data-code') || '';
            selectOrder(code);
        });
    });
}

function renderOrderDetail(order) {
    const detailEmpty = document.getElementById('orderDetailEmpty');
    const detailWrap = document.getElementById('orderDetail');
    const selectedTag = document.getElementById('selectedOrderTag');
    if (!detailEmpty || !detailWrap || !selectedTag) return;

    if (!order) {
        selectedTag.textContent = '-';
        detailWrap.style.display = 'none';
        detailEmpty.style.display = 'block';
        return;
    }

    selectedTag.textContent = order.orderCode;
    detailEmpty.style.display = 'none';
    detailWrap.style.display = 'block';

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    };

    setText('detailOrderCode', order.orderCode);
    setText('detailStatus', order.status);
    setText('detailBuyerName', order.buyer.name || '-');
    setText('detailBuyerEmail', order.buyer.email || '-');
    setText('detailBuyerPhone', order.buyer.phone || '-');
    setText('detailCreatedAt', formatDateTimeISO(order.createdAt));
    setText('detailTotal', formatRupiah(order.total));

    const tbody = document.getElementById('detailItems');
    if (tbody) {
        tbody.innerHTML = order.items.map(it => {
            const subtotal = it.price * it.qty;
            return `
                <tr>
                    <td>
                        <div class="order-product">
                            <div class="order-product-emoji">${it.emoji || '🛍️'}</div>
                            <div>
                                <div class="order-product-name">${it.name}</div>
                                <div class="order-meta">Qty: ${it.qty}</div>
                            </div>
                        </div>
                    </td>
                    <td>${formatRupiah(it.price)}</td>
                    <td>${formatRupiah(subtotal)}</td>
                </tr>
            `;
        }).join('');
    }

    const copyBtn = document.getElementById('copyOrderCodeBtn');
    if (copyBtn) {
        copyBtn.onclick = async () => {
            try {
                await navigator.clipboard.writeText(order.orderCode);
                copyBtn.textContent = 'Tersalin ✓';
                setTimeout(() => (copyBtn.textContent = 'Salin Kode Pesanan'), 1200);
            } catch {
                alert('Gagal menyalin. Silakan salin manual: ' + order.orderCode);
            }
        };
    }
}

let allOrders = [];
let selectedOrderCode = '';

function selectOrder(orderCode) {
    selectedOrderCode = orderCode;
    const order = allOrders.find(o => o.orderCode === orderCode);
    renderOrdersList(allOrders, selectedOrderCode);
    renderOrderDetail(order || null);

    const url = new URL(window.location.href);
    url.searchParams.set('code', orderCode);
    window.history.replaceState({}, '', url.toString());
}

function applySearchFilter(codeQuery) {
    const q = (codeQuery || '').trim().toUpperCase();
    if (!q) return allOrders;
    return allOrders.filter(o => o.orderCode.toUpperCase().includes(q));
}

function initOrdersPage() {
    allOrders = loadOrders();

    const searchBtn = document.getElementById('searchOrderBtn');
    const resetBtn = document.getElementById('resetSearchBtn');
    const input = document.getElementById('orderCodeInput');
    const clearBtn = document.getElementById('clearOrdersBtn');

    const initialCode = getQueryParam('code') || '';

    const rerender = () => {
        const filtered = applySearchFilter(input ? input.value : '');
        renderOrdersList(filtered, selectedOrderCode);
        const selected = filtered.find(o => o.orderCode === selectedOrderCode) || null;
        renderOrderDetail(selected);
    };

    renderOrdersList(allOrders, '');

    if (initialCode) {
        // pilih kode dari query jika ada
        selectedOrderCode = initialCode;
        const existing = allOrders.find(o => o.orderCode === initialCode);
        renderOrdersList(allOrders, selectedOrderCode);
        renderOrderDetail(existing || null);
    } else {
        renderOrderDetail(null);
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const filtered = applySearchFilter(input ? input.value : '');
            renderOrdersList(filtered, selectedOrderCode);
            const selected = filtered.find(o => o.orderCode === selectedOrderCode) || null;
            renderOrderDetail(selected);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (input) input.value = '';
            renderOrdersList(allOrders, selectedOrderCode);
            const selected = allOrders.find(o => o.orderCode === selectedOrderCode) || null;
            renderOrderDetail(selected);
        });
    }

    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchBtn?.click();
            }
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            const ok = confirm('Yakin ingin menghapus semua pesanan yang tersimpan di browser ini?');
            if (!ok) return;
            allOrders = [];
            saveOrders(allOrders);
            selectedOrderCode = '';
            renderOrdersList(allOrders, '');
            renderOrderDetail(null);
        });
    }
}

document.addEventListener('DOMContentLoaded', initOrdersPage);

