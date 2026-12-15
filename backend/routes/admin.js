
const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();

const db = require('../config/database');

const {
    authenticateToken,
    authorizeRoles
} = require('../middleware/authMiddleware');

// Get All Client Requirements (Admin Only)
router.get(
    '/requirements',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT
                    r.requirement_id,
                    r.client_id,
                    c.company_name,
                    c.contact_person,
                    c.email,
                    r.title,
                    r.description,
                    r.document_url,
                    r.execution_type,
                    r.estimated_cost,
                    r.estimated_days,
                    r.approval_status
                 FROM client_tbl_requirements r
                 JOIN client_tbl_clients c
                 ON r.client_id = c.client_id
                 ORDER BY r.requirement_id DESC`
            );

            res.json({
                success: true,
                total: rows.length,
                requirements: rows
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to fetch requirements.'
            });
        }
    }
);

// Get Pending Requirements (Admin Only)
router.get(
    '/requirements/pending',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT
                    r.requirement_id,
                    r.client_id,
                    c.company_name,
                    c.contact_person,
                    c.email,
                    r.title,
                    r.description,
                    r.document_url,
                    r.execution_type,
                    r.estimated_cost,
                    r.estimated_days,
                    r.approval_status
                 FROM client_tbl_requirements r
                 JOIN client_tbl_clients c
                 ON r.client_id = c.client_id
                 WHERE r.approval_status = 'Pending'
                 ORDER BY r.requirement_id DESC`
            );

            res.json({
                success: true,
                total: rows.length,
                requirements: rows
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to fetch pending requirements.'
            });
        }
    }
);

/* =========================================
   APPROVE OR REJECT CLIENT REQUIREMENT
========================================= */

router.patch(
    '/requirements/:id/status',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const requirementId = req.params.id;
            const { approval_status } = req.body;

            // Validate status
            if (!['Approved', 'Rejected'].includes(approval_status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Status must be Approved or Rejected.'
                });
            }

            // Check requirement exists and is Pending
            const [requirements] = await db.query(
                `SELECT requirement_id, approval_status
                 FROM client_tbl_requirements
                 WHERE requirement_id = ?`,
                [requirementId]
            );

            if (requirements.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Requirement not found.'
                });
            }

            if (requirements[0].approval_status !== 'Pending') {
                return res.status(400).json({
                    success: false,
                    message: 'Only Pending requirements can be processed.'
                });
            }

            // Update requirement status
            await db.query(
                `UPDATE client_tbl_requirements
                 SET approval_status = ?
                 WHERE requirement_id = ?`,
                [approval_status, requirementId]
            );

            res.json({
                success: true,
                message: `Requirement ${approval_status.toLowerCase()} successfully.`,
                requirement_id: requirementId,
                approval_status
            });

        } catch (error) {
            console.error('Requirement status error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating requirement status.'
            });
        }
    }
);

/* GET SINGLE REQUIREMENT - ADMIN */

router.get(
    '/requirements/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const requirementId = req.params.id;

            const [rows] = await db.query(
                `SELECT 
                    r.*,
                    c.company_name,
                    c.contact_person,
                    c.email,
                    c.phone
                 FROM client_tbl_requirements r
                 LEFT JOIN client_tbl_clients c
                    ON r.client_id = c.client_id
                 WHERE r.requirement_id = ?`,
                [requirementId]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Requirement not found.'
                });
            }

            res.json({
                success: true,
                requirement: rows[0]
            });

        } catch (error) {
            console.error('Single requirement error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching requirement.'
            });
        }
    }
);

/* DELETE REQUIREMENT - ADMIN */

router.delete(
    '/requirements/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const requirementId = req.params.id;

            // Check whether requirement exists
            const [rows] = await db.query(
                `SELECT requirement_id
                 FROM client_tbl_requirements
                 WHERE requirement_id = ?`,
                [requirementId]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Requirement not found.'
                });
            }

            // Delete requirement
            await db.query(
                `DELETE FROM client_tbl_requirements
                 WHERE requirement_id = ?`,
                [requirementId]
            );

            res.json({
                success: true,
                message: 'Requirement deleted successfully.',
                requirement_id: requirementId
            });

        } catch (error) {
            console.error('Delete requirement error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while deleting requirement.'
            });
        }
    }
);

/* ==========================================
   ADMIN DASHBOARD
========================================== */

router.get(
    '/dashboard',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [
                clients,
                developers,
                requirements,
                pendingRequirements,
                deals,
                invoices
            ] = await Promise.all([
                db.query('SELECT COUNT(*) AS total FROM client_tbl_clients'),
                db.query('SELECT COUNT(*) AS total FROM staff_tbl_developers'),
                db.query('SELECT COUNT(*) AS total FROM client_tbl_requirements'),
                db.query("SELECT COUNT(*) AS total FROM client_tbl_requirements WHERE approval_status = 'Pending'"),
                db.query('SELECT COUNT(*) AS total FROM client_tbl_deals'),
                db.query('SELECT COUNT(*) AS total FROM client_tbl_invoices')
            ]);

            res.json({
                success: true,
                dashboard: {
                    total_clients: clients[0][0].total,
                    total_developers: developers[0][0].total,
                    total_requirements: requirements[0][0].total,
                    pending_requirements: pendingRequirements[0][0].total,
                    total_deals: deals[0][0].total,
                    total_invoices: invoices[0][0].total
                }
            });

        } catch (error) {
            console.error('Admin dashboard error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while loading admin dashboard.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL CLIENTS
========================================== */

router.get(
    '/clients',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [clients] = await db.query(
                'SELECT * FROM client_tbl_clients ORDER BY client_id DESC LIMIT 100'
            );

            res.json({
                success: true,
                total: clients.length,
                clients
            });

        } catch (error) {
            console.error('Admin clients error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching clients.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL DEVELOPERS
========================================== */

router.get(
    '/developers',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [developers] = await db.query(
                `SELECT d.*, ua.account_id, ua.account_status
                 FROM staff_tbl_developers d
                 LEFT JOIN user_accounts ua ON d.developer_id = ua.developer_id
                 ORDER BY d.developer_id DESC
                 LIMIT 100`
            );

            res.json({
                success: true,
                total: developers.length,
                developers
            });

        } catch (error) {
            console.error('Admin developers error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching developers.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL DEALS
========================================== */

router.get(
    '/deals',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [deals] = await db.query(
                'SELECT * FROM client_tbl_deals LIMIT 100'
            );

            res.json({
                success: true,
                total: deals.length,
                deals
            });

        } catch (error) {
            console.error('Admin deals error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching deals.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL INVOICES
========================================== */

router.get(
    '/invoices',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [invoices] = await db.query(
                'SELECT * FROM client_tbl_invoices LIMIT 100'
            );

            res.json({
                success: true,
                total: invoices.length,
                invoices
            });

        } catch (error) {
            console.error('Admin invoices error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching invoices.'
            });
        }
    }
);

/* ==========================================
   ADMIN - SINGLE CLIENT DETAILS
========================================== */

router.get(
    '/clients/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                'SELECT * FROM client_tbl_clients WHERE client_id = ?',
                [req.params.id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Client not found.'
                });
            }

            res.json({
                success: true,
                client: rows[0]
            });

        } catch (error) {
            console.error('Client details error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while fetching client.'
            });
        }
    }
);


