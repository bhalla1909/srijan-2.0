const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const session = require('express-session');
const methodOverride = require('method-override');



const indexRouter = require('./routes/index');
const usersRouter = require('./routes/users');
const adminRouter = require('./routes/admin');
const eventRouter = require('./routes/event');
const confRouter = require('./routes/conferences');
const editorRouter = require('./routes/editor');
const culturalRouter = require('./routes/culturalfest');
const placementRouter = require('./routes/placement');
const authRouter = require('./routes/auth');
const facultyRouter = require('./routes/admin2');
const magazineRouter = require('./routes/magazine');
const pd_emlRouter = require('./routes/pd_eml');
const rankrewardsRouter = require('./routes/rankrewards');
const facultyachivementRouter=require('./routes/facultyachivement');
const usermanagementRouter = require('./routes/usermanagement');
const facultyportalRouter = require('./routes/facultyportal');

const app = express();

/* ---------- basic setup ---------- */
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

/* ---------- Session Configuration (MUST come before routes) ---------- */
app.use(session({
  secret: 'your-secret-key-change-this-to-something-random', // Change this!
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true if using HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// In your Express app configuration
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));



/* ---------- diagnostic: log every request ---------- */
app.use((req, _res, next) => {
  console.log('REQ →', req.method, req.url);
  next();
});

app.use(methodOverride('_method', { 
    methods: ['POST', 'GET'] // Allow both POST and GET requests to be overridden
}));

/* ---------- routes ---------- */
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/admin', adminRouter);
app.use('/event', eventRouter);
app.use('/conferences', confRouter);
app.use('/editor', editorRouter);
app.use('/culturalfest', culturalRouter);
app.use('/placement', placementRouter);
app.use('/auth', authRouter);
app.use('/faculty', facultyRouter);
app.use('/magazine', magazineRouter);
app.use('/pd_eml', pd_emlRouter);
app.use('/rankrewards',rankrewardsRouter);
app.use('/facultyachivement',facultyachivementRouter);
app.use('/usermanagement', usermanagementRouter);
app.use('/facultyportal', facultyportalRouter); 
/* ---------- list all registered GET paths ---------- */
app._router.stack
  .filter(l => l.route)
  .forEach(l => {
    const path = l.route.path;
    const method = Object.keys(l.route.methods).join(',').toUpperCase();
    console.log('ROUTE', method.padEnd(6), path);
  });

/* ---------- 404 handler (keep LAST) ---------- */
app.use((req, _res, next) => {
  next(createError(404));
});

/* ---------- error renderer ---------- */
app.use((err, req, res, _next) => {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(err.status || 500);
  res.render('error');
});



module.exports = app;