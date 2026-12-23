
const express = require('express');
const crypto = require('crypto');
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

// Forgot Password - Generate expiring hashed reset token
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body || {};

    if (!email || !email.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Email address is required.'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const genericMessage =
        'If an active account exists for this email, a password reset link has been generated.';

    try {
        const [rows] = await db.query(
            `SELECT account_id, email, role, account_status
             FROM user_accounts
             WHERE email = ?`,
            [normalizedEmail]
        );

        if (rows.length === 0 || rows[0].account_status !== 'Active') {
            return res.json({
                success: true,
                message: genericMessage
            });
        }

        const account = rows[0];
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto
            .createHash('sha256')
            .update(rawToken)
            .digest('hex');

        // Invalidate any previous unused reset tokens for this account
        await db.query(
            `UPDATE password_reset_tokens
             SET used_at = NOW()
             WHERE account_id = ? AND used_at IS NULL`,
            [account.account_id]
        );

        // Store hashed token valid for 15 minutes
        await db.query(
            `INSERT INTO password_reset_tokens (account_id, token_hash, expires_at)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
            [account.account_id, tokenHash]
        );

        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
        const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

        console.log('\n==================================================');
        console.log(`[StackPulse Password Reset] (${account.role}) ${account.email}`);
        console.log(`Reset Link (expires in 15 min): ${resetUrl}`);
        console.log('==================================================\n');

        const isDevMode =
            process.env.NODE_ENV !== 'production' ||
            process.env.EXPOSE_RESET_TOKEN === 'true';

        return res.json({
            success: true,
            message: genericMessage,
            ...(isDevMode && {
                dev_mode: true,
                dev_reset_token: rawToken,
                dev_reset_url: resetUrl,
                expires_in_minutes: 15
            })
        });

    } catch (error) {
        console.error('Forgot password error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to process password reset request.'
        });
    }
});

// Reset Password - Validate hashed token and update password
router.post('/reset-password', async (req, res) => {
    const { token, password } = req.body || {};

    if (!token || !String(token).trim()) {
        return res.status(400).json({
            success: false,
            message: 'Reset token is required.'
        });
    }

    if (!password || String(password).length < 8) {
        return res.status(400).json({
            success: false,
            message: 'New password must be at least 8 characters.'
        });
    }

    const tokenHash = crypto
        .createHash('sha256')
        .update(String(token).trim())
        .digest('hex');

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.query(
            `SELECT pr.reset_id, pr.account_id, pr.expires_at, pr.used_at
             FROM password_reset_tokens pr
             INNER JOIN user_accounts ua ON pr.account_id = ua.account_id
             WHERE pr.token_hash = ?
               AND pr.used_at IS NULL
               AND pr.expires_at > NOW()
             FOR UPDATE`,
            [tokenHash]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token.'
            });
        }

        const { account_id } = rows[0];
        const passwordHash = await bcrypt.hash(String(password), 12);

        await connection.query(
            'UPDATE user_accounts SET password_hash = ? WHERE account_id = ?',
            [passwordHash, account_id]
        );

        await connection.query(
            `UPDATE password_reset_tokens
             SET used_at = NOW()
             WHERE account_id = ? AND used_at IS NULL`,
            [account_id]
        );

        await connection.commit();

        return res.json({
            success: true,
            message: 'Password has been reset successfully. You can now sign in.'
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Reset password error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to reset password. Please try again.'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