/* ==========================================
   ADMIN - SINGLE DEVELOPER DETAILS
========================================== */

router.get(
    '/developers/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                'SELECT * FROM staff_tbl_developers WHERE developer_id = ?',
                [req.params.id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Developer not found.'
                });
            }

            res.json({
                success: true,
                developer: rows[0]
            });

        } catch (error) {
            console.error('Developer details error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while fetching developer.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL USER ACCOUNTS
========================================== */

router.get(
    '/accounts',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [accounts] = await db.query(
                `SELECT account_id, email, role, client_id,
                        developer_id, account_status
                 FROM user_accounts
                 ORDER BY account_id DESC
                 LIMIT 100`
            );

            res.json({
                success: true,
                total: accounts.length,
                accounts
            });

        } catch (error) {
            console.error('Admin accounts error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while fetching accounts.'
            });
        }
    }
);


/* ==========================================
   ADMIN - CHANGE ACCOUNT STATUS
========================================== */

router.patch(
    '/accounts/:id/status',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const accountId = req.params.id;
            const { account_status } = req.body;

            const allowedStatuses = [
                'Active',
                'Inactive',
                'Suspended'
            ];

            if (!allowedStatuses.includes(account_status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Status must be Active, Inactive, or Suspended.'
                });
            }

            const [accounts] = await db.query(
                'SELECT account_id FROM user_accounts WHERE account_id = ?',
                [accountId]
            );

            if (!accounts.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Account not found.'
                });
            }

            await db.query(
                'UPDATE user_accounts SET account_status = ? WHERE account_id = ?',
                [account_status, accountId]
            );

            res.json({
                success: true,
                message: 'Account status updated successfully.',
                account_id: accountId,
                account_status
            });

        } catch (error) {
            console.error('Account status error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while updating account status.'
            });
        }
    }
);


/* ==========================================
   ADMIN - SYSTEM AUDIT LOGS
========================================== */

router.get(
    '/audit-logs',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [logs] = await db.query(
                'SELECT * FROM system_audit_logs LIMIT 100'
            );

            res.json({
                success: true,
                total: logs.length,
                logs
            });

        } catch (error) {
            console.error('Audit logs error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while fetching audit logs.'
            });
        }
    }
);

/* ==========================================
   ADMIN - CREATE CLIENT
========================================== */

