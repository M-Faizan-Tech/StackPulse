
const express = require('express');
const router = express.Router();

const db = require('../config/database');

const {
    authenticateToken,
    authorizeRoles
} = require('../middleware/authMiddleware');

// Client Dashboard Statistics
router.get(
    '/',
    authenticateToken,
    authorizeRoles('Client'),
    async (req, res) => {
        try {
            const clientId = req.user.client_id;

            // Total Requirements
            const [requirements] = await db.query(
                `SELECT COUNT(*) AS total
                 FROM client_tbl_requirements
                 WHERE client_id = ?`,
                [clientId]
            );

            // Total Deals
            const [deals] = await db.query(
                `SELECT COUNT(*) AS total
                 FROM client_tbl_deals
                 WHERE client_id = ?`,
                [clientId]
            );

            // Milestone Statistics
            const [milestones] = await db.query(
                `SELECT 
                    COUNT(*) AS total,
                    SUM(status = 'In Progress') AS in_progress,
                    SUM(status = 'Completed') AS completed
                 FROM client_tbl_milestones m
                 JOIN client_tbl_deals d ON m.deal_id = d.deal_id
                 WHERE d.client_id = ?`,
                [clientId]
            );

            // Unpaid Invoices
            const [invoices] = await db.query(
                `SELECT COUNT(*) AS unpaid
                 FROM client_tbl_invoices i
                 JOIN client_tbl_deals d ON i.deal_id = d.deal_id
                 WHERE d.client_id = ?
                 AND i.payment_status = 'Unpaid'`,
                [clientId]
            );

            // Total Payments Received
            const [payments] = await db.query(
                `SELECT COALESCE(SUM(p.payment_amount), 0) AS total_paid
                 FROM client_tbl_invoice_payments p
                 JOIN client_tbl_invoices i ON p.invoice_id = i.invoice_id
                 JOIN client_tbl_deals d ON i.deal_id = d.deal_id
                 WHERE d.client_id = ?`,
                [clientId]
            );

            res.json({
                success: true,
                dashboard: {
                    totalRequirements: requirements[0].total,
                    totalDeals: deals[0].total,
                    totalMilestones: milestones[0].total,
                    milestonesInProgress: milestones[0].in_progress || 0,
                    completedMilestones: milestones[0].completed || 0,
                    unpaidInvoices: invoices[0].unpaid,
                    totalPaid: payments[0].total_paid
                }
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: 'Failed to load client dashboard.'
            });
        }
    }
);

module.exports = router;
