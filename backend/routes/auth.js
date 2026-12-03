
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

const allowedRoles = ['RELAWAN', 'KOORDINATOR'];

function createToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: '2h' }
    );
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { name, email, phone, password, skills } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof phone !== 'string' || !phone.trim() ||
            typeof password !== 'string' || password.length < 8
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama, email, nomor HP wajib diisi. Password minimal 8 karakter.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            return res.status(409).json({
                status: 'error',
                message: 'Email sudah terdaftar'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: {
                name: name.trim(),
                email: normalizedEmail,
                phone: phone.trim(),
                password: hashedPassword,
                skills: typeof skills === 'string' ? skills.trim() || null : null,
                role: 'RELAWAN'
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                skills: true,
                role: true,
                createdAt: true
            }
        });

        return res.status(201).json({
            status: 'success',
            message: 'Registrasi berhasil',
            data: user
        });
    } catch (error) {
        console.error('Register error:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Registrasi gagal diproses'
        });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || !password
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Email dan password wajib diisi'
            });
        }

        const user = await prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() }
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                status: 'error',
                message: 'Email atau password salah'
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET belum dikonfigurasi');

            return res.status(500).json({
                status: 'error',
                message: 'Konfigurasi autentikasi belum tersedia'
            });
        }

        const token = createToken(user);

        return res.json({
            status: 'success',
            message: 'Login berhasil',
            data: {
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    skills: user.skills,
                    role: user.role
                }
            }
        });
    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Login gagal diproses'
        });
    }
});


router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                skills: true,
                role: true,
                createdAt: true
            }
        });

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'Pengguna tidak ditemukan'
            });
        }

        return res.json({
            status: 'success',
            message: 'Profil pengguna berhasil diambil',
            data: user
        });
    } catch (error) {
        console.error('Get profile error:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Gagal mengambil profil pengguna'
        });
    }
});

module.exports = router;
