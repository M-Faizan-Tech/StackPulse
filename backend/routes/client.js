
const express = require('express');
const router = express.Router();

const db = require('../config/database');

const {
    authenticateToken,
    authorizeRoles
} = require('../middleware/authMiddleware');

// Get logged-in client's profile
router.get(
    '/profile',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;

            const [rows] = await db.query(
                `SELECT 
                    client_id,
                    company_name,
                    contact_person,
                    email,
                    phone,
                    address,
                    country,
                    client_type,
                    status,
                    created_at
                 FROM client_tbl_clients
                 WHERE client_id = ?`,
                [clientId]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Client profile not found.'
                });
            }

            res.json({
                success: true,
                profile: rows[0]
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to fetch client profile.'
            });
        }
    }
);

 // Create New Requirement
router.post(
    '/requirements',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;

            const {
                title,
                description,
                document_url,
                execution_type,
                estimated_cost,
                estimated_days
            } = req.body;

            // Validate title
            if (!title || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Requirement title is required.'
                });
            }

            if (title.trim().length > 200) {
                return res.status(400).json({
                    success: false,
                    message: 'Title cannot exceed 200 characters.'
                });
            }

            // Validate execution type
            if (!['In-House', 'Outsource'].includes(execution_type)) {
                return res.status(400).json({
                    success: false,
                    message: 'Execution type must be In-House or Outsource.'
                });
            }

            // Validate estimated cost
            if (
                estimated_cost !== undefined &&
                estimated_cost !== null &&
                (estimated_cost === '' ||
                 !Number.isFinite(Number(estimated_cost)) ||
                 Number(estimated_cost) < 0)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Estimated cost must be a valid non-negative number.'
                });
            }

            // Validate estimated days
            if (
                estimated_days !== undefined &&
                estimated_days !== null &&
                (estimated_days === '' ||
                 !Number.isInteger(Number(estimated_days)) ||
                 Number(estimated_days) < 1)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Estimated days must be a positive integer.'
                });
            }

            // Validate document URL length
            if (
                document_url &&
                document_url.length > 255
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Document URL cannot exceed 255 characters.'
                });
            }

            // Insert requirement into database
            const [result] = await db.query(
                `INSERT INTO client_tbl_requirements
                (
                    client_id,
                    title,
                    description,
                    document_url,
                    execution_type,
                    estimated_cost,
                    estimated_days,
                    approval_status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
                [
                    clientId,
                    title.trim(),
                    description || null,
                    document_url || null,
                    execution_type,
                    estimated_cost ?? null,
                    estimated_days ?? null
                ]
            );

            res.status(201).json({
                success: true,
                message: 'Requirement submitted successfully.',
                requirement: {
                    requirement_id: result.insertId,
                    client_id: clientId,
                    title: title.trim(),
                    execution_type,
                    approval_status: 'Pending'
                }
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to submit requirement.'
            });
        }
    }
);

 // Get All Requirements of Logged-in Client
router.get(
    '/requirements',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;

            const [rows] = await db.query(
                `SELECT
                    requirement_id,
                    title,
                    description,
                    document_url,
                    execution_type,
                    estimated_cost,
                    estimated_days,
                    approval_status
                 FROM client_tbl_requirements
                 WHERE client_id = ?
                 ORDER BY requirement_id DESC`,
                [clientId]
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
                message: 'Failed to fetch client requirements.'
            });
        }
    }
);

 // Get Single Requirement Details
router.get(
    '/requirements/:id',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;
            const requirementId = req.params.id;

            // Validate requirement ID
            if (!Number.isInteger(Number(requirementId)) ||
                Number(requirementId) < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid requirement ID.'
                });
            }

            // Fetch requirement belonging to logged-in client
            const [rows] = await db.query(
                `SELECT
                    requirement_id,
                    title,
                    description,
                    document_url,
                    execution_type,
                    estimated_cost,
                    estimated_days,
                    approval_status
                 FROM client_tbl_requirements
                 WHERE requirement_id = ?
                 AND client_id = ?`,
                [requirementId, clientId]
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
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to fetch requirement details.'
            });
        }
    }
);

 // Update Client Requirement
router.put(
    '/requirements/:id',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;
            const requirementId = req.params.id;

            const {
                title,
                description,
                document_url,
                execution_type,
                estimated_cost,
                estimated_days
            } = req.body;

            // Validate requirement ID
            if (
                !Number.isInteger(Number(requirementId)) ||
                Number(requirementId) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid requirement ID.'
                });
            }

            // Check required fields
            if (!title || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Requirement title is required.'
                });
            }

            if (title.trim().length > 200) {
                return res.status(400).json({
                    success: false,
                    message: 'Title cannot exceed 200 characters.'
                });
            }

            if (!['In-House', 'Outsource'].includes(execution_type)) {
                return res.status(400).json({
                    success: false,
                    message: 'Execution type must be In-House or Outsource.'
                });
            }

            if (
                estimated_cost !== undefined &&
                estimated_cost !== null &&
                (estimated_cost === '' ||
                 !Number.isFinite(Number(estimated_cost)) ||
                 Number(estimated_cost) < 0)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Estimated cost must be a valid non-negative number.'
                });
            }

            if (
                estimated_days !== undefined &&
                estimated_days !== null &&
                (estimated_days === '' ||
                 !Number.isInteger(Number(estimated_days)) ||
                 Number(estimated_days) < 1)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Estimated days must be a positive integer.'
                });
            }

            if (document_url && document_url.length > 255) {
                return res.status(400).json({
                    success: false,
                    message: 'Document URL cannot exceed 255 characters.'
                });
            }

            // Check ownership and approval status
            const [existing] = await db.query(
                `SELECT requirement_id, approval_status
                 FROM client_tbl_requirements
                 WHERE requirement_id = ?
                 AND client_id = ?`,
                [requirementId, clientId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Requirement not found.'
                });
            }

            if (existing[0].approval_status !== 'Pending') {
                return res.status(403).json({
                    success: false,
                    message: 'Only Pending requirements can be updated.'
                });
            }

            // Update requirement
            await db.query(
                `UPDATE client_tbl_requirements
                 SET title = ?,
                     description = ?,
                     document_url = ?,
                     execution_type = ?,
                     estimated_cost = ?,
                     estimated_days = ?
                 WHERE requirement_id = ?
                 AND client_id = ?
                 AND approval_status = 'Pending'`,
                [
                    title.trim(),
                    description || null,
                    document_url || null,
                    execution_type,
                    estimated_cost ?? null,
                    estimated_days ?? null,
                    requirementId,
                    clientId
                ]
            );

            res.json({
                success: true,
                message: 'Requirement updated successfully.'
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to update requirement.'
            });
        }
    }
);

/* ==========================================
   CLIENT - OWN DEALS
========================================== */

router.get('/deals', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT deal_id, requirement_id, total_agreed_amount,
                    advance_paid, deal_date, target_completion_date
             FROM client_tbl_deals
             WHERE client_id = ?
             ORDER BY deal_id DESC`,
            [req.user.client_id]
        );

        res.json({ success: true, total: rows.length, deals: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching deals.' });
    }
});


