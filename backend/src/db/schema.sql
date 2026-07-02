-- Leave Management App with Auth (Admin + Employee Roles)

DROP TABLE IF EXISTS leave_requests CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- users  (handles auth for both roles)

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(10)  NOT NULL DEFAULT 'EMPLOYEE'
                      CHECK (role IN ('ADMIN', 'EMPLOYEE')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- departments

CREATE TABLE departments (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- employees  (linked 1-to-1 with a users row of role=EMPLOYEE)

CREATE TABLE employees (
    id              SERIAL  PRIMARY KEY,
    user_id         INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    department_id   INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    employee_code   VARCHAR(20)  NOT NULL UNIQUE,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    designation     VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    status          VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'INACTIVE')),
    joining_date    DATE         NOT NULL DEFAULT CURRENT_DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- leave_requests

CREATE TABLE leave_requests (
    id          SERIAL  PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type  VARCHAR(30)  NOT NULL,
    start_date  DATE         NOT NULL,
    end_date    DATE         NOT NULL,
    total_days  INTEGER      NOT NULL CHECK (total_days > 0),
    reason      TEXT         NOT NULL,
    status      VARCHAR(10)  NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    admin_note  TEXT,
    approved_by VARCHAR(100),
    approved_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CHECK (end_date >= start_date)
);


-- Indexes

CREATE INDEX idx_employees_user_id       ON employees(user_id);
CREATE INDEX idx_employees_department_id ON employees(department_id);
CREATE INDEX idx_employees_status        ON employees(status);
CREATE INDEX idx_employees_email         ON employees(email);
CREATE INDEX idx_leave_employee_id       ON leave_requests(employee_id);
CREATE INDEX idx_leave_status            ON leave_requests(status);
CREATE INDEX idx_leave_start_date        ON leave_requests(start_date);
CREATE INDEX idx_leave_end_date          ON leave_requests(end_date);
CREATE INDEX idx_users_email             ON users(email);
