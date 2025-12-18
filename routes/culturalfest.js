const express = require('express');
const router = express.Router();
const pool = require('./pool'); // This uses regular mysql.createPool()
const upload = require('./multer');
const path = require('path');
const fs = require('fs');

// GET cultural fest page
router.get('/culturalfest_page', (req, res) => {
  const success = req.query.success || null;
  const error = req.query.error || null;

  pool.getConnection((err, connection) => {
    if (err) {
      console.error('Connection error:', err);
      return res.render('culturalfest', {
        title: 'Cultural Fest Management',
        culturalfests: [],
        success,
        error: 'Failed to load cultural fests',
      });
    }

    connection.query('SELECT * FROM culturalfests ORDER BY date DESC', (err, results) => {
      connection.release();

      if (err) {
        console.error('Query error:', err);
        return res.render('culturalfest', {
          title: 'Cultural Fest Management',
          culturalfests: [],
          success,
          error: 'Failed to load cultural fests',
        });
      }

      res.render('culturalfest', {
        title: 'Cultural Fest Management',
        culturalfests: results,
        success,
        error,
      });
    });
  });
});

// POST submit cultural fest
router.post('/submit_culturalfest', upload.single('picture'), (req, res) => {
  const { id, eventname, club_name, date, description } = req.body;
  const picture = req.file ? req.file.filename : null;

  if (!id || !eventname || !club_name || !date || !description) {
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    return res.redirect('/culturalfest/culturalfest_page?error=All fields are required');
  }

  pool.getConnection((err, connection) => {
    if (err) {
      console.error('Connection error:', err);
      return res.redirect('/culturalfest/culturalfest_page?error=Database connection failed');
    }

    connection.query('SELECT id FROM culturalfests WHERE id = ?', [id], (err, existing) => {
      if (err) {
        connection.release();
        console.error('Select error:', err);
        return res.redirect('/culturalfest/culturalfest_page?error=Query failed');
      }

      if (existing.length > 0) {
        connection.release();
        if (req.file) {
          fs.unlink(req.file.path, () => {});
        }
        return res.redirect('/culturalfest/culturalfest_page?error=Event ID already exists');
      }

      const created_at = new Date();

      connection.query(
        'INSERT INTO culturalfests (id, eventname, club_name, date, description, picture, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, eventname, club_name, date, description, picture, created_at],
        (err) => {
          connection.release();

          if (err) {
            console.error('Insert error:', err);
            if (req.file) {
              fs.unlink(req.file.path, () => {});
            }
            return res.redirect('/culturalfest/culturalfest_page?error=Failed to add cultural fest');
          }

          res.redirect('/culturalfest/culturalfest_page?success=Cultural fest added successfully');
        }
      );
    });
  });
});

// DELETE cultural fest
router.delete('/delete_culturalfest/:id', (req, res) => {
  const festId = req.params.id;

  pool.getConnection((err, connection) => {
    if (err) {
      console.error('Connection error:', err);
      return res.status(500).json({ success: false, message: 'Database connection failed' });
    }

    connection.query('SELECT picture FROM culturalfests WHERE id = ?', [festId], (err, rows) => {
      if (err) {
        connection.release();
        console.error('Select picture error:', err);
        return res.status(500).json({ success: false, message: 'Failed to find fest' });
      }

      if (rows.length > 0 && rows[0].picture) {
        const filePath = path.join(__dirname, '../public/uploads/culturalfests', rows[0].picture);
        fs.unlink(filePath, (err) => {
          if (err) console.error('Failed to delete image:', err);
        });
      }

      connection.query('DELETE FROM culturalfests WHERE id = ?', [festId], (err) => {
        connection.release();

        if (err) {
          console.error('Delete error:', err);
          return res.status(500).json({ success: false, message: 'Failed to delete fest' });
        }

        res.json({ success: true, message: 'Cultural fest deleted successfully' });
      });
    });
  });
});

module.exports = router;
