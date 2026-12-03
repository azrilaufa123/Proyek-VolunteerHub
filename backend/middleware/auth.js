
const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({
            status: 'error',
            message: 'Token autentikasi tidak ditemukan'
        });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        console.error('JWT_SECRET belum dikonfigurasi');

        return res.status(500).json({
            status: 'error',
            message: 'Konfigurasi autentikasi belum tersedia'
        });
    }

    try {
        req.user = jwt.verify(token, secret);
        next();
    } catch (error) {
        return res.status(401).json({
            status: 'error',
            message: 'Token tidak valid atau sudah kedaluwarsa'
        });
    }
}

function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'Kamu tidak memiliki izin untuk mengakses fitur ini'
            });
        }

        next();
    };
}

module.exports = {
    authenticateToken,
    authorizeRoles
};
