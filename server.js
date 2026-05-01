
require('dotenv').config();

const express = require('express');
const path = require('path');
const mysql = require('mysql2');

const app = express();
const PORT = process.env.PORT || 3000;

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'hotel_reservations',
  port: Number(process.env.DB_PORT || 3306),
};

const db = mysql.createConnection({
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password,
  port: dbConfig.port,
});

db.connect((err) => {
  if (err) {
    console.error('Failed to connect to MySQL:', err.message);
    process.exit(1);
  }

  db.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``, (createErr) => {
    if (createErr) {
      console.error('Failed to create database:', createErr.message);
      process.exit(1);
    }

    db.changeUser({ database: dbConfig.database }, (changeErr) => {
      if (changeErr) {
        console.error('Failed to switch database:', changeErr.message);
        process.exit(1);
      }

      const createTableQuery = `
        CREATE TABLE IF NOT EXISTS reservations (
          id INT(100) AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(50) NOT NULL,
          email TINYTEXT NOT NULL,
          checkin TINYTEXT NOT NULL,
          checkout TINYTEXT NOT NULL,
          room VARCHAR(255) NOT NULL,
          time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;
      `;

      db.query(createTableQuery, (tableErr) => {
        if (tableErr) {
          console.error('Failed to create reservations table:', tableErr.message);
          process.exit(1);
        }
      });
    });
  });
});

// Middleware
app.use(express.json());
app.use(express.static(__dirname)); // Serve static files

const rooms = [
  { type: 'standard', price: 100, description: 'Cozy room with comfortable bed and basic amenities.' },
  { type: 'deluxe', price: 180, description: 'Spacious room with ocean view, premium bedding, and mini-bar.' },
  { type: 'suite', price: 300, description: 'Luxurious suite with separate living area, jacuzzi, and butler service.' }
];

// Endpoint to get room types
app.get('/api/rooms', (req, res) => {
  res.json(rooms);
});

// Endpoint to create a reservation
app.post('/api/reservations', (req, res) => {
  const { name, email, checkin, checkout, room } = req.body;

  if (!name || !email || !checkin || !checkout || !room) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const reservation = {
    name,
    email,
    checkin,
    checkout,
    room,
    timestamp: new Date().toISOString()
  };

  const insertQuery = `
    INSERT INTO reservations (name, email, checkin, checkout, room)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.execute(
    insertQuery,
    [reservation.name, reservation.email, reservation.checkin, reservation.checkout, reservation.room],
    (err, result) => {
      if (err) {
        console.error('Database insert error:', err.message);
        return res.status(500).json({ error: 'Unable to save reservation' });
      }

      reservation.id = result.insertId;
      console.log('New reservation saved:', reservation);
      res.status(201).json({
        message: 'Reservation created successfully',
        reservationId: reservation.id
      });
    }
  );
});

// Endpoint to get all reservations (admin use)
app.get('/api/reservations', (req, res) => {
  db.query('SELECT * FROM reservations ORDER BY timestamp DESC', (err, rows) => {
    if (err) {
      console.error('Database query error:', err.message);
      return res.status(500).json({ error: 'Unable to retrieve reservations' });
    }
    res.json(rows);
  });
});

// Serve the main page
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Shutdown handling
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Failed to close database:', err.message);
    }
    process.exit(0);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});