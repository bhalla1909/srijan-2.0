const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

// Faculty access middleware
function requireFaculty(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login?error=Please login first');
  }
  if (req.session.user.type.toLowerCase() !== 'faculty') {
    return res.status(403).render('error', { 
      message: 'Faculty access required' 
    });
  }
  next();
}

// Login Page
router.get('/login', (req, res) => {
  res.render('login', {
    title: 'Login Page',
    success: req.query.success,
    error: req.query.error
  });
});

// Login Handler (callback version)
router.post('/login', (req, res) => {
  const { userId, password, userType } = req.body;

  pool.query(
    'SELECT * FROM users WHERE user_id = ? AND user_type = ?',
    [userId, userType],
    async (error, results) => {
      if (error) {
        console.error('Database error:', error);
        return res.status(500).json({ 
          success: false, 
          message: 'Database error' 
        });
      }

      if (results.length === 0) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid credentials' 
        });
      }

      const user = results[0];
      
      try {
        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
          return res.status(401).json({ 
            success: false, 
            message: 'Invalid credentials' 
          });
        }

        // Set session data
        req.session.user = {
          id: user.user_id,
          type: user.user_type,
          name: user.full_name
        };

        res.json({ 
          success: true,
          redirectUrl: user.user_type.toLowerCase() === 'admin' 
            ? '/admin/dashboard' 
            : '/faculty/dashboard' // Redirect to faculty dashboard
        });

      } catch (err) {
        console.error('Password comparison error:', err);
        res.status(500).json({ 
          success: false, 
          message: 'Server error' 
        });
      }
    }
  );
});

// Registration Handler (callback version)
router.post('/register', (req, res) => {
  const { userId, password, userType, fullName, email } = req.body;

  bcrypt.hash(password, 10, (hashError, hashedPassword) => {
    if (hashError) {
      console.error('Hashing error:', hashError);
      return res.status(500).json({ 
        success: false, 
        message: 'Password hashing failed' 
      });
    }

    pool.query(
      `INSERT INTO users 
       (user_id, password, user_type, full_name, email)
       VALUES (?, ?, ?, ?, ?)`,

      [userId, hashedPassword, userType, fullName, email],
      (error) => {
        if (error) {
          console.error('Registration error:', error);
          
          if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ 
              success: false, 
              message: 'User ID already exists' 
            });
          }
          
          return res.status(500).json({ 
            success: false, 
            message: 'Registration failed' 
          });
        }

        res.json({ 
          success: true, 
          message: 'Registration successful' 
        });
      }
    );
  });
});

// Password Reset Handler (callback version)
router.post('/reset-password', (req, res) => {
  const { userId, newPassword } = req.body;

  bcrypt.hash(newPassword, 10, (hashError, hashedPassword) => {
    if (hashError) {
      console.error('Hashing error:', hashError);
      return res.status(500).json({ 
        success: false, 
        message: 'Password hashing failed' 
      });
    }

    pool.query(
      'UPDATE users SET password = ? WHERE user_id = ?',
      [hashedPassword, userId],
      (error, result) => {
        if (error) {
          console.error('Password reset error:', error);
          return res.status(500).json({ 
            success: false, 
            message: 'Password reset failed' 
          });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({ 
            success: false, 
            message: 'User not found' 
          });
        }

        res.json({ 
          success: true, 
          message: 'Password reset successful' 
        });
      }
    );
  });
});

// Logout Handler
router.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Logout error:', err);
      return res.redirect('/?error=LogoutFailed');
    }
    res.redirect('/auth/login?success=LoggedOut');
  });
});

// Faculty Dashboard Route
router.get('/faculty/dashboard', requireFaculty, (req, res) => {
  res.render('facultydashboard', {
    title: 'Faculty Dashboard',
    user: req.session.user // Pass user data to template
  });
});

module.exports = router;
