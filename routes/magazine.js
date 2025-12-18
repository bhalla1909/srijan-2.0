const express = require('express');
const router = express.Router();
const pool = require('./pool');

// Helper to parse JSON safely
function parseJSONField(field) {
  try {
    return field ? JSON.parse(field) : [];
  } catch (e) {
    return [];
  }
}

// Fetch table data with optional ORDER BY
async function fetchTableData(tableName, columns, orderBy = 'date') {
  return new Promise((resolve) => {
    pool.getConnection((err, connection) => {
      if (err) {
        console.error(`Connection error for ${tableName}:`, err);
        return resolve([]);
      }

      const columnString = columns.join(', ');
      const query = `SELECT ${columnString} FROM ${tableName} ORDER BY ${orderBy} DESC`;

      connection.query(query, (error, results) => {
        connection.release();

        if (error) {
          console.error(`Query error for ${tableName}:`, error);
          return resolve([]);
        }

        if (tableName === 'events') {
          results = results.map(event => ({
            ...event,
            pictures: parseJSONField(event.pictures),
            videos: parseJSONField(event.videos)
          }));
        }

        resolve(results);
      });
    });
  });
}

router.get('/magazine', async (req, res) => {
  try {
    const tableSchemas = {
      events: [
        'id',
        'club_name',
        'event_name AS eventname',
        'faculty_coordinator',
        'club_president AS president',
        'members_count',
        'event_date AS date',
        'club_description AS clubdescription',
        'activities_description AS activities',
        'images AS pictures',
        'videos'
      ],
      editors: ['id', 'editorid', 'editorname', 'role', 'description', 'picture', 'created_at'],
      conferences: ['id', 'level', 'title', 'presenter_name', 'description', 'date', 'picture'],
      culturalfests: ['id', 'eventname', 'club_name', 'date', 'description', 'picture', 'created_at'],
      edc_cell: ['id', 'title', 'description', 'date', 'picture'],
      faculty_achivements: ['id', 'faculty_name', 'reward_name', 'awarding_agencyname', 'description', 'date', 'picture'],
      faculty_publication: ['id', 'title_ofpaper', 'author_name', 'department', 'journal_name', 'publication_year', 'description'],
      industrial_visits: ['id', 'companyname', 'location', 'visitdate', 'description', 'student_participants', 'faculty_in_charge', 'picture', 'created_at'],
      pd_eml: ['id', 'title', 'description', 'date', 'picture'],
      placements: ['id', 'company_name', 'student_name', 'department', 'academic_year', 'ctc', 'description', 'date', 'picture'],
      ranks_rewards: ['id', 'student_name', 'department', 'achievement', 'description', 'date', 'picture'],
      specialevent: ['specialeventid', 'specialeventname', 'date', 'picture'],
      sports: ['id', 'eventname', 'sport_type', 'winner_team', 'runner_up_team', 'best_player', 'event_date AS date', 'description', 'picture', 'created_at']
    };

    const [
      events,
      editors,
      conferences,
      culturalfests,
      edc_cell,
      faculty_achivements,
      faculty_publication,
      industrial_visits,
      pd_eml,
      placements,
      ranks_rewards,
      specialevent,
      sports
    ] = await Promise.all([
      fetchTableData('events', tableSchemas.events, 'date'),
      fetchTableData('editors', tableSchemas.editors, 'created_at'),
      fetchTableData('conferences', tableSchemas.conferences, 'date'),
      fetchTableData('culturalfests', tableSchemas.culturalfests, 'date'),
      fetchTableData('edc_cell', tableSchemas.edc_cell, 'date'),
      fetchTableData('faculty_achivements', tableSchemas.faculty_achivements, 'date'),
      fetchTableData('faculty_publication', tableSchemas.faculty_publication, 'publication_year'),
      fetchTableData('industrial_visits', tableSchemas.industrial_visits, 'visitdate'),
      fetchTableData('pd_eml', tableSchemas.pd_eml, 'date'),
      fetchTableData('placements', tableSchemas.placements, 'date'),
      fetchTableData('ranks_rewards', tableSchemas.ranks_rewards, 'date'),
      fetchTableData('specialevent', tableSchemas.specialevent, 'date'),
      fetchTableData('sports', tableSchemas.sports, 'date')
    ]);

    res.render('magazine', {
      title: 'Magazine Dashboard',
      currentTable: req.query.table || 'events',
      events,
      editors,
      conferences,
      culturalfests,
      edc_cell,
      faculty_achivements,
      faculty_publication,
      industrial_visits,
      pd_eml,
      placements,
      ranks_rewards,
      specialevent,
      sports,
      error: null
    });

  } catch (error) {
    console.error('Route handler error:', error);
    res.status(500).render('magazine', {
      error: 'Failed to load data. Please try again later.',
      currentTable: req.query.table || 'events',
      title: 'Error',
      events: [],
      editors: [],
      conferences: [],
      culturalfests: [],
      edc_cell: [],
      faculty_achivements: [],
      faculty_publication: [],
      industrial_visits: [],
      pd_eml: [],
      placements: [],
      ranks_rewards: [],
      specialevent: [],
      sports: []
    });
  }
});

module.exports = router;