/* ==========================================
   CLIENT - OWN DEAL DETAILS
========================================== */

router.get('/deals/:id', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT *
             FROM client_tbl_deals
             WHERE deal_id = ? AND client_id = ?`,
            [req.params.id, req.user.client_id]
        );

        if (!rows.length) {
            return res.status(404).json({ success: false, message: 'Deal not found.' });
        }

        res.json({ success: true, deal: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching deal.' });
    }
});


/* ==========================================
   CLIENT - OWN MILESTONES
========================================== */

router.get('/milestones', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT m.*, d.client_id
             FROM client_tbl_milestones m
             INNER JOIN client_tbl_deals d ON m.deal_id = d.deal_id
             WHERE d.client_id = ?
             ORDER BY m.milestone_id`,
            [req.user.client_id]
        );

        res.json({ success: true, total: rows.length, milestones: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching milestones.' });
    }
});


/* ==========================================
   CLIENT - OWN INVOICES
========================================== */

router.get('/invoices', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT i.invoice_id, i.deal_id, i.milestone_id,
                    i.amount, i.tax, i.due_date, i.paid_date,
                    i.payment_method, i.payment_status
             FROM client_tbl_invoices i
             INNER JOIN client_tbl_deals d ON i.deal_id = d.deal_id
             WHERE d.client_id = ?
             ORDER BY i.invoice_id DESC`,
            [req.user.client_id]
        );

        res.json({ success: true, total: rows.length, invoices: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching invoices.' });
    }
});


/* ==========================================
   CLIENT - OWN INVOICE DETAILS
========================================== */

router.get('/invoices/:id', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT i.*
             FROM client_tbl_invoices i
             INNER JOIN client_tbl_deals d ON i.deal_id = d.deal_id
             WHERE i.invoice_id = ? AND d.client_id = ?`,
            [req.params.id, req.user.client_id]
        );

        if (!rows.length) {
            return res.status(404).json({ success: false, message: 'Invoice not found.' });
        }

        res.json({ success: true, invoice: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching invoice.' });
    }
});


