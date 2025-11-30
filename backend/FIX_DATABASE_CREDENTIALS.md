# 🔧 Fix Database Connection Error

## Problem
The backend cannot connect to MySQL because the credentials are wrong.

## Solution: Update Your .env File

Your `.env` file in the `backend` folder needs correct MySQL credentials.

### Steps:

1. **Open** `backend/.env` file

2. **Update these values:**
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username          # Usually 'root' or your MySQL username
DB_PASSWORD=your_mysql_password      # Your actual MySQL password
DB_NAME=Computer_shop                # Your database name
```

3. **Common MySQL Credentials:**
   - **Username:** Usually `root` or the username you created
   - **Password:** The password you set when installing MySQL
   - **Database:** `Computer_shop` (as you specified)

4. **Save the file** and restart the backend:
   ```bash
   cd backend
   npm run dev
   ```

## How to Find Your MySQL Credentials:

### Option 1: Check phpMyAdmin
1. Open phpMyAdmin
2. Try to login - the username/password you use there are your MySQL credentials

### Option 2: Check MySQL Configuration
- Check if you have a MySQL root password set
- Or check your MySQL installation documentation

### Option 3: Reset MySQL Password (if needed)
If you forgot your password, you may need to reset it through MySQL.

## Quick Test:

After updating `.env`, test the connection:
```bash
cd backend
npm run migrate:codes
```

If it works, the credentials are correct!