router.post(
    '/clients',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const {
                company_name,
                contact_person,
                email,
                phone,
                address,
                country,
                client_type,
                status
            } = req.body;

            if (!company_name || !contact_person || !email || !client_type) {
                return res.status(400).json({
                    success: false,
                    message: 'Company name, contact person, email and client type are required.'
                });
            }

            const allowedTypes = [
                'Startup', 'SMB', 'Enterprise', 'Individual'
            ];

            if (!allowedTypes.includes(client_type)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid client type.'
                });
            }

            if (status && !['Active', 'Inactive', 'Lead'].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid client status.'
                });
            }

            const [result] = await db.query(
                `INSERT INTO client_tbl_clients
                (company_name, contact_person, email, phone,
                 address, country, client_type, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    company_name,
                    contact_person,
                    email,
                    phone || null,
                    address || null,
                    country || null,
                    client_type,
                    status || 'Active'
                ]
            );

            res.status(201).json({
                success: true,
                message: 'Client created successfully.',
                client_id: result.insertId
            });

        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    success: false,
                    message: 'This client email already exists.'
                });
            }

            console.error('Create client error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while creating client.'
            });
        }
    }
);


/* ==========================================
   ADMIN - UPDATE CLIENT
========================================== */

router.put(
    '/clients/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const clientId = req.params.id;

            const allowedFields = [
                'company_name',
                'contact_person',
                'email',
                'phone',
                'address',
                'country',
                'client_type',
                'status'
            ];

            const updates = [];
            const values = [];

            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    updates.push(`${field} = ?`);
                    values.push(req.body[field]);
                }
            }

            if (!updates.length) {
                return res.status(400).json({
                    success: false,
                    message: 'No valid fields provided for update.'
                });
            }

            if (
                req.body.client_type !== undefined &&
                !['Startup', 'SMB', 'Enterprise', 'Individual']
                    .includes(req.body.client_type)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid client type.'
                });
            }

            if (
                req.body.status !== undefined &&
                !['Active', 'Inactive', 'Lead'].includes(req.body.status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid client status.'
                });
            }

            const [result] = await db.query(
                `UPDATE client_tbl_clients
                 SET ${updates.join(', ')}
                 WHERE client_id = ?`,
                [...values, clientId]
            );

            if (!result.affectedRows) {
                const [existing] = await db.query(
                    'SELECT client_id FROM client_tbl_clients WHERE client_id = ?',
                    [clientId]
                );

                if (!existing.length) {
                    return res.status(404).json({
                        success: false,
                        message: 'Client not found.'
                    });
                }
            }

            res.json({
                success: true,
                message: 'Client updated successfully.',
                client_id: clientId
            });

        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    success: false,
                    message: 'This email already exists.'
                });
            }

            console.error('Update client error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating client.'
            });
        }
    }
);


/* ==========================================
   ADMIN - DELETE CLIENT
========================================== */

router.delete(
    '/clients/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [result] = await db.query(
                'DELETE FROM client_tbl_clients WHERE client_id = ?',
                [req.params.id]
            );

            if (!result.affectedRows) {
                return res.status(404).json({
                    success: false,
                    message: 'Client not found.'
                });
            }

            res.json({
                success: true,
                message: 'Client deleted successfully.'
            });

        } catch (error) {
            if (error.code === 'ER_ROW_IS_REFERENCED_2') {
                return res.status(409).json({
                    success: false,
                    message: 'Client has linked records and cannot be deleted.'
                });
            }

            console.error('Delete client error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while deleting client.'
            });
        }
    }
);


/* ==========================================
   ADMIN - CREATE DEVELOPER
========================================== */

router.post(
    '/developers',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        let connection;
        try {
            const {
                full_name,
                email,
                phone,
                designation,
                experience_years,
                availability_status,
                joining_date,
                password
            } = req.body;

            if (!full_name || !email) {
                return res.status(400).json({
                    success: false,
                    message: 'Full name and email are required.'
                });
            }

            if (
                availability_status &&
                !['Free', 'Busy', 'On Leave'].includes(availability_status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid availability status.'
                });
            }

            if (
                experience_years !== undefined &&
                (!Number.isInteger(Number(experience_years)) ||
                 Number(experience_years) < 0)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Experience years must be a non-negative integer.'
                });
            }

            if (password !== undefined && password !== '' && String(password).length < 8) {
                return res.status(400).json({
                    success: false,
                    message: 'Developer password must be at least 8 characters.'
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            if (password) {
                const [existingAccounts] = await db.query(
                    'SELECT account_id FROM user_accounts WHERE email = ?',
                    [normalizedEmail]
                );
                if (existingAccounts.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'An account with this email already exists.'
                    });
                }
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [result] = await connection.query(
                `INSERT INTO staff_tbl_developers
                (full_name, email, phone, designation,
                 experience_years, availability_status, joining_date)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    full_name.trim(),
                    normalizedEmail,
                    phone || null,
                    designation || null,
                    experience_years ?? 0,
                    availability_status || 'Free',
                    joining_date || null
                ]
            );

            const developerId = result.insertId;
            let accountId = null;

            if (password) {
                const passwordHash = await bcrypt.hash(String(password), 12);
                const [accountResult] = await connection.query(
                    `INSERT INTO user_accounts
                    (email, password_hash, role, developer_id, account_status)
                    VALUES (?, ?, 'Developer', ?, 'Active')`,
                    [normalizedEmail, passwordHash, developerId]
                );
                accountId = accountResult.insertId;
            }

            await connection.commit();

            res.status(201).json({
                success: true,
                message: password
                    ? 'Developer and portal login account created successfully.'
                    : 'Developer created successfully.',
                developer_id: developerId,
                account_id: accountId
            });

        } catch (error) {
            if (connection) {
                await connection.rollback();
            }

            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    success: false,
                    message: 'This developer email already exists.'
                });
            }

            console.error('Create developer error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while creating developer.'
            });
        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);


/* ==========================================
   ADMIN - PROVISION DEVELOPER LOGIN ACCOUNT
========================================== */

router.post(
    '/developers/:id/account',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const developerId = req.params.id;
            const { password } = req.body || {};

            if (!password || String(password).length < 8) {
                return res.status(400).json({
                    success: false,
                    message: 'Password must be at least 8 characters.'
                });
            }

            const [devs] = await db.query(
                'SELECT developer_id, full_name, email FROM staff_tbl_developers WHERE developer_id = ?',
                [developerId]
            );

            if (!devs.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Developer not found.'
                });
            }

            const dev = devs[0];
            const normalizedEmail = dev.email.trim().toLowerCase();

            const [existing] = await db.query(
                'SELECT account_id FROM user_accounts WHERE developer_id = ? OR email = ?',
                [developerId, normalizedEmail]
            );

            if (existing.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'A portal account already exists for this developer or email.'
                });
            }

            const passwordHash = await bcrypt.hash(String(password), 12);
            const [result] = await db.query(
                `INSERT INTO user_accounts
                (email, password_hash, role, developer_id, account_status)
                VALUES (?, ?, 'Developer', ?, 'Active')`,
                [normalizedEmail, passwordHash, developerId]
            );

            res.status(201).json({
                success: true,
                message: 'Developer portal account provisioned successfully.',
                account_id: result.insertId,
                credentials: {
                    email: normalizedEmail,
                    role: 'Developer'
                }
            });

        } catch (error) {
            console.error('Provision developer account error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error while provisioning developer account.'
            });
        }
    }
);


/* ==========================================
   ADMIN - UPDATE DEVELOPER
========================================== */

router.put(
    '/developers/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const developerId = req.params.id;

            const allowedFields = [
                'full_name',
                'email',
                'phone',
                'designation',
                'experience_years',
                'availability_status',
                'joining_date'
            ];

            const updates = [];
            const values = [];

            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    updates.push(`${field} = ?`);
                    values.push(req.body[field]);
                }
            }

            if (!updates.length) {
                return res.status(400).json({
                    success: false,
                    message: 'No valid fields provided for update.'
                });
            }

            if (
                req.body.availability_status !== undefined &&
                !['Free', 'Busy', 'On Leave']
                    .includes(req.body.availability_status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid availability status.'
                });
            }

            if (
                req.body.experience_years !== undefined &&
                (!Number.isInteger(Number(req.body.experience_years)) ||
                 Number(req.body.experience_years) < 0)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Experience years must be a non-negative integer.'
                });
            }

            const [result] = await db.query(
                `UPDATE staff_tbl_developers
                 SET ${updates.join(', ')}
                 WHERE developer_id = ?`,
                [...values, developerId]
            );

            if (!result.affectedRows) {
                const [existing] = await db.query(
                    'SELECT developer_id FROM staff_tbl_developers WHERE developer_id = ?',
                    [developerId]
                );

                if (!existing.length) {
                    return res.status(404).json({
                        success: false,
                        message: 'Developer not found.'
                    });
                }
            }

            res.json({
                success: true,
                message: 'Developer updated successfully.',
                developer_id: developerId
            });

        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    success: false,
                    message: 'This email already exists.'
                });
            }

            console.error('Update developer error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating developer.'
            });
        }
    }
);


