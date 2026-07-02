/**
 * Seed: 1 admin, 5 departments, 20 employees (each with a user account), 60 leave requests.
 * npm run seed
 */
require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'leave_app_db',
});

const FIRST_NAMES = ['Amit','Priya','Rahul','Sneha','Vikram','Anita','Suresh','Kavita','Arjun','Neha','Rohit','Pooja'];
const LAST_NAMES  = ['Sharma','Verma','Gupta','Patel','Singh','Kumar','Reddy','Joshi','Mehta','Nair'];
const DESIGS      = ['Software Engineer','Senior Engineer','QA Engineer','Product Manager','HR Executive','Accountant','Sales Executive','DevOps Engineer','Business Analyst','Team Lead'];
const LEAVE_TYPES = ['CASUAL','SICK','EARNED','UNPAID'];
const STATUSES    = ['PENDING','APPROVED','REJECTED'];

function randItem(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function addDays(d,n){ const r=new Date(d); r.setDate(r.getDate()+n); return r; }
function fmt(d){ return new Date(d).toISOString().slice(0,10); }


async function seed() {
  const client = await pool.connect();

  try {
    console.log("Step 0: Connected to PostgreSQL");

    await client.query("BEGIN");
    console.log("Step 1: Transaction Started");

    await client.query(
      "TRUNCATE leave_requests,employees,departments,users RESTART IDENTITY CASCADE"
    );
    console.log("Step 2: Tables Truncated");

    // Admin
    const adminHash = await bcrypt.hash("Admin@123", 12);

    await client.query(
      `INSERT INTO users (email,password_hash,role)
       VALUES ($1,$2,'ADMIN')`,
      ["admin@company.com", adminHash]
    );

    console.log("Step 3: Admin Created");

    // Departments
    const depts = [
      "Engineering",
      "Human Resources",
      "Sales",
      "Marketing",
      "Finance",
    ];

    const deptIds = [];

    for (const name of depts) {
      const r = await client.query(
        "INSERT INTO departments(name) VALUES($1) RETURNING id",
        [name]
      );

      deptIds.push(r.rows[0].id);
    }

    console.log("Step 4: Departments Created", deptIds);

    // Employees
    const empIds = [];

    for (let i = 1; i <= 200; i++) {

      if (i % 20 === 0) {
        console.log(`Creating Employee ${i}`);
      }

      const fn = randItem(FIRST_NAMES);
      const ln = randItem(LAST_NAMES);

      const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@company.com`;

      const hash = await bcrypt.hash("Emp@1234", 12);

      const uRes = await client.query(
        `INSERT INTO users(email,password_hash,role)
         VALUES($1,$2,'EMPLOYEE')
         RETURNING id`,
        [email, hash]
      );

      const userId = uRes.rows[0].id;

      const eRes = await client.query(
        `INSERT INTO employees
        (user_id,department_id,employee_code,first_name,last_name,email,designation,joining_date)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING id`,
        [
          userId,
          randItem(deptIds),
          `EMP${String(i).padStart(3, "0")}`,
          fn,
          ln,
          email,
          randItem(DESIGS),
          fmt(addDays(new Date("2022-01-01"), randInt(0, 730))),
        ]
      );

      empIds.push(eRes.rows[0].id);
    }

    console.log("Step 5: 200 Employees Created");

    // Leave Requests
    for (let i = 0; i < 150; i++) {

      const empId = randItem(empIds);

      const start = addDays(new Date("2026-01-01"), randInt(0, 300));

      const days = randInt(1, 5);

      const end = addDays(start, days - 1);

      const status = randItem(STATUSES);

      const approvedBy = status !== "PENDING" ? "Admin" : null;

      const approvedAt = status !== "PENDING" ? new Date() : null;

      await client.query(
        `INSERT INTO leave_requests
        (employee_id,leave_type,start_date,end_date,total_days,reason,status,approved_by,approved_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          empId,
          randItem(LEAVE_TYPES),
          fmt(start),
          fmt(end),
          days,
          `Leave request #${i + 1}`,
          status,
          approvedBy,
          approvedAt,
        ]
      );
    }

    console.log("Step 6: 150 Leave Requests Created");

    await client.query("COMMIT");

    console.log("Seed Completed Successfully");
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("Seed Failed");
    console.error(err);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();





// async function seed(){
//   const client = await pool.connect();
//   try {
//     await client.query('BEGIN');
//     await client.query('TRUNCATE leave_requests,employees,departments,users RESTART IDENTITY CASCADE');

//     // Admin user
//     const adminHash = await bcrypt.hash('Admin@123', 12);
//     await client.query(
//       `INSERT INTO users (email,password_hash,role) VALUES ($1,$2,'ADMIN')`,
//       ['admin@company.com', adminHash]
//     );
//     console.log('Admin created: admin@company.com / Admin@123');

//     // Departments
//     const depts = ['Engineering','Human Resources','Sales','Marketing','Finance'];
//     const deptIds = [];
//     for(const name of depts){
//       const r = await client.query('INSERT INTO departments(name) VALUES($1) RETURNING id',[name]);
//       deptIds.push(r.rows[0].id);
//     }

//     // Employees
//     const empIds = [];
//     for(let i=1;i<=200;i++){
//       const fn = randItem(FIRST_NAMES);
//       const ln = randItem(LAST_NAMES);
//       const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@company.com`;
//       const hash  = await bcrypt.hash('Emp@1234', 12);

//       const uRes = await client.query(
//         `INSERT INTO users(email,password_hash,role) VALUES($1,$2,'EMPLOYEE') RETURNING id`,
//         [email, hash]
//       );
//       const userId = uRes.rows[0].id;

//       const eRes = await client.query(
//         `INSERT INTO employees(user_id,department_id,employee_code,first_name,last_name,email,designation,joining_date)
//          VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
//         [userId, randItem(deptIds), `EMP${String(i).padStart(3,'0')}`, fn, ln, email, randItem(DESIGS),
//          fmt(addDays(new Date('2022-01-01'), randInt(0,730)))]
//       );
//       empIds.push(eRes.rows[0].id);
//     }
//     console.log('200 employees created. Password: Emp@1234');

//     // Leave requests
//     for(let i=0;i<150;i++){
//       const empId    = randItem(empIds);
//       const start    = addDays(new Date('2026-01-01'), randInt(0,300));
//       const days     = randInt(1,5);
//       const end      = addDays(start, days-1);
//       const status   = randItem(STATUSES);
//       const approvedBy  = status!=='PENDING' ? 'Admin' : null;
//       const approvedAt  = status!=='PENDING' ? new Date() : null;
//       await client.query(
//         `INSERT INTO leave_requests(employee_id,leave_type,start_date,end_date,total_days,reason,status,approved_by,approved_at)
//          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
//         [empId, randItem(LEAVE_TYPES), fmt(start), fmt(end), days, `Leave request #${i+1}`, status, approvedBy, approvedAt]
//       );
//     }
//     console.log('150 leave requests created.');

//     await client.query('COMMIT');
//     console.log('\n Seed complete!');
//   } catch(err){
//     await client.query('ROLLBACK');
//     console.error(' Seed failed:', err.message);
//     process.exitCode = 1;
//   } finally {
//     client.release();
//     await pool.end();
//   }
// }
// seed();

