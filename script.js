// =========================================================
// KONFIGURASI & VARIABEL GLOBAL
// =========================================================
const API_URL = 'http://localhost:3000/api';

// Data Awal Kuota Antrean
let quotas = { biasa: 50, elektronik: 35, prioritas: 15 };
let quotaInterval;

// =========================================================
// INISIALISASI SAAT HALAMAN DIMUAT (DOM READY)
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
    // 1. Inisialisasi Tanggal Real-time
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const options = { weekday: 'long', day: 'numeric', month: 'long' };
        dateElement.innerText = new Date().toLocaleDateString('id-ID', options);
        updateQuotaUI();
        startQuotaSimulation();
    }
    
    // 2. Inisialisasi Kalkulator Biaya
    if (document.getElementById('jenis_paspor')) {
        hitungTotal();
    }

    // 3. Cek Status Login (Navbar & Proteksi)
    checkLoginSession();
    
    // 4. Inisialisasi Khusus Dashboard Admin
    if (window.location.pathname.includes('dashboard.html')) {
        initDashboard();
    }

    // 5. Daftarkan Event Listeners untuk Form
    setupFormListeners();
});

// =========================================================
// 1. KOMPONEN UI & NAVIGASI
// =========================================================
const hamburger = document.querySelector(".hamburger");
const navLinks = document.querySelector(".nav-links");

if (hamburger && navLinks) {
    hamburger.addEventListener("click", () => navLinks.classList.toggle("active"));
}

function openLightbox(element) {
    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const img = element.querySelector("img");
    if (lightbox && lightboxImg && img) {
        lightbox.style.display = "flex";
        lightboxImg.src = img.src;
    }
}

function closeLightbox() {
    const lightbox = document.getElementById("lightbox");
    if (lightbox) lightbox.style.display = "none";
}

// =========================================================
// 2. SISTEM AUTENTIKASI (LOGIN & REGISTER)
// =========================================================
function switchForm(type) {
    const forms = { login: document.getElementById('loginForm'), register: document.getElementById('registerForm') };
    const btns = { login: document.getElementById('loginBtn'), register: document.getElementById('registerBtn') };

    if (type === 'login') {
        forms.login?.classList.remove('hidden');
        forms.register?.classList.add('hidden');
        btns.login?.classList.add('active');
        btns.register?.classList.remove('active');
    } else {
        forms.login?.classList.add('hidden');
        forms.register?.classList.remove('hidden');
        btns.login?.classList.remove('active');
        btns.register?.classList.add('active');
    }
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const icon = input?.nextElementSibling;
    if (input) {
        input.type = input.type === "password" ? "text" : "password";
        // Mencari icon di dalam container yang sama
        const eyeIcon = input.parentElement.querySelector('.toggle-pass');
        if (eyeIcon) {
            eyeIcon.classList.toggle("fa-eye");
            eyeIcon.classList.toggle("fa-eye-slash");
        }
    }
}

// =========================================================
// 3. LOGIKA KUOTA & SIMULASI
// =========================================================
function startQuotaSimulation() {
    if (quotaInterval) clearInterval(quotaInterval);
    quotaInterval = setInterval(() => {
        if (Math.random() > 0.3) {
            const types = Object.keys(quotas);
            const randomType = types[Math.floor(Math.random() * types.length)];
            if (quotas[randomType] > 0) {
                quotas[randomType]--;
                updateQuotaUI(randomType);
            }
        }
    }, 4000);
}

function updateQuotaUI(typeChanged) {
    const updateItem = (type, max) => {
        const elNumber = document.getElementById(`quota-${type}`);
        const elBar = document.getElementById(`bar-${type}`);
        if (elNumber && elBar) {
            elNumber.innerText = quotas[type] === 0 ? "HABIS" : (quotas[type] < 10 ? `0${quotas[type]}` : quotas[type]);
            if (quotas[type] <= 5) elNumber.closest('.quota-monitor-card')?.classList.add('critical');
            elBar.style.width = `${(quotas[type] / max) * 100}%`;
        }
    };
    if (!typeChanged) {
        updateItem('biasa', 50); updateItem('elektronik', 35); updateItem('prioritas', 15);
    } else {
        const max = typeChanged === 'biasa' ? 50 : (typeChanged === 'elektronik' ? 35 : 15);
        updateItem(typeChanged, max);
    }
}

