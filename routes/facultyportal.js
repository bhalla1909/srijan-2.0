const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

// Helper function for async queries
const queryAsync = (sql, params) => {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
};

// GET faculty portal page
router.get('/facultyportal', (req, res) => {
  res.render('facultyportal', { title: 'Faculty Portal' });
});

// API Endpoint to get all faculty members
router.get('/api/faculty', async (req, res) => {
  try {
    const faculty = await queryAsync(
      `SELECT id, user_id, full_name, email, created_at 
       FROM users 
       WHERE user_type = 'faculty'
       ORDER BY created_at DESC`
    );
    res.json({ 
      success: true, 
      faculty,
      count: faculty.length
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch faculty data' 
    });
  }
});

// API Endpoint to add new faculty member
router.post('/api/faculty', async (req, res) => {
  const { user_id, full_name, email, password } = req.body;

  if (!user_id || !full_name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }

  try {
    // Check if user_id or email already exists
    const existingUser = await queryAsync(
      `SELECT id FROM users WHERE user_id = ? OR email = ?`,
      [user_id, email]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists'
      });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert new faculty member
    await queryAsync(
      `INSERT INTO users (user_id, password, user_type, full_name, email, created_at)
       VALUES (?, ?, 'faculty', ?, ?, NOW())`,
      [user_id, hashedPassword, full_name, email]
    );

    res.status(201).json({
      success: true,
      message: 'Faculty member added successfully'
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to add faculty member'
    });
  }
});

// API Endpoint to change password
router.put('/api/faculty/:id/password', async (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword) {
    return res.status(400).json({
      success: false,
      message: 'New password is required'
    });
  }

  try {
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password in database
    const result = await queryAsync(
      `UPDATE users 
       SET password = ? 
       WHERE id = ? AND user_type = 'faculty'`,
      [hashedPassword, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Faculty member not found or not authorized'
      });
    }

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to update password'
    });
  }
});

// API Endpoint to delete faculty member
router.delete('/api/faculty/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await queryAsync(
      `DELETE FROM users 
       WHERE id = ? AND user_type = 'faculty'`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Faculty member not found or not authorized'
      });
    }

    res.json({
      success: true,
      message: 'Faculty member deleted successfully'
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to delete faculty member'
    });
  }
});

module.exports = router;