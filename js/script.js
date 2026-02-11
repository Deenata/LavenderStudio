/**
 * LAVENDER STORE - E-Commerce Modern
 * Script utama: Cart, Filter, Countdown, Testimonial Slider
 * Kode bersih dengan komentar untuk pemula
 */

// ========== DATA LAYANAN DESAIN ==========
const products = [
    {
        id: 1,
        name: 'Paket Logo Basic',
        category: 'logo',
        price: 350000,
        originalPrice: 450000,
        emoji: '🎨',
        badge: 'Favorit'
    },
    {
        id: 2,
        name: 'Jasa Desain Logo',
        category: 'logo',
        price: 10000,
        originalPrice: null,
        emoji: '✨',
        badge: 'Custom Logo',
        image: 'assets/Logo.jpg',
        priceDisplay: 'Rp10.000 - Rp300.000'
    },
    {
        id: 3,
        name: 'Desain Packaging Produk',
        category: 'packaging',
        price: 650000,
        originalPrice: null,
        emoji: '📦',
        badge: 'Populer',
        image: 'assets/Packaging.jpg'
    },
    {
        id: 4,
        name: 'Bundle Packaging & Label',
        category: 'packaging',
        price: 990000,
        originalPrice: 1200000,
        emoji: '🛍️',
        badge: 'Hemat'
    },
    {
        id: 5,
        name: 'Jasa Stiker',
        category: 'stiker',
        price: 1000,
        originalPrice: null,
        emoji: '🏷️',
        badge: 'Label Olshop',
        image: 'assets/Stiker.jpg',
        priceDisplay: 'Rp1.000 - Rp60.000'
    },
    {
        id: 6,
        name: 'Stiker Sosial Media',
        category: 'stiker',
        price: 300000,
        originalPrice: 360000,
        emoji: '💬',
        badge: 'Promo'
    },
    {
        id: 7,
        name: 'Ilustrasi Maskot Simple',
        category: 'maskot',
        price: 550000,
        originalPrice: null,
        emoji: '🧸',
        badge: null,
        image: 'assets/Maskot.jpg'
    },
    {
        id: 8,
        name: 'Ilustrasi Maskot Premium',
        category: 'maskot',
        price: 1200000,
        originalPrice: 1500000,
        emoji: '🐾',
        badge: 'Exclusive'
    },
    {
        id: 9,
        name: 'Paket Branding Lengkap',
        category: 'logo',
        price: 1900000,
        originalPrice: 2300000,
        emoji: '🏛️',
        badge: 'Full Brand'
    },
    {
        id: 10,
        name: 'Jasa Poster / Flyer',
        category: 'poster',
        price: 16500,
        originalPrice: null,
        emoji: '📄',
        badge: 'Promo & Event',
        image: 'assets/Poster.jpg',
        priceDisplay: 'Rp16.500 - Rp125.000'
    }
];

// Mapping nama kategori untuk tampilan
const categoryLabels = {
    all: 'Semua Layanan',
    logo: 'Logo',
    poster: 'Poster',
    stiker: 'Stiker'
};

// ========== KERANJANG BELANJA (State + localStorage) ==========
const CART_STORAGE_KEY = 'lavender_cart';

function loadCartFromStorage() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        // Sanitasi data dasar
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
        console.error('Gagal memuat cart dari localStorage', err);
        return [];
    }
}

function saveCartToStorage() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (err) {
        console.error('Gagal menyimpan cart ke localStorage', err);
    }
}

let cart = loadCartFromStorage();

// Format rupiah
function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}

