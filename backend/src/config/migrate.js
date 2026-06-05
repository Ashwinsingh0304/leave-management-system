require('dotenv').config();
const { pool } = require('./database');

const migrate = async () => {
  const client = await pool.connect();
  try {
    console.log('🔄 Running migrations...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS departments (
        id SERIAL PRIMARY KEY,
        department_name VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'hr', 'manager', 'employee')),
        department_id INT REFERENCES departments(id) ON DELETE SET NULL,
        manager_id INT REFERENCES users(id) ON DELETE SET NULL,
        employee_code VARCHAR(20) UNIQUE,
        phone VARCHAR(15),
        join_date DATE DEFAULT CURRENT_DATE,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leave_types (
        id SERIAL PRIMARY KEY,
        leave_name VARCHAR(100) NOT NULL UNIQUE,
        total_days INT NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leave_balance (
        id SERIAL PRIMARY KEY,
        employee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        leave_type_id INT NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
        total_days INT NOT NULL DEFAULT 0,
        used_days INT NOT NULL DEFAULT 0,
        available_days INT GENERATED ALWAYS AS (total_days - used_days) STORED,
        year INT NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(employee_id, leave_type_id, year)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leave_applications (
        id SERIAL PRIMARY KEY,
        employee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        leave_type_id INT NOT NULL REFERENCES leave_types(id) ON DELETE RESTRICT,
        from_date DATE NOT NULL,
        to_date DATE NOT NULL,
        total_days INT NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'manager_approved', 'manager_rejected', 'hr_approved', 'hr_rejected', 'approved', 'rejected', 'cancelled')),
        manager_id INT REFERENCES users(id) ON DELETE SET NULL,
        hr_id INT REFERENCES users(id) ON DELETE SET NULL,
        attachment_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS approval_history (
        id SERIAL PRIMARY KEY,
        leave_id INT NOT NULL REFERENCES leave_applications(id) ON DELETE CASCADE,
        approved_by INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL,
        action VARCHAR(50) NOT NULL CHECK (action IN ('submitted', 'manager_approved', 'manager_rejected', 'hr_approved', 'hr_rejected', 'approved', 'rejected', 'cancelled')),
        remarks TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        type VARCHAR(50) DEFAULT 'info',
        related_leave_id INT REFERENCES leave_applications(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Indexes for performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_leave_apps_employee ON leave_applications(employee_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_leave_apps_status ON leave_applications(status);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_leave_apps_dates ON leave_applications(from_date, to_date);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_approval_history_leave ON approval_history(leave_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);`);

    console.log('✅ All migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

migrate().catch(console.error);
