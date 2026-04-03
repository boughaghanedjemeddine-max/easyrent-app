// Quick script to check auth credentials in the DB
// Run with: npx electron scripts/check-auth.cjs
const { app } = require('electron');
app.whenReady().then(() => {
  try {
    const path = require('path');
    const Database = require('better-sqlite3');
    const dbPath = path.join(app.getPath('userData'), 'easyrent.db');
    console.log('DB path:', dbPath);
    const fs = require('fs');
    if (!fs.existsSync(dbPath)) { console.log('DB does not exist!'); app.quit(); return; }
    const db = new Database(dbPath);
    const rows = db.prepare("SELECT key, value FROM settings WHERE key LIKE 'auth_%'").all();
    if (rows.length === 0) {
      console.log('NO AUTH CREDENTIALS FOUND in settings table');
    } else {
      rows.forEach(r => {
        if (r.key === 'auth_password_hash') {
          console.log(r.key, '=', r.value.substring(0, 20) + '...');
        } else {
          console.log(r.key, '=', r.value);
        }
      });
    }
    // Also verify bcrypt
    const bcrypt = require('bcryptjs');
    const hashRow = rows.find(r => r.key === 'auth_password_hash');
    if (hashRow) {
      const match = bcrypt.compareSync('admin123', hashRow.value);
      console.log('bcrypt.compareSync("admin123", storedHash) =', match);
    }
    db.close();
  } catch (e) {
    console.error('ERROR:', e.message);
  }
  app.quit();
});