// ========== RENDER PRODUCT GRID ==========
// searchQuery: filter nama produk (opsional)
function renderProducts(filterCategory = 'all', searchQuery = '') {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    // Tampilkan hanya 3 produk utama: Logo, Poster, Stiker
    const allowedIds = new Set([2, 5, 10]); // 2: Paket Logo Premium, 5: Set Stiker Brand, 10: Desain Poster
    const baseProducts = products.filter(p => allowedIds.has(p.id));

    let filtered = filterCategory === 'all'
        ? baseProducts
        : baseProducts.filter(p => p.category === filterCategory);

    if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        filtered = filtered.filter(p => p.name.toLowerCase().includes(q));
    }

    if (filtered.length === 0) {
        grid.innerHTML = '<p class="no-results">Tidak ada produk yang cocok. Coba kata kunci atau kategori lain.</p>';
        return;
    }

    const waNumber = '628118429103'; // nomor WhatsApp tujuan (format internasional, tanpa +)

    grid.innerHTML = filtered.map(product => {
        let priceHTML;
        if (product.priceDisplay) {
            priceHTML = product.priceDisplay;
        } else if (product.originalPrice) {
            priceHTML = `<span>${formatRupiah(product.price)}</span> <span class="original">${formatRupiah(product.originalPrice)}</span>`;
        } else {
            priceHTML = formatRupiah(product.price);
        }
        const badgeHTML = product.badge ? `<span class="product-badge">${product.badge}</span>` : '';
        const imageHTML = product.image
            ? `<img src="${product.image}" alt="${product.name}" loading="lazy">`
            : `<span>${product.emoji}</span>`;

        return `
            <article class="product-card" data-category="${product.category}">
                <div class="product-image">
                    ${badgeHTML}
                    ${imageHTML}
                </div>
                <div class="product-content">
                    <span class="product-category">${categoryLabels[product.category]}</span>
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-price">${priceHTML}</p>
                    <a
                        class="btn btn-primary"
                        href="https://wa.me/${waNumber}?text=${encodeURIComponent('Halo, saya ingin memesan ' + product.name + ' di Lavender Studio.')}"
                        target="_blank"
                        rel="noopener"
                    >
                        Pesan via WhatsApp
                    </a>
                </div>
            </article>
        `;
    }).join('');
}

// ========== FILTER KATEGORI ==========
function getActiveCategory() {
    const active = document.querySelector('.filter-btn.active');
    return active ? active.getAttribute('data-category') : 'all';
}

function initFilter() {
    const tabs = document.getElementById('filterTabs');
    if (!tabs) return;

    tabs.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            tabs.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const category = btn.getAttribute('data-category');
            const searchInput = document.getElementById('searchInput');
            renderProducts(category, searchInput ? searchInput.value : '');
        });
    });
}

// ========== SEARCH BAR ==========
function initSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        const category = getActiveCategory();
        renderProducts(category, searchInput.value);
    });
}

// ========== TAMBAH KE KERANJANG ==========
function handleAddToCart(e) {
    const btn = e.currentTarget;
    const id = parseInt(btn.getAttribute('data-id'), 10);
    const name = btn.getAttribute('data-name');
    const price = parseInt(btn.getAttribute('data-price'), 10);
    const emoji = btn.getAttribute('data-emoji');

    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id, name, price, emoji, qty: 1 });
    }

    updateCartUI();
    openCartSidebar();

    // Micro-interaction: feedback tombol
    btn.textContent = 'Ditambahkan ✓';
    btn.style.background = 'var(--purple-main)';
    btn.style.color = 'white';
    btn.style.borderColor = 'var(--purple-main)';
    setTimeout(() => {
        btn.textContent = 'Tambah ke Keranjang';
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
    }, 1200);
}

// ========== HAPUS DARI KERANJANG ==========
function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartUI();
}

