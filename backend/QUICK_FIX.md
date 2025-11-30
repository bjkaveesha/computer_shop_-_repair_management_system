# ⚡ Quick Fix for Database Connection

## The Problem
Your `.env` file has:
- `DB_NAME=phpmyadmin` ❌ (should be `Computer_shop`)
- `DB_USER=phpmyadmin` ❌ (might not exist or wrong password)

## Quick Solution

### Step 1: Open `backend/.env` file

### Step 2: Change these lines:
```env
DB_NAME=Computer_shop     # Change from phpmyadmin
DB_USER=root              # Try 'root' instead of 'phpmyadmin'
DB_PASSWORD=Jalitha@1017  # Keep this if it's correct, or update it
```

### Step 3: Common MySQL Configurations

**If MySQL root has no password:**
```env
DB_USER=root
DB_PASSWORD=
```

**If MySQL root has a password:**
```env
DB_USER=root
DB_PASSWORD=your_root_password
```

**If you created a specific MySQL user:**
```env
DB_USER=your_username
DB_PASSWORD=your_password
```

### Step 4: Restart Backend
```bash
cd backend
npm run dev
```

---

## 💡 How to Find Your MySQL Credentials:

1. **Check phpMyAdmin login:**
   - The username/password you use to login to phpMyAdmin
   - Those are your MySQL credentials

2. **Try common defaults:**
   - Username: `root`
   - Password: (empty) or the password you set during MySQL installation

3. **Check if 'phpmyadmin' user exists:**
   - If you didn't create this user, MySQL won't recognize it
   - Use `root` instead

---

## 📋 Updated .env Template:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root              # ← Change this
DB_PASSWORD=              # ← Add password here (or leave empty)
DB_NAME=Computer_shop     # ← Change this

# JWT Configuration
JWT_SECRET=pZNPPYL0Oy9cdgHJHbHHmEPt6LgoVyZHgt3p63Z5eIo=
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=5000
NODE_ENV=development

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880

# CORS Configuration
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:3002

# Development Configuration
DEV_MODE=true
DEV_BYPASS_AUTH=true
```

---

**After updating, the backend should connect successfully!** ✅