/* ==========================================
   ADMIN - DELETE DEVELOPER
========================================== */

router.delete(
    '/developers/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [result] = await db.query(
                'DELETE FROM staff_tbl_developers WHERE developer_id = ?',
                [req.params.id]
            );

            if (!result.affectedRows) {
                return res.status(404).json({
                    success: false,
                    message: 'Developer not found.'
                });
            }

            res.json({
                success: true,
                message: 'Developer deleted successfully.'
            });

        } catch (error) {
            if (error.code === 'ER_ROW_IS_REFERENCED_2') {
                return res.status(409).json({
                    success: false,
                    message: 'Developer has linked records and cannot be deleted.'
                });
            }

            console.error('Delete developer error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while deleting developer.'
            });
        }
    }
);

/* ==========================================
   ADMIN - CREATE DEAL
========================================== */

router.post(
    '/deals',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const {
                client_id,
                requirement_id,
                total_agreed_amount,
                advance_paid,
                contract_pdf_path,
                deal_date,
                target_completion_date
            } = req.body;

            if (
                !client_id ||
                !requirement_id ||
                total_agreed_amount === undefined
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Client ID, requirement ID and agreed amount are required.'
                });
            }

            if (
                Number(total_agreed_amount) < 0 ||
                Number(advance_paid || 0) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Amounts cannot be negative.'
                });
            }

            const [result] = await db.query(
                `INSERT INTO client_tbl_deals
                (client_id, requirement_id, total_agreed_amount,
                 advance_paid, contract_pdf_path, deal_date,
                 target_completion_date)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    client_id,
                    requirement_id,
                    total_agreed_amount,
                    advance_paid || 0,
                    contract_pdf_path || null,
                    deal_date || null,
                    target_completion_date || null
                ]
            );

            res.status(201).json({
                success: true,
                message: 'Deal created successfully.',
                deal_id: result.insertId
            });

        } catch (error) {
            console.error('Create deal error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while creating deal.'
            });
        }
    }
);


/* ==========================================
   ADMIN - SINGLE DEAL
========================================== */

router.get(
    '/deals/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT d.*, c.company_name, r.title AS requirement_title
                 FROM client_tbl_deals d
                 LEFT JOIN client_tbl_clients c ON d.client_id = c.client_id
                 LEFT JOIN client_tbl_requirements r
                    ON d.requirement_id = r.requirement_id
                 WHERE d.deal_id = ?`,
                [req.params.id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Deal not found.'
                });
            }

            res.json({
                success: true,
                deal: rows[0]
            });

        } catch (error) {
            console.error('Deal details error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching deal.'
            });
        }
    }
);


/* ==========================================
   ADMIN - UPDATE DEAL
========================================== */

router.put(
    '/deals/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const fields = [
                'client_id',
                'requirement_id',
                'total_agreed_amount',
                'advance_paid',
                'contract_pdf_path',
                'deal_date',
                'target_completion_date'
            ];

            const updates = [];
            const values = [];

            for (const field of fields) {
                if (req.body[field] !== undefined) {
                    updates.push(`${field} = ?`);
                    values.push(req.body[field]);
                }
            }

            if (!updates.length) {
                return res.status(400).json({
                    success: false,
                    message: 'No valid fields provided.'
                });
            }

            const [result] = await db.query(
                `UPDATE client_tbl_deals SET ${updates.join(', ')}
                 WHERE deal_id = ?`,
                [...values, req.params.id]
            );

            if (!result.affectedRows) {
                const [existing] = await db.query(
                    'SELECT deal_id FROM client_tbl_deals WHERE deal_id = ?',
                    [req.params.id]
                );

                if (!existing.length) {
                    return res.status(404).json({
                        success: false,
                        message: 'Deal not found.'
                    });
                }
            }

            res.json({
                success: true,
                message: 'Deal updated successfully.'
            });

        } catch (error) {
            console.error('Update deal error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating deal.'
            });
        }
    }
);


/* ==========================================
   ADMIN - ALL MILESTONES
========================================== */

router.get(
    '/milestones',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [milestones] = await db.query(
                `SELECT m.*, d.client_id, d.total_agreed_amount,
                        c.company_name, r.title AS requirement_title
                 FROM client_tbl_milestones m
                 LEFT JOIN client_tbl_deals d ON m.deal_id = d.deal_id
                 LEFT JOIN client_tbl_clients c ON d.client_id = c.client_id
                 LEFT JOIN client_tbl_requirements r ON d.requirement_id = r.requirement_id
                 ORDER BY m.milestone_id DESC
                 LIMIT 100`
            );

            res.json({
                success: true,
                total: milestones.length,
                milestones
            });

        } catch (error) {
            console.error('Admin milestones error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching milestones.'
            });
        }
    }
);


/* ==========================================
   ADMIN - CREATE MILESTONE
========================================== */

