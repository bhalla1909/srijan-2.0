const express = require('express');
const router = express.Router();

// Admin middleware
function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login?error=Please login first');
  }
  if (req.session.user.type.toLowerCase() !== 'admin') {
    return res.redirect('/auth/login?error=Admin access required');
  }
  next();
}

// Updated dashboard route - now points to dashboard.ejs (not admin/dashboard.ejs)
router.get('/dashboard', requireAdmin, (req, res) => {
  res.render('dashboard', {  // Changed from 'admin/dashboard' to just 'dashboard'
    title: 'Admin Dashboard',
    user: req.session.user,
    isAdmin: true  // Optional: Add admin-specific flag
  });
});


module.exports = router;