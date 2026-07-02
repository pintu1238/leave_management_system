const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');

const authRoutes     = require('./routes/auth');
const adminRoutes    = require('./routes/admin');
const employeeRoutes = require('./routes/employee');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth',     authRoutes);
app.use('/api/admin',    adminRoutes);
app.use('/api/employee', employeeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
