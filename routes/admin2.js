const express = require('express');
const router = express.Router();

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

/* GET faculty dashboard */
router.get('/dashboard', requireFaculty, (req, res) => {
  res.render('facultydashboard', {
    title: 'Faculty Dashboard',
    user: req.session.user // Pass user data to template
  });
});

module.exports = router;