router.post(
    '/milestones',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const {
                deal_id,
                milestone_name,
                description,
                due_date,
                amount_percentage,
                status
            } = req.body;

            if (!deal_id || !milestone_name) {
                return res.status(400).json({
                    success: false,
                    message: 'Deal ID and milestone name are required.'
                });
            }

            const allowedStatuses = [
                'Not Started',
                'In Progress',
                'Ready for Demo',
                'Completed'
            ];

            if (status && !allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid milestone status.'
                });
            }

            if (
                amount_percentage !== undefined &&
                (Number(amount_percentage) < 0 ||
         Number(amount_percentage) > 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Amount percentage must be between 0 and 100.'
                });
            }

            const [result] = await db.query(
                `INSERT INTO client_tbl_milestones
                (deal_id, milestone_name, description, due_date,
                 amount_percentage, status)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    deal_id,
                    milestone_name,
                    description || null,
                    due_date || null,
                    amount_percentage ?? 0,
                    status || 'Not Started'
                ]
            );

            res.status(201).json({
                success: true,
                message: 'Milestone created successfully.',
                milestone_id: result.insertId
            });

        } catch (error) {
            console.error('Create milestone error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while creating milestone.'
            });
        }
    }
);


/* ==========================================
   ADMIN - SINGLE MILESTONE
========================================== */

router.get(
    '/milestones/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT m.*, d.client_id, d.total_agreed_amount
                 FROM client_tbl_milestones m
                 LEFT JOIN client_tbl_deals d ON m.deal_id = d.deal_id
                 WHERE m.milestone_id = ?`,
                [req.params.id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Milestone not found.'
                });
            }

            res.json({
                success: true,
                milestone: rows[0]
            });

        } catch (error) {
            console.error('Milestone details error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching milestone.'
            });
        }
    }
);


/* ==========================================
   ADMIN - UPDATE MILESTONE
========================================== */

router.put(
    '/milestones/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const fields = [
                'deal_id',
                'milestone_name',
                'description',
                'due_date',
                'amount_percentage',
                'status'
            ];

            const updates = [];
            const values = [];

            for (const field of fields) {
                if (req.body[field] !== undefined) {
                    updates.push(`${field} = ?`);
                    values.push(req.body[field]);
                }
            }

            if (!updates.length) {
                return res.status(400).json({
                    success: false,
                    message: 'No valid fields provided.'
                });
            }

            if (
                req.body.status !== undefined &&
                ![
                    'Not Started',
                    'In Progress',
                    'Ready for Demo',
                    'Completed'
                ].includes(req.body.status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid milestone status.'
                });
            }

            const [result] = await db.query(
                `UPDATE client_tbl_milestones
                 SET ${updates.join(', ')}
                 WHERE milestone_id = ?`,
                [...values, req.params.id]
            );

            if (!result.affectedRows) {
                const [existing] = await db.query(
                    'SELECT milestone_id FROM client_tbl_milestones WHERE milestone_id = ?',
                    [req.params.id]
                );

                if (!existing.length) {
                    return res.status(404).json({
                        success: false,
                        message: 'Milestone not found.'
                    });
                }
            }

            res.json({
                success: true,
                message: 'Milestone updated successfully.'
            });

        } catch (error) {
            console.error('Update milestone error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating milestone.'
            });
        }
    }
);


/* ==========================================
   ADMIN - CREATE INVOICE
========================================== */

router.post(
    '/invoices',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const {
                deal_id,
                milestone_id,
                amount,
                tax,
                due_date,
                payment_method,
                payment_status
            } = req.body;

            if (
                !deal_id ||
                amount === undefined ||
                amount === null
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Deal ID and invoice amount are required.'
                });
            }

            const methods = [
                'Bank Transfer',
                'Credit Card',
                'Cash',
                'Online'
            ];

            const statuses = [
                'Unpaid',
                'Paid',
                'Overdue'
            ];

            if (
                payment_method &&
                !methods.includes(payment_method)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment method.'
                });
            }

            if (
                payment_status &&
                !statuses.includes(payment_status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment status.'
                });
            }

            const [result] = await db.query(
                `INSERT INTO client_tbl_invoices
                (deal_id, milestone_id, amount, tax, due_date,
                 payment_method, payment_status)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    deal_id,
                    milestone_id || null,
                    amount,
                    tax || 0,
                    due_date || null,
                    payment_method || null,
                    payment_status || 'Unpaid'
                ]
            );

            res.status(201).json({
                success: true,
                message: 'Invoice created successfully.',
                invoice_id: result.insertId
            });

        } catch (error) {
            console.error('Create invoice error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while creating invoice.'
            });
        }
    }
);


/* ==========================================
   ADMIN - SINGLE INVOICE
========================================== */

router.get(
    '/invoices/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT i.*, d.client_id, d.total_agreed_amount
                 FROM client_tbl_invoices i
                 LEFT JOIN client_tbl_deals d ON i.deal_id = d.deal_id
                 WHERE i.invoice_id = ?`,
                [req.params.id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Invoice not found.'
                });
            }

            res.json({
                success: true,
                invoice: rows[0]
            });

        } catch (error) {
            console.error('Invoice details error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching invoice.'
            });
        }
    }
);


/* ==========================================
   ADMIN - UPDATE INVOICE
========================================== */

router.put(
    '/invoices/:id',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const fields = [
                'deal_id',
                'milestone_id',
                'amount',
                'tax',
                'due_date',
                'payment_method',
                'payment_status'
            ];

            const updates = [];
            const values = [];

            for (const field of fields) {
                if (req.body[field] !== undefined) {
                    updates.push(`${field} = ?`);
                    values.push(req.body[field]);
                }
            }

            if (!updates.length) {
                return res.status(400).json({
                    success: false,
                    message: 'No valid fields provided.'
                });
            }

            if (
                req.body.payment_status !== undefined &&
                !['Unpaid', 'Paid', 'Overdue']
                    .includes(req.body.payment_status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment status.'
                });
            }

            if (
                req.body.payment_method !== undefined &&
                ![
                    'Bank Transfer',
                    'Credit Card',
                    'Cash',
                    'Online'
                ].includes(req.body.payment_method)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment method.'
                });
            }

            const [result] = await db.query(
                `UPDATE client_tbl_invoices
                 SET ${updates.join(', ')}
                 WHERE invoice_id = ?`,
                [...values, req.params.id]
            );

            if (!result.affectedRows) {
                const [existing] = await db.query(
                    'SELECT invoice_id FROM client_tbl_invoices WHERE invoice_id = ?',
                    [req.params.id]
                );

                if (!existing.length) {
                    return res.status(404).json({
                        success: false,
                        message: 'Invoice not found.'
                    });
                }
            }

            res.json({
                success: true,
                message: 'Invoice updated successfully.'
            });

        } catch (error) {
            console.error('Update invoice error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while updating invoice.'
            });
        }
    }
);


/* ==========================================
   ADMIN - RECORD INVOICE PAYMENT
========================================== */

