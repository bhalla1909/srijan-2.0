const express = require('express');
const router = express.Router();
const pool = require('./pool');
const upload = require('./multer');
const path = require('path');
const fs = require('fs').promises;

// DB query helper
const query = (sql, values = []) => {
    return new Promise((resolve, reject) => {
        pool.query(sql, values, (err, results) => {
            if (err) return reject(err);
            resolve(results);
        });
    });
};

// GET: Event Page
router.get('/event_page', async (req, res) => {
    try {
        const events = await query('SELECT * FROM events ORDER BY event_date DESC');
        res.render('event', {
            title: 'Events Management',
            events,
            success: req.query.success,
            error: req.query.error,
            eventId: null
        });
    } catch (error) {
        console.error('Database error:', error);
        res.render('event', {
            title: 'Events Management',
            events: [],
            success: null,
            error: 'Failed to load events',
            eventId: null
        });
    }
});

// GET: Single Event for Editing
router.get('/event/:id', async (req, res) => {
    try {
        const [event] = await query('SELECT * FROM events WHERE id = ?', [req.params.id]);
        const allEvents = await query('SELECT * FROM events ORDER BY event_date DESC');

        if (!event || event.length === 0) {
            return res.redirect('/event/event_page?error=Event not found');
        }

        res.render('event', {
            title: 'Edit Event',
            events: allEvents,
            eventData: event[0],
            eventId: req.params.id,
            success: req.query.success,
            error: req.query.error
        });
    } catch (error) {
        console.error('Error:', error);
        res.redirect('/event/event_page?error=Failed to load event for editing');
    }
});

