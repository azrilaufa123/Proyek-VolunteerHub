
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const authRoutes = require('./routes/auth');
const coordinatorRoutes = require('./routes/coordinator');
const eventRoutes = require('./routes/events');
const volunteerRoutes = require('./routes/volunteer');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/coordinator', coordinatorRoutes);

app.get('/', (req, res) => {
  res.json({
    message: 'VolunteerHub API berjalan',
    status: 'success'
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: 'success',
      message: 'API dan database PostgreSQL terhubung'
    });
  } catch (error) {
    console.error('Database connection error:', error.message);

    res.status(500).json({
      status: 'error',
      message: 'Koneksi database gagal'
    });
  }
});

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Gagal menjalankan server di port ${PORT}:`, error.message);
    process.exit(1);
  }
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