router.post(
    '/invoices/:id/payments',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        const connection = await db.getConnection();

        try {
            const invoiceId = req.params.id;

            const {
                payment_amount,
                payment_date,
                payment_method,
                transaction_reference,
                received_by,
                notes
            } = req.body;

            if (
                payment_amount === undefined ||
                Number(payment_amount) <= 0 ||
                !payment_method
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Positive payment amount and payment method are required.'
                });
            }

            if (
                ![
                    'Bank Transfer',
                    'Credit Card',
                    'Cash',
                    'Online'
                ].includes(payment_method)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment method.'
                });
            }

            await connection.beginTransaction();

            const [invoices] = await connection.query(
                `SELECT invoice_id, amount, tax, payment_status
                 FROM client_tbl_invoices
                 WHERE invoice_id = ?
                 FOR UPDATE`,
                [invoiceId]
            );

            if (!invoices.length) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: 'Invoice not found.'
                });
            }

            const invoice = invoices[0];

            const [payments] = await connection.query(
                `SELECT COALESCE(SUM(payment_amount), 0) AS total_paid
                 FROM client_tbl_invoice_payments
                 WHERE invoice_id = ?`,
                [invoiceId]
            );

            const totalPaid = Number(payments[0].total_paid);
            const invoiceTotal =
                Number(invoice.amount) + Number(invoice.tax || 0);

            if (
                totalPaid + Number(payment_amount) > invoiceTotal
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'Payment exceeds the remaining invoice balance.',
                    remaining_balance: invoiceTotal - totalPaid
                });
            }

            const [result] = await connection.query(
                `INSERT INTO client_tbl_invoice_payments
                (invoice_id, payment_amount, payment_date,
                 payment_method, transaction_reference,
                 received_by, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    invoiceId,
                    payment_amount,
                    payment_date || new Date(),
                    payment_method,
                    transaction_reference || null,
                    received_by || null,
                    notes || null
                ]
            );

            const newTotalPaid =
                totalPaid + Number(payment_amount);

            const newStatus =
                newTotalPaid >= invoiceTotal ? 'Paid' : 'Unpaid';

            const paidDate =
                newStatus === 'Paid'
                    ? (payment_date || new Date())
                    : null;

            await connection.query(
                `UPDATE client_tbl_invoices
                 SET payment_status = ?, paid_date = ?
                 WHERE invoice_id = ?`,
                [newStatus, paidDate, invoiceId]
            );

            await connection.commit();

            res.status(201).json({
                success: true,
                message: 'Payment recorded successfully.',
                payment_id: result.insertId,
                invoice_id: invoiceId,
                total_paid: newTotalPaid,
                remaining_balance: invoiceTotal - newTotalPaid,
                payment_status: newStatus
            });

        } catch (error) {
            await connection.rollback();

            console.error('Record payment error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while recording payment.'
            });

        } finally {
            connection.release();
        }
    }
);


/* ==========================================
   ADMIN - INVOICE PAYMENT HISTORY
========================================== */

router.get(
    '/invoices/:id/payments',
    authenticateToken,
    authorizeRoles('Admin'),
    async (req, res) => {
        try {
            const [payments] = await db.query(
                `SELECT *
                 FROM client_tbl_invoice_payments
                 WHERE invoice_id = ?
                 ORDER BY payment_date DESC`,
                [req.params.id]
            );

            res.json({
                success: true,
                total: payments.length,
                payments
            });

        } catch (error) {
            console.error('Payment history error:', error);

            res.status(500).json({
                success: false,
                message: 'Server error while fetching payment history.'
            });
        }
    }
);

/* ==========================================
   ADMIN - LIST ASSIGNMENTS
========================================== */

router.get('/assignments', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT a.*, d.full_name, r.title AS requirement_title,
                    v.agency_name
             FROM staff_tbl_assignments a
             LEFT JOIN staff_tbl_developers d ON a.developer_id = d.developer_id
             LEFT JOIN client_tbl_requirements r ON a.requirement_id = r.requirement_id
             LEFT JOIN staff_tbl_vendors v ON a.vendor_id = v.vendor_id
             ORDER BY a.assignment_id DESC LIMIT 100`
        );
        res.json({ success: true, total: rows.length, assignments: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching assignments.' });
    }
});


/* ADMIN - CREATE ASSIGNMENT */

router.post('/assignments', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { requirement_id, developer_id, vendor_id, assigned_date, role_in_project, assignment_status } = req.body;

        if (!requirement_id) {
            return res.status(400).json({ success: false, message: 'Requirement ID is required.' });
        }

        if (assignment_status && !['Active', 'Completed', 'Reassigned'].includes(assignment_status)) {
            return res.status(400).json({ success: false, message: 'Invalid assignment status.' });
        }

        const [result] = await db.query(
            `INSERT INTO staff_tbl_assignments
             (requirement_id, developer_id, vendor_id, assigned_date, role_in_project, assignment_status)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [requirement_id, developer_id || null, vendor_id || null,
             assigned_date || null, role_in_project || null, assignment_status || 'Active']
        );

        res.status(201).json({ success: true, message: 'Assignment created.', assignment_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating assignment.' });
    }
});


/* ADMIN - UPDATE ASSIGNMENT */

router.patch('/assignments/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const allowed = ['developer_id', 'vendor_id', 'assigned_date', 'role_in_project', 'assignment_status'];
        const updates = [];
        const values = [];

        for (const field of allowed) {
            if (req.body[field] !== undefined) {
                updates.push(`${field} = ?`);
                values.push(req.body[field]);
            }
        }

        if (!updates.length) return res.status(400).json({ success: false, message: 'No fields provided.' });

        if (req.body.assignment_status && !['Active', 'Completed', 'Reassigned'].includes(req.body.assignment_status)) {
            return res.status(400).json({ success: false, message: 'Invalid assignment status.' });
        }

        const [result] = await db.query(
            `UPDATE staff_tbl_assignments SET ${updates.join(', ')} WHERE assignment_id = ?`,
            [...values, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query('SELECT assignment_id FROM staff_tbl_assignments WHERE assignment_id = ?', [req.params.id]);
            if (!check.length) return res.status(404).json({ success: false, message: 'Assignment not found.' });
        }

        res.json({ success: true, message: 'Assignment updated.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error updating assignment.' });
    }
});


/* ==========================================
   ADMIN - TASKS
========================================== */

router.get('/tasks', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT t.*, a.requirement_id, d.full_name
             FROM staff_tbl_tasks t
             LEFT JOIN staff_tbl_assignments a ON t.assignment_id = a.assignment_id
             LEFT JOIN staff_tbl_developers d ON a.developer_id = d.developer_id
             ORDER BY t.task_id DESC LIMIT 100`
        );
        res.json({ success: true, total: rows.length, tasks: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching tasks.' });
    }
});


