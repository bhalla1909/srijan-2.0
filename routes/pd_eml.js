var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/pd_eml', function(req, res, next) {
  res.render('pd_eml', { title: 'Express' });
});

module.exports = router;