
const express = require('express');
const cors = require('cors');
require('dotenv').config({
    path: require('path').join(__dirname, '.env')
});

const db = require('./config/database');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Client routes
const clientRoutes = require('./routes/client');
app.use('/api/client', clientRoutes);

// Dashboard routes
const dashboardRoutes = require('./routes/dashboard');
app.use('/api/client/dashboard', dashboardRoutes);

// Admin routes
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

// Developer routes
const developerRoutes = require('./routes/developer');
app.use('/api/developer', developerRoutes);

// JWT Authentication Middleware
const {
    authenticateToken,
    authorizeRoles
} = require('./middleware/authMiddleware');

// Home route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Welcome to StackPulse API'
    });
});

// Backend status
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        project: 'StackPulse',
        status: 'Backend is running'
    });
});

// Database connection test
app.get('/api/db-test', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT COUNT(*) AS total FROM client_tbl_clients'
        );

        res.json({
            success: true,
            database: 'Connected',
            totalClients: rows[0].total
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            database: 'Connection failed',
            message: error.message
        });
    }
});

// Protected Client Test Route
app.get(
    '/api/protected/client',
    authenticateToken,
    authorizeRoles('Client'),
    (req, res) => {
        res.json({
            success: true,
            message: 'Client protected route accessed successfully.',
            user: req.user
        });
    }
);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`StackPulse server running at http://localhost:${PORT}`);
});