router.post('/tasks', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { assignment_id, task_title, task_description, priority, task_status, start_date, due_date } = req.body;

        if (!assignment_id || !task_title) {
            return res.status(400).json({ success: false, message: 'Assignment ID and task title are required.' });
        }

        if (priority && !['Low', 'Medium', 'High', 'Urgent'].includes(priority)) {
            return res.status(400).json({ success: false, message: 'Invalid priority.' });
        }

        if (task_status && !['Pending', 'In Progress', 'Completed'].includes(task_status)) {
            return res.status(400).json({ success: false, message: 'Invalid task status.' });
        }

        const [result] = await db.query(
            `INSERT INTO staff_tbl_tasks
             (assignment_id, task_title, task_description, priority, task_status, start_date, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [assignment_id, task_title, task_description || null, priority || 'Medium',
             task_status || 'Pending', start_date || null, due_date || null]
        );

        res.status(201).json({ success: true, message: 'Task created.', task_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating task.' });
    }
});


router.patch('/tasks/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const allowed = ['assignment_id', 'task_title', 'task_description', 'priority', 'task_status', 'start_date', 'due_date', 'completed_at'];
        const updates = [];
        const values = [];

        for (const field of allowed) {
            if (req.body[field] !== undefined) {
                updates.push(`${field} = ?`);
                values.push(req.body[field]);
            }
        }

        if (!updates.length) return res.status(400).json({ success: false, message: 'No fields provided.' });

        if (req.body.priority && !['Low', 'Medium', 'High', 'Urgent'].includes(req.body.priority)) {
            return res.status(400).json({ success: false, message: 'Invalid priority.' });
        }

        if (req.body.task_status && !['Pending', 'In Progress', 'Completed'].includes(req.body.task_status)) {
            return res.status(400).json({ success: false, message: 'Invalid task status.' });
        }

        const [result] = await db.query(
            `UPDATE staff_tbl_tasks SET ${updates.join(', ')} WHERE task_id = ?`,
            [...values, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query('SELECT task_id FROM staff_tbl_tasks WHERE task_id = ?', [req.params.id]);
            if (!check.length) return res.status(404).json({ success: false, message: 'Task not found.' });
        }

        res.json({ success: true, message: 'Task updated.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error updating task.' });
    }
});


/* ==========================================
   ADMIN - ATTENDANCE
========================================== */

router.get('/attendance', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT a.*, d.full_name
             FROM staff_tbl_attendance a
             LEFT JOIN staff_tbl_developers d ON a.developer_id = d.developer_id
             ORDER BY a.work_date DESC LIMIT 100`
        );
        res.json({ success: true, total: rows.length, attendance: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching attendance.' });
    }
});


router.post('/attendance', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { developer_id, work_date, status } = req.body;

        if (!developer_id || !work_date || !status) {
            return res.status(400).json({ success: false, message: 'Developer ID, work date and status are required.' });
        }

        // The database ENUM will validate the exact attendance status.
        const [result] = await db.query(
            `INSERT INTO staff_tbl_attendance (developer_id, work_date, status)
             VALUES (?, ?, ?)`,
            [developer_id, work_date, status]
        );

        res.status(201).json({ success: true, message: 'Attendance recorded.', attendance_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error recording attendance. Check developer ID, date and attendance ENUM value.' });
    }
});


router.put('/attendance/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { developer_id, work_date, status } = req.body;

        const [result] = await db.query(
            `UPDATE staff_tbl_attendance
             SET developer_id = COALESCE(?, developer_id),
                 work_date = COALESCE(?, work_date),
                 status = COALESCE(?, status)
             WHERE attendance_id = ?`,
            [developer_id ?? null, work_date ?? null, status ?? null, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query('SELECT attendance_id FROM staff_tbl_attendance WHERE attendance_id = ?', [req.params.id]);
            if (!check.length) return res.status(404).json({ success: false, message: 'Attendance record not found.' });
        }

        res.json({ success: true, message: 'Attendance updated.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error updating attendance.' });
    }
});


/* ==========================================
   ADMIN - SALARIES
========================================== */

router.get('/salaries', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT s.*, d.full_name
             FROM staff_tbl_salaries s
             LEFT JOIN staff_tbl_developers d ON s.developer_id = d.developer_id
             ORDER BY s.salary_id DESC LIMIT 100`
        );
        res.json({ success: true, total: rows.length, salaries: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching salaries.' });
    }
});


router.post('/salaries', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { developer_id, base_salary, bonus, deductions, payment_date, payment_status } = req.body;

        if (!developer_id || base_salary === undefined) {
            return res.status(400).json({ success: false, message: 'Developer ID and base salary are required.' });
        }

        if (Number(base_salary) < 0 || Number(bonus || 0) < 0 || Number(deductions || 0) < 0) {
            return res.status(400).json({ success: false, message: 'Salary amounts cannot be negative.' });
        }

        if (payment_status && !['Pending', 'Processed'].includes(payment_status)) {
            return res.status(400).json({ success: false, message: 'Invalid payment status.' });
        }

        const [result] = await db.query(
            `INSERT INTO staff_tbl_salaries
             (developer_id, base_salary, bonus, deductions, payment_date, payment_status)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [developer_id, base_salary, bonus || 0, deductions || 0, payment_date || null, payment_status || 'Pending']
        );

        res.status(201).json({ success: true, message: 'Salary record created.', salary_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating salary record.' });
    }
});


