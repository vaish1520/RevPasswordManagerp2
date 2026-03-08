# 🔐 VaultKeep — Password Manager

A full-stack secure password manager built with **Angular 17**, **Spring Boot 3**, and **MySQL 8**.

---

## 📸 Features

- 🔐 **Secure Vault** — Store passwords encrypted with AES-256
- 🛡️ **Master Password** — BCrypt-hashed authentication
- 🎲 **Password Generator** — Customizable random password generation
- 📊 **Dashboard** — Security score, stats, recent activity
- 🔍 **Search & Filter** — By name, website, category
- ⭐ **Favorites** — Quick access to important credentials
- 🔒 **Two-Factor Authentication** — Optional 2FA support
- 🔑 **Account Recovery** — Via security questions
- 🛡️ **Security Audit** — Identify weak, reused, and outdated passwords
- 📱 **Responsive Design** — Works on desktop and mobile

---

## 🏗️ Architecture

```
password-manager/
├── backend/                    # Spring Boot Application
│   ├── src/main/java/com/passwordmanager/
│   │   ├── config/             # Security Configuration
│   │   ├── controller/         # REST Controllers (Layer 1)
│   │   ├── service/            # Business Logic (Layer 2)
│   │   ├── repository/         # Data Access Layer (Layer 3)
│   │   ├── entity/             # JPA Entities
│   │   ├── dto/                # Data Transfer Objects
│   │   ├── security/           # JWT Filter + Utilities
│   │   └── exception/          # Global Exception Handling
│   └── src/test/               # Unit Tests
├── frontend/                   # Angular 17 Application
│   ├── src/app/
│   │   ├── core/               # Models, Services, Guards, Interceptors
│   │   └── features/           # Feature Components
│   │       ├── auth/           # Login, Register, Recovery
│   │       ├── dashboard/      # Main dashboard
│   │       ├── vault/          # Password CRUD
│   │       ├── generator/      # Password Generator
│   │       ├── profile/        # User Settings
│   │       ├── security/       # Security Audit
│   │       └── layout/         # Shell with Sidebar Nav
└── docs/                       # Documentation & Diagrams
    └── schema.sql              # MySQL Schema
```

### Three-Layer Architecture (Backend)
```
HTTP Request
    ↓
Controller (REST endpoints, input validation)
    ↓
Service (Business logic, encryption, security checks)
    ↓
Repository (JPA/Hibernate data access)
    ↓
MySQL Database
```

---

## 🚀 Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Java | 17+ |
| Maven | 3.8+ |
| Node.js | 18+ |
| npm | 9+ |
| MySQL | 8.0+ |
| Angular CLI | 17+ |

---

### 1. Database Setup

```sql
CREATE DATABASE password_manager_db CHARACTER SET utf8mb4;
```

Or run the full schema:
```bash
mysql -u root -p < docs/schema.sql
```

---

### 2. Backend Setup

```bash
cd backend

# Configure database in src/main/resources/application.properties
# Update: spring.datasource.username and spring.datasource.password

# Build and run
mvn spring-boot:run
```

The API will be available at: `http://localhost:8080`

**Key Configuration (application.properties):**
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/password_manager_db
spring.datasource.username=root
spring.datasource.password=yourpassword
jwt.secret=your-256-bit-secret-key-here
encryption.key=YourEncryptionKey16  # must be exactly 32 chars
```

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Install Angular CLI globally (if not installed)
npm install -g @angular/cli

# Start development server
ng serve

# Or:
npm start
```

The app will be available at: `http://localhost:4200`

---

## 🔐 Security Implementation

### Password Storage
- **Master Password**: BCrypt with cost factor 10 (never stored in plain text)
- **Vault Passwords**: AES-256 (ECB/PKCS5Padding) symmetric encryption
- **Security Question Answers**: BCrypt hashed

### Authentication
- **JWT Tokens**: HS256 signed, 24-hour expiration
- **Stateless**: No server-side sessions
- **Filter Chain**: `JwtAuthenticationFilter` validates every request

### Authorization
- All `/api/passwords/**` endpoints require valid JWT
- Password details require master password re-verification
- Each user can only access their own data (user isolation via DB queries)