/* ==========================================
   CLIENT - OWN INVOICE PAYMENT HISTORY
========================================== */

router.get('/invoices/:id/payments', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [invoice] = await db.query(
            `SELECT i.invoice_id
             FROM client_tbl_invoices i
             INNER JOIN client_tbl_deals d ON i.deal_id = d.deal_id
             WHERE i.invoice_id = ? AND d.client_id = ?`,
            [req.params.id, req.user.client_id]
        );

        if (!invoice.length) {
            return res.status(404).json({ success: false, message: 'Invoice not found.' });
        }

        const [payments] = await db.query(
            `SELECT payment_id, invoice_id, payment_amount,
                    payment_date, payment_method, transaction_reference
             FROM client_tbl_invoice_payments
             WHERE invoice_id = ?
             ORDER BY payment_date DESC`,
            [req.params.id]
        );

        res.json({ success: true, total: payments.length, payments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error fetching payment history.' });
    }
});

/* ===============================
   CLIENT FEEDBACK APIs
================================ */

// Submit feedback for a deal
router.post('/feedback', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const { deal_id, rating_stars, review_comments, support_tickets_count } = req.body;

        if (!deal_id || !rating_stars) {
            return res.status(400).json({
                success: false,
                message: 'Deal ID and rating are required.'
            });
        }

        if (rating_stars < 1 || rating_stars > 5 || !Number.isInteger(Number(rating_stars))) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5.'
            });
        }

        // Verify deal belongs to logged-in client
        const [deals] = await db.query(
            'SELECT deal_id FROM client_tbl_deals WHERE deal_id = ? AND client_id = ?',
            [deal_id, req.user.client_id]
        );

        if (deals.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Deal not found or access denied.'
            });
        }

        // Check whether feedback already exists
        const [existing] = await db.query(
            'SELECT feedback_id FROM client_tbl_feedback WHERE deal_id = ?',
            [deal_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Feedback already exists for this deal.'
            });
        }

        const [result] = await db.query(
            `INSERT INTO client_tbl_feedback
            (deal_id, rating_stars, review_comments, support_tickets_count)
            VALUES (?, ?, ?, ?)`,
            [
                deal_id,
                rating_stars,
                review_comments || null,
                support_tickets_count ?? 0
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Feedback submitted successfully.',
            feedback_id: result.insertId
        });

    } catch (error) {
        console.error('Client Feedback Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to submit feedback.'
        });
    }
});


// Get feedback submitted by logged-in client
router.get('/feedback', authenticateToken, authorizeRoles('Client'), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT f.*
             FROM client_tbl_feedback f
             JOIN client_tbl_deals d ON f.deal_id = d.deal_id
             WHERE d.client_id = ?
             ORDER BY f.created_at DESC`,
            [req.user.client_id]
        );

        res.json({
            success: true,
            total: rows.length,
            feedback: rows
        });

    } catch (error) {
        console.error('Get Client Feedback Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch feedback.'
        });
    }
});

module.exports = router;