router.patch('/salaries/:id/status', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { payment_status } = req.body;

        if (!['Pending', 'Processed'].includes(payment_status)) {
            return res.status(400).json({ success: false, message: 'Status must be Pending or Processed.' });
        }

        const [result] = await db.query(
            'UPDATE staff_tbl_salaries SET payment_status = ? WHERE salary_id = ?',
            [payment_status, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query('SELECT salary_id FROM staff_tbl_salaries WHERE salary_id = ?', [req.params.id]);
            if (!check.length) return res.status(404).json({ success: false, message: 'Salary record not found.' });
        }

        res.json({ success: true, message: 'Salary status updated.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error updating salary status.' });
    }
});


/* ==========================================
   ADMIN - DEVELOPER SKILLS
========================================== */

router.get('/skills', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT s.*, d.full_name
             FROM staff_tbl_skills s
             LEFT JOIN staff_tbl_developers d ON s.developer_id = d.developer_id
             ORDER BY s.skill_id DESC LIMIT 100`
        );
        res.json({ success: true, total: rows.length, skills: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching skills.' });
    }
});


router.post('/skills', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { developer_id, skill_name, proficiency_level } = req.body;

        if (!developer_id || !skill_name || !proficiency_level) {
            return res.status(400).json({ success: false, message: 'Developer ID, skill name and proficiency are required.' });
        }

        if (!['Beginner', 'Intermediate', 'Expert'].includes(proficiency_level)) {
            return res.status(400).json({ success: false, message: 'Invalid proficiency level.' });
        }

        const [result] = await db.query(
            `INSERT INTO staff_tbl_skills (developer_id, skill_name, proficiency_level)
             VALUES (?, ?, ?)`,
            [developer_id, skill_name, proficiency_level]
        );

        res.status(201).json({ success: true, message: 'Skill added.', skill_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error adding skill.' });
    }
});


/* ==========================================
   ADMIN - VENDORS
========================================== */

router.get('/vendors', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM staff_tbl_vendors ORDER BY vendor_id DESC LIMIT 100'
        );
        res.json({ success: true, total: rows.length, vendors: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching vendors.' });
    }
});


router.post('/vendors', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const { agency_name, contact_person, email, hourly_rate, specialization } = req.body;

        if (!agency_name) {
            return res.status(400).json({ success: false, message: 'Agency name is required.' });
        }

        if (hourly_rate !== undefined && Number(hourly_rate) < 0) {
            return res.status(400).json({ success: false, message: 'Hourly rate cannot be negative.' });
        }

        const [result] = await db.query(
            `INSERT INTO staff_tbl_vendors
             (agency_name, contact_person, email, hourly_rate, specialization)
             VALUES (?, ?, ?, ?, ?)`,
            [agency_name, contact_person || null, email || null, hourly_rate ?? null, specialization || null]
        );

        res.status(201).json({ success: true, message: 'Vendor created.', vendor_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating vendor.' });
    }
});


router.put('/vendors/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const allowed = ['agency_name', 'contact_person', 'email', 'hourly_rate', 'specialization'];
        const updates = [];
        const values = [];

        for (const field of allowed) {
            if (req.body[field] !== undefined) {
                updates.push(`${field} = ?`);
                values.push(req.body[field]);
            }
        }

        if (!updates.length) return res.status(400).json({ success: false, message: 'No fields provided.' });

        const [result] = await db.query(
            `UPDATE staff_tbl_vendors SET ${updates.join(', ')} WHERE vendor_id = ?`,
            [...values, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query('SELECT vendor_id FROM staff_tbl_vendors WHERE vendor_id = ?', [req.params.id]);
            if (!check.length) return res.status(404).json({ success: false, message: 'Vendor not found.' });
        }

        res.json({ success: true, message: 'Vendor updated.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error updating vendor.' });
    }
});

/* ===============================
   ADMIN FEEDBACK APIs
================================ */

// Get all client feedback
router.get('/feedback', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                f.feedback_id,
                f.deal_id,
                f.rating_stars,
                f.review_comments,
                f.support_tickets_count,
                f.created_at,
                d.client_id,
                c.company_name
             FROM client_tbl_feedback f
             JOIN client_tbl_deals d ON f.deal_id = d.deal_id
             JOIN client_tbl_clients c ON d.client_id = c.client_id
             ORDER BY f.created_at DESC`
        );

        res.json({
            success: true,
            total: rows.length,
            feedback: rows
        });

    } catch (error) {
        console.error('Admin Feedback Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch feedback.'
        });
    }
});

/* =================================
   ADMIN AUDIT LOG APIs
================================= */

// Get system audit logs with pagination and filters
router.get('/audit-logs', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);
        const offset = (page - 1) * limit;

        const { account_id, action_type, table_name } = req.query;

        let conditions = [];
        let params = [];

        if (account_id) {
            conditions.push('account_id = ?');
            params.push(account_id);
        }

        if (action_type) {
            conditions.push('action_type = ?');
            params.push(action_type);
        }

        if (table_name) {
            conditions.push('table_name = ?');
            params.push(table_name);
        }

        const whereClause = conditions.length
            ? 'WHERE ' + conditions.join(' AND ')
            : '';

        // Total matching logs
        const [countRows] = await db.query(
            `SELECT COUNT(*) AS total
             FROM system_audit_logs
             ${whereClause}`,
            params
        );

        // Fetch logs
        const [logs] = await db.query(
            `SELECT *
             FROM system_audit_logs
             ${whereClause}
             ORDER BY created_at DESC, log_id DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        res.json({
            success: true,
            pagination: {
                page,
                limit,
                total: countRows[0].total,
                totalPages: Math.ceil(countRows[0].total / limit)
            },
            logs
        });

    } catch (error) {
        console.error('Audit Logs Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch audit logs.'
        });
    }
});


// Get a specific audit log
router.get('/audit-logs/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM system_audit_logs WHERE log_id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Audit log not found.'
            });
        }

        res.json({
            success: true,
            log: rows[0]
        });

    } catch (error) {
        console.error('Audit Log Details Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch audit log.'
        });
    }
});

module.exports = router;
