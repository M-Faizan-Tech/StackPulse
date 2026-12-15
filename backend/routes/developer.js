
const express = require('express');
const router = express.Router();

const db = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');


/* ==========================================
   DEVELOPER - DASHBOARD
========================================== */

router.get(
    '/dashboard',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const developerId = req.user.developer_id;

            const [assignments] = await db.query(
                `SELECT COUNT(*) AS total
                 FROM staff_tbl_assignments
                 WHERE developer_id = ?`,
                [developerId]
            );

            const [tasks] = await db.query(
                `SELECT
                    COUNT(*) AS total,
                    SUM(task_status = 'Pending') AS pending,
                    SUM(task_status = 'In Progress') AS in_progress,
                    SUM(task_status = 'Completed') AS completed
                 FROM staff_tbl_tasks t
                 INNER JOIN staff_tbl_assignments a
                    ON t.assignment_id = a.assignment_id
                 WHERE a.developer_id = ?`,
                [developerId]
            );

            res.json({
                success: true,
                dashboard: {
                    total_assignments: assignments[0].total,
                    total_tasks: tasks[0].total || 0,
                    pending_tasks: tasks[0].pending || 0,
                    in_progress_tasks: tasks[0].in_progress || 0,
                    completed_tasks: tasks[0].completed || 0
                }
            });

        } catch (error) {
            console.error('Developer dashboard error:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching developer dashboard.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - OWN ASSIGNMENTS
========================================== */

router.get(
    '/assignments',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const developerId = req.user.developer_id;

            const [rows] = await db.query(
                `SELECT a.*, r.title AS requirement_title,
                        r.description AS requirement_description,
                        c.company_name
                 FROM staff_tbl_assignments a
                 LEFT JOIN client_tbl_requirements r
                    ON a.requirement_id = r.requirement_id
                 LEFT JOIN client_tbl_clients c
                    ON r.client_id = c.client_id
                 WHERE a.developer_id = ?
                 ORDER BY a.assignment_id DESC`,
                [developerId]
            );

            res.json({
                success: true,
                total: rows.length,
                assignments: rows
            });

        } catch (error) {
            console.error('Developer assignments error:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching assignments.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - OWN TASKS
========================================== */

router.get(
    '/tasks',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const developerId = req.user.developer_id;

            const [rows] = await db.query(
                `SELECT t.*, a.requirement_id,
                        r.title AS requirement_title
                 FROM staff_tbl_tasks t
                 INNER JOIN staff_tbl_assignments a
                    ON t.assignment_id = a.assignment_id
                 LEFT JOIN client_tbl_requirements r
                    ON a.requirement_id = r.requirement_id
                 WHERE a.developer_id = ?
                 ORDER BY t.task_id DESC`,
                [developerId]
            );

            res.json({
                success: true,
                total: rows.length,
                tasks: rows
            });

        } catch (error) {
            console.error('Developer tasks error:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching tasks.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - UPDATE OWN TASK STATUS
========================================== */

router.patch(
    '/tasks/:id/status',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const developerId = req.user.developer_id;
            const { task_status } = req.body;

            if (
                !['Pending', 'In Progress', 'Completed']
                    .includes(task_status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task status.'
                });
            }

            const [tasks] = await db.query(
                `SELECT t.task_id
                 FROM staff_tbl_tasks t
                 INNER JOIN staff_tbl_assignments a
                    ON t.assignment_id = a.assignment_id
                 WHERE t.task_id = ?
                 AND a.developer_id = ?`,
                [req.params.id, developerId]
            );

            if (!tasks.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found in your assignments.'
                });
            }

            await db.query(
                `UPDATE staff_tbl_tasks
                 SET task_status = ?,
                     completed_at = CASE
                        WHEN ? = 'Completed' THEN NOW()
                        ELSE NULL
                     END
                 WHERE task_id = ?`,
                [task_status, task_status, req.params.id]
            );

            res.json({
                success: true,
                message: 'Task status updated successfully.',
                task_status
            });

        } catch (error) {
            console.error('Developer task update error:', error);
            res.status(500).json({
                success: false,
                message: 'Error updating task.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - OWN SKILLS
========================================== */

router.get(
    '/skills',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT skill_id, skill_name, proficiency_level
                 FROM staff_tbl_skills
                 WHERE developer_id = ?
                 ORDER BY skill_id DESC`,
                [req.user.developer_id]
            );

            res.json({
                success: true,
                total: rows.length,
                skills: rows
            });

        } catch (error) {
            console.error('Developer skills error:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching skills.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - OWN ATTENDANCE
========================================== */

router.get(
    '/attendance',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const [rows] = await db.query(
                `SELECT attendance_id, work_date, status
                 FROM staff_tbl_attendance
                 WHERE developer_id = ?
                 ORDER BY work_date DESC`,
                [req.user.developer_id]
            );

            res.json({
                success: true,
                total: rows.length,
                attendance: rows
            });

        } catch (error) {
            console.error('Developer attendance error:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching attendance.'
            });
        }
    }
);


/* ==========================================
   DEVELOPER - MARK ATTENDANCE
========================================== */

router.post(
    '/attendance',
    authenticateToken,
    authorizeRoles('Developer'),
    async (req, res) => {
        try {
            const { work_date, status } = req.body;

            if (!work_date || !status) {
                return res.status(400).json({
                    success: false,
                    message: 'Work date and attendance status are required.'
                });
            }

            const [existing] = await db.query(
                `SELECT attendance_id
                 FROM staff_tbl_attendance
                 WHERE developer_id = ?
                 AND work_date = ?`,
                [req.user.developer_id, work_date]
            );

            if (existing.length) {
                return res.status(409).json({
                    success: false,
                    message: 'Attendance already exists for this date.'
                });
            }

            const [result] = await db.query(
                `INSERT INTO staff_tbl_attendance
                 (developer_id, work_date, status)
                 VALUES (?, ?, ?)`,
                [req.user.developer_id, work_date, status]
            );

            res.status(201).json({
                success: true,
                message: 'Attendance recorded.',
                attendance_id: result.insertId
            });

        } catch (error) {
            console.error('Developer attendance error:', error);
            res.status(500).json({
                success: false,
                message: 'Error recording attendance. Verify the attendance status ENUM.'
            });
        }
    }
);


module.exports = router;
