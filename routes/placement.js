const express = require('express');
const router = express.Router();
const pool = require('./pool');
const upload = require('./multer');
const path = require('path');
const fs = require('fs').promises;

// Helper function to handle database errors
const handleDbError = (error, res, message) => {
  console.error('Database error:', error);
  return res.status(500).json({ 
    success: false, 
    message: message || 'Database operation failed' 
  });
};

// Helper function to safely delete files
const safeDeleteFile = async (filePath) => {
  try {
    await fs.access(filePath); // Check if file exists
    await fs.unlink(filePath); // Delete if exists
  } catch (err) {
    if (err.code !== 'ENOENT') { // Ignore "file not found" errors
      console.error('Error deleting file:', err);
    }
  }
};

// GET placement page
router.get('/placement_page', async (req, res) => {
  try {
    pool.query('SELECT * FROM placements ORDER BY date DESC', (error, placements) => {
      if (error) {
        console.error('Error fetching placements:', error);
        return res.render('placement', {
          title: 'Placement Management',
          placements: [],
          error: 'Failed to load placements',
          success: null
        });
      }

      res.render('placement', {
        title: 'Placement Management',
        placements: placements || [],
        success: req.query.success || null,
        error: req.query.error || null
      });
    });
  } catch (err) {
    console.error('Server error:', err);
    res.render('placement', {
      title: 'Placement Management',
      placements: [],
      error: 'Server error loading placements',
      success: null
    });
  }
});

// POST placement submission (updated with debug logs & JSON response)
router.post('/submit_placement', upload.single('picture'), async (req, res) => {
  console.log('Form submission received');
  console.log('Request body:', req.body);
  console.log('Uploaded file:', req.file);

  const { id, company_name, company_type, date, description } = req.body;
  const picture = req.file ? req.file.filename : null;

  // Validate required fields
  if (!id || !company_name || !company_type || !date || !description) {
    console.log('Validation failed - missing fields');
    if (req.file) {
      await safeDeleteFile(req.file.path).catch(console.error);
    }
    return res.status(400).json({ 
      success: false, 
      error: 'All fields are required' 
    });
  }

  try {
    // Check if placement ID exists
    pool.query('SELECT id FROM placements WHERE id = ?', [id], async (error, results) => {
      if (error) {
        console.error('Database error during ID check:', error);
        if (req.file) await safeDeleteFile(req.file.path).catch(console.error);
        return res.status(500).json({ 
          success: false, 
          error: 'Database validation error' 
        });
      }

      if (results.length > 0) {
        console.log('Placement ID already exists');
        if (req.file) await safeDeleteFile(req.file.path).catch(console.error);
        return res.status(400).json({ 
          success: false, 
          error: 'Placement ID already exists' 
        });
      }

      // Insert new placement
      pool.query(
        'INSERT INTO placements (id, company_name, company_type, date, description, picture, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [id, company_name, company_type, date, description, picture],
        (error) => {
          if (error) {
            console.error('Database error during insertion:', error);
            if (req.file) safeDeleteFile(req.file.path).catch(console.error);
            return res.status(500).json({ 
              success: false, 
              error: 'Failed to add placement',
              dbError: error.message 
            });
          }

          console.log('Placement successfully added to database');
          res.json({ 
            success: true, 
            message: 'Placement added successfully',
            placementId: id
          });
        }
      );
    });
  } catch (err) {
    console.error('Unexpected server error:', err);
    if (req.file) await safeDeleteFile(req.file.path).catch(console.error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error during submission' 
    });
  }
});

// UPDATE placement
router.post('/update_placement', upload.single('picture'), async (req, res) => {
  const { edit_id, company_name, company_type, date, description } = req.body;
  const picture = req.file ? req.file.filename : null;

  try {
    pool.query('SELECT picture FROM placements WHERE id = ?', [edit_id], async (error, results) => {
      if (error) {
        if (req.file) await safeDeleteFile(req.file.path);
        return handleDbError(error, res, 'Database error fetching placement');
      }

      if (results.length === 0) {
        if (req.file) await safeDeleteFile(req.file.path);
        return res.json({ success: false, error: 'Placement not found' });
      }

      let pictureToUse = results[0].picture;

      if (picture) {
        if (results[0].picture) {
          const oldPath = path.join(__dirname, '../public/uploads/placements', results[0].picture);
          await safeDeleteFile(oldPath);
        }
        pictureToUse = picture;
      }

      pool.query(
        'UPDATE placements SET company_name = ?, company_type = ?, date = ?, description = ?, picture = ? WHERE id = ?',
        [company_name, company_type, date, description, pictureToUse, edit_id],
        (error) => {
          if (error) {
            if (req.file) safeDeleteFile(req.file.path).catch(console.error);
            return handleDbError(error, res, 'Failed to update placement');
          }
          res.json({ success: true, message: 'Placement updated successfully' });
        }
      );
    });
  } catch (err) {
    console.error('Error updating placement:', err);
    if (req.file) await safeDeleteFile(req.file.path);
    res.json({ success: false, error: 'Failed to update placement' });
  }
});

// DELETE placement
router.delete('/delete_placement/:id', async (req, res) => {
  const placementId = req.params.id;

  try {
    pool.query('SELECT picture FROM placements WHERE id = ?', [placementId], async (error, results) => {
      if (error) {
        return handleDbError(error, res, 'Failed to find placement for deletion');
      }

      if (results.length === 0) {
        return res.json({ 
          success: false, 
          message: 'Placement not found' 
        });
      }

      if (results[0].picture) {
        const filePath = path.join(__dirname, '../public/uploads/placements', results[0].picture);
        await safeDeleteFile(filePath);
      }

      pool.query('DELETE FROM placements WHERE id = ?', [placementId], (error) => {
        if (error) {
          return handleDbError(error, res, 'Failed to delete placement');
        }

        res.json({ 
          success: true, 
          message: 'Placement deleted successfully' 
        });
      });
    });
  } catch (err) {
    console.error('Server error during deletion:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during deletion' 
    });
  }
});

module.exports = router;
