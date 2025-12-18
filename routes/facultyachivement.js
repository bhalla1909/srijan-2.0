var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/facultyachivement', function(req, res, next) {
  res.render('facultyachivement', { title: 'Express' });
});

module.exports = router;