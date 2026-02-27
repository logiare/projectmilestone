const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// =========================================================
// 1. KONEKSI DATABASE MYSQL
// =========================================================
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'imigrasi_db'
});

db.connect((err) => {
    if (err) {
        console.error('Gagal terhubung ke MySQL:', err.message);
        return;
    }
    console.log('Database MySQL Terhubung!');
});

// =========================================================
// 2. API AUTHENTICATION (LOGIN & REGISTER)
// =========================================================

// API: LOGIN
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ sukses: false, pesan: 'Email dan password wajib diisi!' });
    }

    // Logika Khusus Admin
    if (email === 'admin' && password === '123') {
        return res.json({ 
            sukses: true, 
            user: { nama: 'Administrator', email: 'admin', role: 'admin' } 
        });
    }

    // Login User Biasa dari Database
    const query = 'SELECT * FROM users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Database error' });
        
        if (results.length === 0) {
            return res.json({ sukses: false, pesan: 'Akun tidak ditemukan!' });
        }

        const user = results[0];
        try {
            const isMatch = await bcrypt.compare(password, user.password);
            if (isMatch) {
                res.json({ 
                    sukses: true, 
                    user: { id: user.id, nama: user.nama, email: user.email, role: 'user' } 
                });
            } else {
                res.json({ sukses: false, pesan: 'Password salah!' });
            }
        } catch (e) {
            res.status(500).json({ sukses: false, pesan: 'Kesalahan saat verifikasi password' });
        }
    });
});

// API: REGISTER
app.post('/api/register', (req, res) => {
    const { nama, email, password } = req.body;

    if (!nama || !email || !password) {
        return res.status(400).json({ sukses: false, pesan: 'Semua data wajib diisi!' });
    }

    // Cek apakah email sudah ada
    db.query('SELECT email FROM users WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Database error' });
        
        if (results.length > 0) {
            return res.json({ sukses: false, pesan: 'Email sudah terdaftar!' });
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 10);
            const insertQuery = 'INSERT INTO users (nama, email, password) VALUES (?, ?, ?)';
            db.query(insertQuery, [nama, email, hashedPassword], (err) => {
                if (err) return res.status(500).json({ sukses: false, pesan: 'Gagal menyimpan data' });
                res.json({ sukses: true, pesan: 'Pendaftaran berhasil! Silakan login.' });
            });
        } catch (error) {
            res.status(500).json({ sukses: false, pesan: 'Gagal enkripsi password' });
        }
    });
});

// =========================================================
// 3. API KONTAK
// =========================================================
app.post('/api/contact', (req, res) => {
    const { nama, email, pesan } = req.body;

    if (!nama || !email || !pesan) {
        return res.status(400).json({ sukses: false, pesan: 'Semua kolom pesan wajib diisi!' });
    }
    
    const query = 'INSERT INTO messages (nama, email, pesan) VALUES (?, ?, ?)';
    db.query(query, [nama, email, pesan], (err) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Gagal menyimpan pesan' });
        res.json({ sukses: true, pesan: 'Pesan berhasil dikirim!' });
    });
});

// =========================================================
// 4. API CRUD USERS (DASHBOARD)
// =========================================================

app.get('/api/users', (req, res) => {
    db.query('SELECT id, nama, email FROM users ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Gagal ambil data' });
        res.json({ sukses: true, data: results });
    });
});

app.put('/api/users/:id', (req, res) => {
    const { nama, email } = req.body;
    const { id } = req.params;

    if (!nama || !email) {
        return res.status(400).json({ sukses: false, pesan: 'Nama dan Email tidak boleh kosong!' });
    }

    db.query('UPDATE users SET nama = ?, email = ? WHERE id = ?', [nama, email, id], (err) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Gagal update database' });
        res.json({ sukses: true, pesan: 'Data berhasil diperbarui' });
    });
});

app.delete('/api/users/:id', (req, res) => {
    db.query('DELETE FROM users WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ sukses: false, pesan: 'Gagal hapus data' });
        res.json({ sukses: true, pesan: 'Data berhasil dihapus' });
    });
});

// =========================================================
// MENJALANKAN SERVER
// =========================================================
app.listen(PORT, () => {
    console.log(`Server Node.js berjalan di http://localhost:${PORT}`);
});