// =========================================================
// 4. KALKULATOR DINAMIS
// =========================================================
function hitungTotal() {
    const jenisPasporEl = document.getElementById('jenis_paspor');
    if (!jenisPasporEl) return;

    const selected = jenisPasporEl.options[jenisPasporEl.selectedIndex];
    const basePrice = parseInt(selected.value);
    const isDenda = selected.getAttribute('data-type') === "denda";

    const groupLayanan = document.getElementById('group-layanan');
    const groupPengganti = document.getElementById('group-paspor-pengganti');
    const labelDinamis = document.getElementById('label-layanan-dinamis');

    let additionalPrice = 0;

    if (isDenda) {
        groupLayanan?.classList.add('hidden');
        groupPengganti?.classList.remove('hidden');
        if (labelDinamis) labelDinamis.innerText = "Pilih Paspor Pengganti";
        const radio = document.querySelector('input[name="paspor_pengganti"]:checked');
        additionalPrice = radio ? parseInt(radio.value) : 650000;
    } else {
        groupLayanan?.classList.remove('hidden');
        groupPengganti?.classList.add('hidden');
        if (labelDinamis) labelDinamis.innerText = "Pilih Jenis Layanan";
        const radio = document.querySelector('input[name="layanan"]:checked');
        additionalPrice = radio ? parseInt(radio.value) : 0;
    }

    const total = basePrice + additionalPrice;
    const format = (v) => new Intl.NumberFormat('id-ID').format(v);
    const formatRp = (v) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(v);

    const totalBiayaEl = document.getElementById('total-biaya');
    const valDetail1El = document.getElementById('val-detail-1');
    const valDetail2El = document.getElementById('val-detail-2');

    if (totalBiayaEl) totalBiayaEl.innerText = format(total);
    if (valDetail1El) valDetail1El.innerText = formatRp(basePrice);
    if (valDetail2El) valDetail2El.innerText = additionalPrice === 0 ? "-" : formatRp(additionalPrice);
}

