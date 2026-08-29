-- Separate database for Playwright end-to-end runs, so tests never touch dev data.
CREATE DATABASE devscribed_admin_test OWNER devscribed;