// POST: Create New Event
router.post('/events', upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'videos', maxCount: 2 }
]), async (req, res) => {
    try {
        console.log('Request body:', req.body);
        console.log('Request files:', req.files);

        const requiredFields = ['club_name', 'event_name', 'faculty_coordinator', 'club_president', 'members_count', 'event_date', 'club_description', 'activities_description'];
        const missingFields = requiredFields.filter(field => !req.body[field]);

        if (missingFields.length > 0) {
            return res.redirect('/event/event_page?error=' + encodeURIComponent(`Missing required fields: ${missingFields.join(', ')}`));
        }

        const images = (req.files['picture'] || []).map(file => ({
            path: `/uploads/images/${file.filename}`,
            filename: file.filename,
            originalname: file.originalname,
            size: file.size,
            mimetype: file.mimetype
        }));

        const videos = (req.files['video'] || []).map(file => ({
            path: `/uploads/videos/${file.filename}`,
            filename: file.filename,
            originalname: file.originalname,
            size: file.size,
            mimetype: file.mimetype
        }));

        const result = await query(
            `INSERT INTO events 
            (club_name, event_name, faculty_coordinator, club_president, members_count, event_date, 
             club_description, activities_description, images, videos, created_at, updated_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                req.body.club_name,
                req.body.event_name,
                req.body.faculty_coordinator,
                req.body.club_president,
                req.body.members_count,
                req.body.event_date,
                req.body.club_description,
                req.body.activities_description,
                JSON.stringify(images),
                JSON.stringify(videos)
            ]
        );

        console.log('Insert result:', result);
        res.redirect('/event/event_page?success=Event created successfully');
    } catch (error) {
        console.error('Error creating event:', error);

        if (req.files) {
            const cleanup = [];
            for (const field in req.files) {
                for (const file of req.files[field]) {
                    const dir = file.mimetype.startsWith('video/') ? 'videos' : 'images';
                    const filePath = path.join(__dirname, '../public/uploads', dir, file.filename);
                    cleanup.push(fs.unlink(filePath).catch(e => console.error('Error deleting file:', e)));
                }
            }
            await Promise.all(cleanup);
        }

        const errorMessage = error.message.includes('JSON') 
            ? 'Invalid file upload. Please check file types and try again.'
            : error.message;

        res.redirect('/event/event_page?error=' + encodeURIComponent(errorMessage));
    }
});

// PUT: Update Event
router.put('/events/:id', upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'videos', maxCount: 2 }
]), async (req, res) => {
    try {
        console.log('Update request body:', req.body);
        console.log('Update request files:', req.files);

        const [existingEvent] = await query('SELECT images, videos FROM events WHERE id = ?', [req.params.id]);
        if (!existingEvent || existingEvent.length === 0) {
            return res.status(404).json({ error: "Event not found" });
        }

        let images = JSON.parse(existingEvent[0].images || '[]');
        let videos = JSON.parse(existingEvent[0].videos || '[]');

        if (req.files) {
            if (req.files['picture']) {
                images = [
                    ...images,
                    ...req.files['picture'].map(file => ({
                        path: `/uploads/images/${file.filename}`,
                        filename: file.filename,
                        originalname: file.originalname,
                        size: file.size,
                        mimetype: file.mimetype
                    }))
                ].slice(0, 5);
            }

            if (req.files['video']) {
                videos = [
                    ...videos,
                    ...req.files['video'].map(file => ({
                        path: `/uploads/videos/${file.filename}`,
                        filename: file.filename,
                        originalname: file.originalname,
                        size: file.size,
                        mimetype: file.mimetype
                    }))
                ].slice(0, 2);
            }
        }

        const result = await query(
            `UPDATE events SET
                club_name = ?,
                event_name = ?,
                faculty_coordinator = ?,
                club_president = ?,
                members_count = ?,
                event_date = ?,
                club_description = ?,
                activities_description = ?,
                images = ?,
                videos = ?,
                updated_at = NOW()
            WHERE id = ?`,
            [
                req.body.club_name,
                req.body.event_name,
                req.body.faculty_coordinator,
                req.body.club_president,
                req.body.members_count,
                req.body.event_date,
                req.body.club_description,
                req.body.activities_description,
                JSON.stringify(images),
                JSON.stringify(videos),
                req.params.id
            ]
        );

        console.log('Update result:', result);
        res.json({ success: true, message: 'Event updated successfully' });
    } catch (error) {
        console.error('Error updating event:', error);

        if (req.files) {
            const cleanup = [];
            for (const field in req.files) {
                for (const file of req.files[field]) {
                    const dir = file.mimetype.startsWith('video/') ? 'videos' : 'images';
                    const filePath = path.join(__dirname, '../public/uploads', dir, file.filename);
                    cleanup.push(fs.unlink(filePath).catch(e => console.error('Error deleting file:', e)));
                }
            }
            await Promise.all(cleanup);
        }

        res.status(500).json({ error: 'Failed to update event: ' + error.message });
    }
});

// DELETE: Event
// DELETE: Event
router.delete('/events/:id', async (req, res) => {
    try {
        // Use destructuring to get the first row directly
        const [event] = await query('SELECT images, videos FROM events WHERE id = ?', [req.params.id]);
        
        if (!event) {
            return res.status(404).json({ error: "Event not found" });
        }

        // Parse the media files (handle cases where fields might be null)
        const images = event.images ? JSON.parse(event.images) : [];
        const videos = event.videos ? JSON.parse(event.videos) : [];

        const fileDeletions = [];

        // Delete image files
        for (const img of images) {
            try {
                const filePath = path.join(__dirname, '../public', img.path);
                await fs.unlink(filePath).catch(err => 
                    console.error(`Failed to delete image ${img.filename}:`, err.message)
                );
            } catch (err) {
                console.error(`Error deleting image ${img.filename}:`, err);
            }
        }

        // Delete video files
        for (const vid of videos) {
            try {
                const filePath = path.join(__dirname, '../public', vid.path);
                await fs.unlink(filePath).catch(err => 
                    console.error(`Failed to delete video ${vid.filename}:`, err.message)
                );
            } catch (err) {
                console.error(`Error deleting video ${vid.filename}:`, err);
            }
        }

        // Delete the database record
        await query('DELETE FROM events WHERE id = ?', [req.params.id]);

        res.json({ 
            success: true,
            message: 'Event and associated files deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ 
            error: 'Failed to delete event',
            details: error.message
        });
    }
});

module.exports = router;