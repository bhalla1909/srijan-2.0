const express = require('express');
const router = express.Router();
const pool = require('./pool.js');
const upload = require('./multer');
const path = require('path');
const fs = require('fs').promises;

router.get('/conferences_page', (req, res) => {
  res.render('conferences', {
    title: 'Add College Event',
    success: req.query.success,
    error: req.query.error
  });
});

// Helper function to handle async queries
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, results) => {
      if (err) reject(err);
      else resolve(results);
    });
  });
}

// GET conference page
router.get('/conferences_page', async (req, res) => {
  try {
    // Fetch conferences and images from the database
    const conferences = await queryAsync('SELECT * FROM conferences');
    const conferenceImages = await queryAsync('SELECT * FROM conference_images');

    // Combine conferences and their images
    const conferencesWithImages = conferences.map(conf => {
      const images = conferenceImages
        .filter(img => img.conference_id === conf.id)
        .map(img => img.image_path);
      return {
        ...conf,
        images: [conf.picture, ...images].filter(Boolean)
      };
    });

    // Render the page with conference data
    res.render('conferences_page', {
      title: 'Conference Management',
      conferences: conferencesWithImages,
      success: req.query.success,
      error: req.query.error
    });

  } catch (error) {
    console.error('Error loading conferences:', error);
    res.status(500).render('conferences_page', {
      title: 'Conference Management',
      conferences: [],
      error: 'Failed to load conferences'
    });
  }
});

// POST form submission
router.post('/submit', upload.array('conferenceImages', 5), async (req, res) => {
  try {
    const { conferenceId, conferenceLevel, conferenceTitle, presenterName, conferenceDate, conferenceDescription } = req.body;

    // Validate required fields
    if (!conferenceId || !conferenceLevel || !conferenceTitle || !presenterName || !conferenceDate || !conferenceDescription) {
      if (req.files?.length) {
        await Promise.all(req.files.map(file => fs.unlink(file.path))); // Cleanup uploaded files
      }
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Process images
    const imagePaths = req.files?.map(file => file.filename) || [];
    const mainImage = imagePaths[0] || null;

    // Insert conference into the database
    await queryAsync(
      'INSERT INTO conferences (id, level, title, presenter_name, description, date, picture) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [conferenceId, conferenceLevel, conferenceTitle, presenterName, conferenceDescription, conferenceDate, mainImage]
    );

    // Insert additional images for the conference
    if (imagePaths.length > 1) {
      await queryAsync(
        'INSERT INTO conference_images (conference_id, image_path) VALUES ?',
        [imagePaths.slice(1).map(path => [conferenceId, path])]
      );
    }

    // Respond with success message and redirect URL
    res.json({
      success: true,
      message: 'Conference added successfully',
      redirect: '/conferences/conferences_page?success=Conference added successfully'
    });

  } catch (error) {
    console.error('Submission error:', error);

    // Cleanup uploaded files on error
    if (req.files?.length) {
      await Promise.all(req.files.map(file => fs.unlink(file.path)));
    }

    res.status(500).json({
      success: false,
      message: error.sqlMessage || 'Failed to add conference'
    });
  }
});

// GET all conferences as JSON (API)
router.get('/api/all', (req, res) => {
  pool.query('SELECT * FROM conferences', (err, results) => {
    if (err) {
      console.error('Error fetching conferences:', err);
      return res.status(500).json({ success: false, message: 'Database error' });
    }

    res.json({ success: true, data: results });
  });
});

// DELETE: Delete a conference by ID
router.delete('/api/:id', (req, res) => {
  const conferenceId = req.params.id;

  pool.query('DELETE FROM conferences WHERE id = ?', [conferenceId], (err, result) => {
    if (err) {
      console.error('Delete error:', err);
      return res.status(500).json({ success: false, message: 'Failed to delete conference' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Conference not found' });
    }

    res.json({ success: true, message: 'Conference deleted successfully' });
  });
});


module.exports = router;