### Input Validation
- Bean Validation (`@Valid`, `@NotBlank`, `@Email`, `@Size`)
- Global exception handler returns structured error responses
- SQL injection prevented via JPA parameterized queries
- XSS prevented via Angular's built-in sanitization

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login and get JWT |
| POST | `/api/auth/recover-password/questions` | Get security questions |
| POST | `/api/auth/recover-password` | Reset password |

### User Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/profile` | Get profile |
| PUT | `/api/users/profile` | Update profile |
| POST | `/api/users/change-password` | Change master password |
| POST | `/api/users/verify-master-password` | Verify for sensitive ops |
| POST | `/api/users/send-verification-code` | Send 6-digit code |
| POST | `/api/users/validate-verification-code` | Validate code |
| PUT | `/api/users/two-factor` | Toggle 2FA |

### Password Vault
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/passwords` | List passwords (search/filter/sort) |
| POST | `/api/passwords` | Add new password |
| GET | `/api/passwords/{id}` | Get password detail (decrypted) |
| PUT | `/api/passwords/{id}` | Update entry |
| DELETE | `/api/passwords/{id}` | Delete entry |
| GET | `/api/passwords/favorites` | List favorites |
| PATCH | `/api/passwords/{id}/favorite` | Toggle favorite |
| GET | `/api/passwords/dashboard` | Dashboard stats |
| GET | `/api/passwords/security-audit` | Security report |

### Generator
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generator/generate` | Generate one password |
| POST | `/api/generator/generate-multiple` | Generate N passwords |

---

## 🧪 Running Tests

```bash
cd backend

# Run all tests
mvn test

# Run with coverage report
mvn test jacoco:report

# View coverage: target/site/jacoco/index.html
```

**Test Coverage Includes:**
- `EncryptionService` — encrypt/decrypt, password strength
- `AuthService` — registration validation, password verification
- `PasswordEntryService` — CRUD operations, dashboard stats
- `PasswordGeneratorService` — generation, length validation

---

## 🗃️ Database Schema (ERD)

```
users (1) ───< password_entries (N)
users (1) ───< security_questions (N)
users (1) ───< verification_codes (N)

users
├── id (PK)
├── username (UNIQUE)
├── email (UNIQUE)
├── master_password (BCrypt)
├── full_name
├── phone_number
├── two_factor_enabled
└── timestamps

password_entries
├── id (PK)
├── user_id (FK → users)
├── account_name
├── website_url
├── username_or_email
├── encrypted_password (AES-256)
├── category (ENUM)
├── notes
├── is_favorite
├── password_strength
└── timestamps

security_questions
├── id (PK)
├── user_id (FK → users)
├── question
└── answer_hash (BCrypt)

verification_codes
├── id (PK)
├── user_id
├── code
├── type (ENUM)
├── expires_at
└── is_used
```

---

## 🔒 Security Documentation

### Threat Model
| Threat | Mitigation |
|--------|-----------|
| Brute force login | BCrypt (slow hashing) |
| JWT theft | Short expiration (24h), HTTPS |
| SQL injection | JPA Parameterized queries |
| XSS | Angular template sanitization |
| CSRF | Stateless JWT (no cookies) |
| Data breach | AES-256 encrypted passwords |
| Unauthorized access | JWT + user ID isolation |
| Weak passwords | Strength analysis, warnings |

### Encryption Details
- **Algorithm**: AES (Advanced Encryption Standard)
- **Mode**: ECB with PKCS5 Padding
- **Key Size**: 256-bit (32-character key)
- **Password Hashing**: BCrypt, factor 10 (~100ms)

---

## 📋 Demo Account

After running `schema.sql`, a demo account is available:
- **Username**: `demo_user`
- **Password**: `Test@1234`

---

## 👥 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 17 (Standalone Components, Signals) |
| Styling | Custom SCSS (Brown/Warm Theme) |
| Backend | Spring Boot 3.2 |
| Security | Spring Security + JWT |
| ORM | Spring Data JPA / Hibernate |
| Database | MySQL 8.0 |
| Encryption | Java AES-256 |
| Password Hash | BCrypt |
| Build | Maven (backend), Angular CLI (frontend) |

---

## 📁 Submission Artifacts

- [x] `README.md` — This document
- [x] `docs/schema.sql` — Database schema with ERD comments
- [x] Unit tests in `backend/src/test/`
- [x] Architecture: Three-layer (Controller/Service/Repository)
- [x] Security Documentation (above)

---

*VaultKeep — Keep your digital life secure* 🔐
