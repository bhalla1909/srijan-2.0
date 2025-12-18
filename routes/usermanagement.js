const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

// Admin middleware
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.type.toLowerCase() !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
}
 
// Get all users
router.get('/usermanagement', requireAdmin, (req, res) => {
  pool.query('SELECT * FROM users ORDER BY created_at DESC', (error, results) => {
    if (error) return res.status(500).json({ error: 'Database error' });
    res.render('usermanagement', { users: results, req });
  });
});

// Add new user (without confirmPassword)
router.post('/add', requireAdmin, (req, res) => {
  const { full_name, user_id, email, user_type, password } = req.body;

  console.log('Incoming /add POST body:', req.body);

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) {
      console.error('Hashing error:', err);
      return res.status(500).json({ error: 'Error hashing password' });
    }

    const newUser = {
      full_name,
      user_id,
      email,
      user_type,
      password: hashedPassword,
      created_at: new Date()
    };

    pool.query('INSERT INTO users SET ?', newUser, (error) => {
      if (error) {
        const message = error.code === 'ER_DUP_ENTRY'
          ? 'User ID or Email already exists'
          : 'Failed to create user';
        return res.status(500).json({ error: message });
      }
      res.json({ success: 'User created successfully' });
    });
  });
});

// Update user info
router.post('/usermanagement/update/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { full_name, user_id, email, user_type } = req.body;

  const updateData = { full_name, user_id, email, user_type };

  pool.query('UPDATE users SET ? WHERE id = ?', [updateData, id], (error) => {
    if (error) {
      const message = error.code === 'ER_DUP_ENTRY'
        ? 'User ID or Email already exists'
        : 'Failed to update user';
      return res.status(500).json({ error: message });
    }
    res.json({ success: 'User updated successfully' });
  });
});

// Change user password (no confirmPassword)
router.post('/usermanagement/password/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) {
      console.error('Password hash error:', err);
      return res.status(500).json({ error: 'Error hashing password' });
    }

    pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, id],
      (error) => {
        if (error) return res.status(500).json({ error: 'Failed to change password' });
        res.json({ success: 'Password changed successfully' });
      }
    );
  });
});

// Delete user
router.post('/usermanagement/delete/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  pool.query('DELETE FROM users WHERE id = ?', [id], (error) => {
    if (error) return res.status(500).json({ error: 'Failed to delete user' });
    res.json({ success: 'User deleted successfully' });
  });
});

module.exports = router;