// ========== UPDATE UI CART (sidebar + badge count) ==========
function updateCartUI() {
    const cartCount = document.getElementById('cartCount');
    const cartItems = document.getElementById('cartItems');
    const cartEmpty = document.getElementById('cartEmpty');
    const cartTotal = document.getElementById('cartTotal');

    if (!cartCount || !cartItems) return;

    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    cartCount.textContent = totalItems;

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="cart-empty" id="cartEmpty">Keranjang kosong. Yuk belanja!</p>';
        if (cartTotal) cartTotal.textContent = 'Rp 0';
        saveCartToStorage();
        return;
    }

    if (cartEmpty) cartEmpty.remove();

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item" data-id="${item.id}">
            <div class="cart-item-image">${item.emoji}</div>
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name} × ${item.qty}</div>
                <div class="cart-item-price">${formatRupiah(item.price * item.qty)}</div>
            </div>
            <button type="button" class="cart-item-remove" data-id="${item.id}" aria-label="Hapus">Hapus</button>
        </div>
    `).join('');

    if (cartTotal) cartTotal.textContent = formatRupiah(totalPrice);

    // Simpan state cart terbaru ke localStorage
    saveCartToStorage();

    cartItems.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', () => removeFromCart(parseInt(btn.getAttribute('data-id'), 10)));
    });
}

// ========== CART SIDEBAR (buka/tutup) ==========
function openCartSidebar() {
    document.getElementById('cartSidebar')?.classList.add('show');
    document.getElementById('cartOverlay')?.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeCartSidebar() {
    document.getElementById('cartSidebar')?.classList.remove('show');
    document.getElementById('cartOverlay')?.classList.remove('show');
    document.body.style.overflow = '';
}

function initCartSidebar() {
    document.getElementById('cartBtn')?.addEventListener('click', openCartSidebar);
    document.getElementById('cartClose')?.addEventListener('click', closeCartSidebar);
    document.getElementById('cartOverlay')?.addEventListener('click', closeCartSidebar);
    document.getElementById('checkoutBtn')?.addEventListener('click', () => {
        if (cart.length === 0) return;
        // Pastikan cart tersimpan ke localStorage sebelum pindah halaman
        saveCartToStorage();
        window.location.href = 'checkout.html';
    });
}

// ========== COUNTDOWN TIMER (Promo) ==========
function initCountdown() {
    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minutesEl = document.getElementById('minutes');
    const secondsEl = document.getElementById('seconds');

    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    // Set deadline: 7 hari dari sekarang
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 7);
    deadline.setHours(23, 59, 59, 999);

    function pad(n) {
        return n < 10 ? '0' + n : n;
    }

    function update() {
        const now = new Date();
        const diff = deadline - now;

        if (diff <= 0) {
            daysEl.textContent = '00';
            hoursEl.textContent = '00';
            minutesEl.textContent = '00';
            secondsEl.textContent = '00';
            return;
        }

        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        daysEl.textContent = pad(d);
        hoursEl.textContent = pad(h);
        minutesEl.textContent = pad(m);
        secondsEl.textContent = pad(s);
    }

    update();
    setInterval(update, 1000);
}

// ========== TESTIMONIAL CAROUSEL / SLIDER ==========
function initTestimonialCarousel() {
    const track = document.getElementById('testimonialTrack');
    const prevBtn = document.getElementById('testimonialPrev');
    const nextBtn = document.getElementById('testimonialNext');
    const dotsContainer = document.getElementById('testimonialDots');

    if (!track || !prevBtn || !nextBtn) return;

    const cards = track.querySelectorAll('.testimonial-card');
    const total = cards.length;
    let current = 0;

    function goTo(index) {
        current = (index + total) % total;
        track.style.transform = `translateX(-${current * 100}%)`;
        dotsContainer?.querySelectorAll('.carousel-dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === current);
        });
    }

    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));

    if (dotsContainer && total > 0) {
        for (let i = 0; i < total; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
            dot.setAttribute('aria-label', `Slide ${i + 1}`);
            dot.addEventListener('click', () => goTo(i));
            dotsContainer.appendChild(dot);
        }
    }

    goTo(0);
}

// ========== STICKY NAVBAR (tambah class saat scroll) ==========
function initNavbarScroll() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

// ========== MOBILE MENU ==========
function initMobileMenu() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.querySelector('.nav-menu');

    if (!menuBtn || !navMenu) return;

    menuBtn.addEventListener('click', () => {
        navMenu.classList.toggle('open');
        menuBtn.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('open');
            menuBtn.classList.remove('active');
        });
    });
}

// ========== NEWSLETTER FORM ==========
function initNewsletter() {
    const form = document.getElementById('newsletterForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = form.querySelector('input[type="email"]').value;
        if (email) {
            alert('Terima kasih! Anda berhasil berlangganan newsletter dengan: ' + email);
            form.reset();
        }
    });
}

// ========== ACTIVE NAV LINK (sesuai section) ==========
function initActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    function setActive() {
        const scrollY = window.scrollY;
        sections.forEach(section => {
            const id = section.getAttribute('id');
            const top = section.offsetTop - 100;
            const height = section.offsetHeight;
            if (scrollY >= top && scrollY < top + height) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === '#' + id) link.classList.add('active');
                });
            }
        });
    }

    window.addEventListener('scroll', setActive);
    setActive();
}

// ========== INISIALISASI SAAT HALAMAN LOAD ==========
document.addEventListener('DOMContentLoaded', () => {
    renderProducts('all');
    initFilter();
    initSearch();
    updateCartUI();
    initCartSidebar();
    initCountdown();
    initTestimonialCarousel();
    initNavbarScroll();
    initMobileMenu();
    initNewsletter();
    initActiveNavLink();
});
