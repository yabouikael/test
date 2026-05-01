CREATE DATABASE IF NOT EXISTS hotel_reservations;

USE hotel_reservations;

CREATE TABLE IF NOT EXISTS reservations (
          id INT(100) AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(50) NOT NULL,
          email TINYTEXT NOT NULL,
          checkin TINYTEXT NOT NULL,
          checkout TINYTEXT NOT NULL,
          room VARCHAR(255) NOT NULL,
          time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;