// const express = require('express');
// const router = express.Router();
// const pool = require('./pool');
// const upload = require('./multer');
// const path = require('path');
// const fs = require('fs').promises;

// // GET editor page
// router.get('/editor_page', (req, res) => {
//   pool.query('SELECT * FROM editors ORDER BY created_at DESC', (err, result) => {
//     if (err) {
//       console.error('Error loading editor page:', err);
//       return res.render('editor', {
//         title: 'Editor Dashboard',
//         editors: [],
//         error: 'Failed to load editor data'
//       });
//     }

//     res.render('editor', {
//       title: 'Editor Dashboard',
//       editors: result,
//       success: req.query.success,
//       error: req.query.error
//     });
//   });
// });

// // POST editor form submission
// router.post('/submit_editor', upload.single('picture'), (req, res) => {
//   const { editorid, editorname, role, description } = req.body;
//   const picture = req.file ? req.file.filename : null;

//   // Validate required fields
//   if (!editorid || !editorname || !role || !description) {
//     // Clean up uploaded file if validation fails
//     if (req.file) {
//       fs.unlink(req.file.path).catch(console.error);
//     }
//     return res.redirect('/editor/editor_page?error=All fields are required');
//   }

//   // Check if editor ID already exists
//   pool.query('SELECT * FROM editors WHERE editorid = ?', [editorid], (err, result) => {
//     if (err) {
//       console.error('Error checking editor ID:', err);
//       return res.redirect('/editor/editor_page?error=Failed to check editor ID');
//     }

//     if (result.length > 0) {
//       if (req.file) {
//         fs.unlink(req.file.path).catch(console.error);
//       }
//       return res.redirect('/editor/editor_page?error=Editor ID already exists');
//     }

//     // Insert into database
//     const query = `
//       INSERT INTO editors (editorid, editorname, role, description, picture, created_at)
//       VALUES (?, ?, ?, ?, ?, NOW())
//     `;

//     pool.query(query, [editorid, editorname, role, description, picture], (err) => {
//       if (err) {
//         console.error('Error inserting editor:', err);
//         if (req.file) {
//           fs.unlink(req.file.path).catch(console.error);
//         }
//         return res.redirect('/editor/editor_page?error=Failed to add editor');
//       }

//       res.redirect('/editor/editor_page?success=Editor added successfully');
//     });
//   });
// });

// // GET all editors (API endpoint)
// router.get('/api/editors', (req, res) => {
//   pool.query('SELECT editorid, editorname, role, description, picture, created_at FROM editors ORDER BY created_at DESC', (err, result) => {
//     if (err) {
//       console.error('Error fetching editors:', err);
//       return res.status(500).json({ success: false, message: 'Failed to fetch editors' });
//     }
//     res.json({ success: true, data: result });
//   });
// });

// // DELETE editor
// router.delete('/editor/:id', (req, res) => {
//   const editorId = req.params.id;

//   // First get the editor to delete associated picture
//   pool.query('SELECT picture FROM editors WHERE editorid = ?', [editorId], (err, result) => {
//     if (err) {
//       console.error('Error fetching editor picture:', err);
//       return res.status(500).json({ success: false, message: 'Failed to fetch editor data' });
//     }

//     if (result.length > 0 && result[0].picture) {
//       const filePath = path.join(__dirname, '../public/uploads/editors', result[0].picture);
//       fs.unlink(filePath).catch(console.error);
//     }

//     // Delete from database
//     pool.query('DELETE FROM editors WHERE editorid = ?', [editorId], (err) => {
//       if (err) {
//         console.error('Error deleting editor:', err);
//         return res.status(500).json({ success: false, message: 'Failed to delete editor' });
//       }

//       res.json({ success: true, message: 'Editor deleted successfully' });
//     });
//   });
// });

// module.exports = router;

const express = require('express');
const router = express.Router();
const pool = require('./pool');
const upload = require('./multer');
const path = require('path');
const fs = require('fs').promises;

// GET editor page
router.get('/editor_page', (req, res) => {
  pool.query('SELECT * FROM editors ORDER BY created_at DESC', (err, result) => {
    if (err) {
      console.error('Error loading editor page:', err);
      return res.render('editor', {
        title: 'Editor Dashboard',
        editors: [],
        error: 'Failed to load editor data'
      });
    }

    res.render('editor', {
      title: 'Editor Dashboard',
      editors: result,
      success: req.query.success,
      error: req.query.error
    });
  });
});

// POST editor form submission
router.post('/submit_editor', upload.single('picture'), (req, res) => {
  const { editorid, editorname, role, description } = req.body;
  const picture = req.file ? req.file.filename : null;

  if (!editorid || !editorname || !role || !description) {
    if (req.file) {
      fs.unlink(req.file.path).catch(console.error);
    }
    return res.redirect('/editor/editor_page?error=All fields are required');
  }

  pool.query('SELECT * FROM editors WHERE editorid = ?', [editorid], (err, result) => {
    if (err) {
      console.error('Error checking editor ID:', err);
      if (req.file) {
        fs.unlink(req.file.path).catch(console.error);
      }
      return res.redirect('/editor/editor_page?error=Failed to check editor ID');
    }

    if (result.length > 0) {
      if (req.file) {
        fs.unlink(req.file.path).catch(console.error);
      }
      return res.redirect('/editor/editor_page?error=Editor ID already exists');
    }

    const query = `
      INSERT INTO editors (editorid, editorname, role, description, picture, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;

    pool.query(query, [editorid, editorname, role, description, picture], (err) => {
      if (err) {
        console.error('Error inserting editor:', err);
        if (req.file) {
          fs.unlink(req.file.path).catch(console.error);
        }
        return res.redirect('/editor/editor_page?error=Failed to add editor');
      }

      res.redirect('/editor/editor_page?success=Editor added successfully');
    });
  });
});

// DELETE editor
router.delete('/editor/:id', (req, res) => {
  const editorId = req.params.id;

  pool.query('SELECT picture FROM editors WHERE editorid = ?', [editorId], (err, result) => {
    if (err) {
      console.error('Error fetching editor picture:', err);
      return res.status(500).json({ success: false, message: 'Failed to fetch editor data' });
    }

    if (result.length > 0 && result[0].picture) {
      const filePath = path.join(__dirname, '../public/uploads/images', result[0].picture);
      fs.unlink(filePath).catch(console.error);
    }

    pool.query('DELETE FROM editors WHERE editorid = ?', [editorId], (err) => {
      if (err) {
        console.error('Error deleting editor:', err);
        return res.status(500).json({ success: false, message: 'Failed to delete editor' });
      }

      res.json({ success: true, message: 'Editor deleted successfully' });
    });
  });
});

module.exports = router;
