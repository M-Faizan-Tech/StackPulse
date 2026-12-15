
const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/database');

const router = express.Router();

// Client Registration
router.post('/register', async (req, res) => {
    const {
        company_name,
        contact_person,
        email,
        password,
        phone,
        address,
        country,
        client_type
    } = req.body;

    // Required fields validation
    if (!company_name || !contact_person || !email || !password || !client_type) {
        return res.status(400).json({
            success: false,
            message: 'Please provide all required fields.'
        });
    }

    // Allowed client types
    const allowedTypes = ['Startup', 'SMB', 'Enterprise', 'Individual'];

    if (!allowedTypes.includes(client_type)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid client type.'
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: 'Password must be at least 8 characters.'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    let connection;

    try {
        // Check duplicate email
        const [existing] = await db.query(
            'SELECT account_id FROM user_accounts WHERE email = ?',
            [normalizedEmail]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered.'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Start transaction
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Insert client record
        const [clientResult] = await connection.query(
            `INSERT INTO client_tbl_clients
            (company_name, contact_person, email, phone, address, country, client_type)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                company_name.trim(),
                contact_person.trim(),
                normalizedEmail,
                phone || null,
                address || null,
                country || null,
                client_type
            ]
        );

        const clientId = clientResult.insertId;

        // Insert login account
        await connection.query(
            `INSERT INTO user_accounts
            (email, password_hash, role, client_id)
            VALUES (?, ?, 'Client', ?)`,
            [normalizedEmail, passwordHash, clientId]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Client registered successfully.',
            client_id: clientId
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Registration error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Registration failed. Please try again.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

 // Client Login
router.post('/login', async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Email and password are required.'
        });
    }

    try {
        const normalizedEmail = email.trim().toLowerCase();

        const [rows] = await db.query(
            `SELECT account_id, email, password_hash, role,
                    client_id, developer_id, account_status
             FROM user_accounts
             WHERE email = ?`,
            [normalizedEmail]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const account = rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            account.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        if (account.account_status !== 'Active') {
            return res.status(403).json({
                success: false,
                message: 'Your account is not active.'
            });
        }

        const token = require('jsonwebtoken').sign(
            {
                account_id: account.account_id,
                role: account.role,
                client_id: account.client_id,
                developer_id: account.developer_id
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
        );

        await db.query(
            'UPDATE user_accounts SET last_login = NOW() WHERE account_id = ?',
            [account.account_id]
        );

        res.json({
            success: true,
            message: 'Login successful.',
            token,
            account: {
                account_id: account.account_id,
                email: account.email,
                role: account.role,
                client_id: account.client_id,
                developer_id: account.developer_id
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Login failed. Please try again.'
        });
    }
});

module.exports = router;
