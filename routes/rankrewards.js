var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/rankrewards', function(req, res, next) {
  res.render('rankrewards', { title: 'Express' });
});

module.exports = router;