// =========================================================
// 5. FORM HANDLERS (INTEGRASI NODE.JS)
// =========================================================
function setupFormListeners() {
    // A. Form Kontak
    document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            nama: e.target.querySelector('input[name="nama"]').value,
            email: e.target.querySelector('input[name="email"]').value,
            pesan: e.target.querySelector('textarea[name="pesan"]').value
        };

        try {
            const res = await fetch(`${API_URL}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.sukses) {
                Swal.fire('Terkirim!', 'Pesan Anda berhasil disimpan.', 'success');
                e.target.reset();
            }
        } catch (err) { Swal.fire('Error', 'Server tidak terhubung!', 'error'); }
    });

    // B. Form Login & Register terpisah
    const loginFormElement = document.getElementById('loginForm')?.querySelector('form');
    loginFormElement?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = e.target.querySelector('input[name="email"]').value;
        const password = e.target.querySelector('input[type="password"]').value;

        try {
            const res = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (data.sukses) {
                localStorage.setItem('userLoggedIn', JSON.stringify(data.user));
                window.location.href = data.user.role === 'admin' ? 'dashboard.html' : 'index.html';
            } else { Swal.fire('Login Gagal', data.pesan, 'error'); }
        } catch (err) { Swal.fire('Error', 'Gagal menghubungi server!', 'error'); }
    });

    // C. Handle Register Form Explicitly
    const registerFormElement = document.getElementById('registerForm')?.querySelector('form');
    registerFormElement?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            nama: e.target.querySelector('input[name="nama"]').value,
            email: e.target.querySelector('input[name="email"]').value,
            password: e.target.querySelector('input[type="password"]').value
        };

        try {
            const res = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.sukses) {
                Swal.fire('Berhasil!', 'Akun terdaftar, silakan login.', 'success').then(() => switchForm('login'));
                e.target.reset();
            } else { Swal.fire('Gagal', data.pesan, 'error'); }
        } catch (err) { Swal.fire('Error', 'Server tidak merespon!', 'error'); }
    });

    // D. Tombol Daftar Kalkulator
    document.getElementById('btn-daftar')?.addEventListener('click', () => {
        Swal.fire('Permohonan Diterima!', 'Silakan cek email untuk instruksi pembayaran.', 'success');
    });
}

// =========================================================
// 6. MANAJEMEN SESI & NAVBAR
// =========================================================
function checkLoginSession() {
    const area = document.getElementById('user-menu-area');
    const user = JSON.parse(localStorage.getItem('userLoggedIn'));
    if (!area || !user) return;

    const isAdmin = user.role === 'admin';
    area.innerHTML = `
        <li class="user-logged-in" ${isAdmin ? 'style="background:#fef3c7;border-color:#f59e0b"' : ''}>
            ${isAdmin ? `<a href="dashboard.html" style="color:#d97706;font-weight:bold"><i class="fa-solid fa-gauge"></i> Dashboard</a> | ` : ''}
            <span class="user-info"><i class="fa-solid fa-user-circle"></i> ${user.nama}</span>
            <a href="#" class="btn-logout" onclick="logout(event)"><i class="fa-solid fa-right-from-bracket"></i></a>
        </li>`;
}

function logout(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('userLoggedIn');
    window.location.href = 'index.html';
}

// =========================================================
// 7. DASHBOARD ADMIN & CRUD
// =========================================================
function initDashboard() {
    const user = JSON.parse(localStorage.getItem('userLoggedIn'));
    if (!user || user.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    const adminNameEl = document.getElementById('admin-name');
    if (adminNameEl) adminNameEl.innerText = user.nama;
    loadAdminData();
}

async function loadAdminData() {
    try {
        const res = await fetch(`${API_URL}/users`);
        const data = await res.json();
        const tbody = document.getElementById('table-body');
        if (!tbody || !data.sukses) return;

        tbody.innerHTML = data.data.map((u, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${escapeHTML(u.nama)}</td>
                <td>${escapeHTML(u.email)}</td>
                <td>
                    <button onclick="editUser(${u.id}, '${escapeJS(u.nama)}', '${escapeJS(u.email)}')" class="btn-sm btn-edit"><i class="fa-solid fa-pen"></i></button>
                    <button onclick="deleteUser(${u.id})" class="btn-sm btn-delete"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`).join('');
    } catch (err) { console.error("Load failed", err); }
}

window.editUser = async (id, nama, email) => {
    const { value: form } = await Swal.fire({
        title: 'Edit Data Pendaftar',
        html: `
            <div style="text-align:left">
                <label>Nama Lengkap</label>
                <input id="sw-nama" class="swal2-input" value="${nama}">
                <label>Email</label>
                <input id="sw-email" class="swal2-input" value="${email}">
            </div>`,
        preConfirm: () => {
            const n = document.getElementById('sw-nama').value;
            const e = document.getElementById('sw-email').value;
            if (!n || !e) {
                Swal.showValidationMessage('Nama dan Email wajib diisi');
            }
            return [n, e];
        }
    });
    if (form) {
        try {
            const res = await fetch(`${API_URL}/users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nama: form[0], email: form[1] })
            });
            const data = await res.json();
            if(data.sukses) {
                loadAdminData();
                Swal.fire('Sukses', 'Data berhasil diperbarui', 'success');
            }
        } catch (err) { Swal.fire('Gagal', 'Kesalahan server saat update', 'error'); }
    }
};

window.deleteUser = async (id) => {
    const confirm = await Swal.fire({ 
        title: 'Hapus Data?', 
        text: "Data akan hilang permanen dari database!", 
        icon: 'warning', 
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Ya, Hapus!'
    });
    if (confirm.isConfirmed) {
        try {
            const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if(data.sukses) {
                loadAdminData();
                Swal.fire('Terhapus', 'Data telah dihapus.', 'success');
            }
        } catch (err) { Swal.fire('Error', 'Gagal menghapus data', 'error'); }
    }
};

// =========================================================
// UTILITY (PENGAMANAN DATA)
// =========================================================
function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function escapeJS(str) {
    if (!str) return "";
    return str.replace(/['"\\]/g, '\\$&').replace(/\n/g, '\\n');
}