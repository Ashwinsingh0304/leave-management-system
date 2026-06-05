require('dotenv').config();
const { pool } = require('./database');
const bcrypt = require('bcryptjs');

const seed = async () => {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding database...');

    // Departments
    await client.query(`
      INSERT INTO departments (department_name) VALUES
        ('Engineering'), ('Human Resources'), ('Finance'), ('Marketing'), ('Operations')
      ON CONFLICT (department_name) DO NOTHING;
    `);

    // Leave Types
    await client.query(`
      INSERT INTO leave_types (leave_name, total_days, description) VALUES
        ('Casual Leave', 12, 'For personal and casual matters'),
        ('Sick Leave', 10, 'For medical and health reasons'),
        ('Earned Leave', 15, 'Earned through work tenure'),
        ('Maternity Leave', 90, 'For new mothers'),
        ('Paternity Leave', 15, 'For new fathers'),
        ('Compensatory Leave', 5, 'Compensation for extra work hours')
      ON CONFLICT (leave_name) DO NOTHING;
    `);

    // Hash password
    const hashedPassword = await bcrypt.hash('Password@123', 12);

    // Users
    const adminResult = await client.query(`
      INSERT INTO users (name, email, password, role, employee_code, phone, join_date)
      VALUES ('System Admin', 'admin@company.com', $1, 'admin', 'EMP001', '9876543210', '2020-01-01')
      ON CONFLICT (email) DO UPDATE SET password = $1
      RETURNING id;
    `, [hashedPassword]);

    const deptResult = await client.query(`SELECT id FROM departments WHERE department_name = 'Human Resources'`);
    const hrDeptId = deptResult.rows[0]?.id;

    const hrResult = await client.query(`
      INSERT INTO users (name, email, password, role, department_id, employee_code, phone, join_date)
      VALUES ('Sarah HR', 'hr@company.com', $1, 'hr', $2, 'EMP002', '9876543211', '2020-06-01')
      ON CONFLICT (email) DO UPDATE SET password = $1
      RETURNING id;
    `, [hashedPassword, hrDeptId]);

    const engDeptResult = await client.query(`SELECT id FROM departments WHERE department_name = 'Engineering'`);
    const engDeptId = engDeptResult.rows[0]?.id;

    const managerResult = await client.query(`
      INSERT INTO users (name, email, password, role, department_id, employee_code, phone, join_date)
      VALUES ('Mike Manager', 'manager@company.com', $1, 'manager', $2, 'EMP003', '9876543212', '2019-03-15')
      ON CONFLICT (email) DO UPDATE SET password = $1
      RETURNING id;
    `, [hashedPassword, engDeptId]);

    const managerId = managerResult.rows[0]?.id;

    await client.query(`
      INSERT INTO users (name, email, password, role, department_id, manager_id, employee_code, phone, join_date)
      VALUES 
        ('John Employee', 'employee@company.com', $1, 'employee', $2, $3, 'EMP004', '9876543213', '2021-07-01'),
        ('Jane Smith', 'jane@company.com', $1, 'employee', $2, $3, 'EMP005', '9876543214', '2022-01-15'),
        ('Bob Johnson', 'bob@company.com', $1, 'employee', $2, $3, 'EMP006', '9876543215', '2021-09-10')
      ON CONFLICT (email) DO UPDATE SET password = $1;
    `, [hashedPassword, engDeptId, managerId]);

    // Assign leave balances for all employees
    const employees = await client.query(`SELECT id FROM users WHERE role = 'employee'`);
    const leaveTypes = await client.query(`SELECT id, total_days FROM leave_types`);
    const currentYear = new Date().getFullYear();

    for (const emp of employees.rows) {
      for (const lt of leaveTypes.rows) {
        await client.query(`
          INSERT INTO leave_balance (employee_id, leave_type_id, total_days, used_days, year)
          VALUES ($1, $2, $3, 0, $4)
          ON CONFLICT (employee_id, leave_type_id, year) DO NOTHING;
        `, [emp.id, lt.id, lt.total_days, currentYear]);
      }
    }

    // Also for manager and HR
    for (const user of [managerId, hrResult.rows[0]?.id]) {
      if (!user) continue;
      for (const lt of leaveTypes.rows) {
        await client.query(`
          INSERT INTO leave_balance (employee_id, leave_type_id, total_days, used_days, year)
          VALUES ($1, $2, $3, 0, $4)
          ON CONFLICT (employee_id, leave_type_id, year) DO NOTHING;
        `, [user, lt.id, lt.total_days, currentYear]);
      }
    }

    console.log('✅ Database seeded successfully!');
    console.log('\n📋 Demo Credentials:');
    console.log('  Admin:    admin@company.com    / Password@123');
    console.log('  HR:       hr@company.com       / Password@123');
    console.log('  Manager:  manager@company.com  / Password@123');
    console.log('  Employee: employee@company.com / Password@123');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

seed().catch(console.error);
