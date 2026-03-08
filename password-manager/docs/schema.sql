-- ============================================================
-- VaultKeep Password Manager - Database Schema
-- MySQL 8.0+
-- ============================================================

CREATE DATABASE IF NOT EXISTS password_manager_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE password_manager_db;

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    master_password VARCHAR(255) NOT NULL,   -- BCrypt hashed
    full_name VARCHAR(100),
    phone_number VARCHAR(20),
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_username (username),
    INDEX idx_email (email)
);

-- ============================================================
-- PASSWORD_ENTRIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS password_entries (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    account_name VARCHAR(100) NOT NULL,
    website_url VARCHAR(255),
    username_or_email VARCHAR(100),
    encrypted_password TEXT NOT NULL,          -- AES-256 encrypted
    category ENUM('SOCIAL_MEDIA','BANKING','EMAIL','SHOPPING','WORK','OTHER') DEFAULT 'OTHER',
    notes TEXT,
    is_favorite BOOLEAN DEFAULT FALSE,
    password_strength VARCHAR(20),             -- WEAK, MEDIUM, STRONG, VERY_STRONG
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_account_name (account_name),
    INDEX idx_category (category),
    INDEX idx_is_favorite (is_favorite)
);

-- ============================================================
-- SECURITY_QUESTIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS security_questions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    question VARCHAR(255) NOT NULL,
    answer_hash VARCHAR(255) NOT NULL,         -- BCrypt hashed answer

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);

-- ============================================================
-- VERIFICATION_CODES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS verification_codes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT,
    code VARCHAR(10) NOT NULL,
    type ENUM('EMAIL_VERIFICATION','PASSWORD_RESET','SENSITIVE_OPERATION','TWO_FACTOR') NOT NULL,
    expires_at DATETIME NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_user_id (user_id),
    INDEX idx_code_type (code, type),
    INDEX idx_expires_at (expires_at)
);

-- ============================================================
-- SAMPLE DATA (for testing)
-- ============================================================
-- Note: master_password is BCrypt hash of "Test@1234"
INSERT INTO users (username, email, master_password, full_name) VALUES
('demo_user', 'demo@vaultkeep.com',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
 'Demo User');

INSERT INTO security_questions (user_id, question, answer_hash) VALUES
(1, 'What was the name of your first pet?',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(1, 'What city were you born in?',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(1, 'What is your mother maiden name?',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
