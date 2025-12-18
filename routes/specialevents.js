var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/special_events', function(req, res, next) {
  res.render('specialevents', { title: 'Express' });
});

module.exports = router;