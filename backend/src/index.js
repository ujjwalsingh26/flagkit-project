require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Serve each frontend app at its own path
app.use('/super-admin', express.static(path.join(__dirname, '../../frontend-super-admin')));
app.use('/admin',       express.static(path.join(__dirname, '../../frontend-admin')));
app.use('/user',        express.static(path.join(__dirname, '../../frontend-user')));

// API
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/organizations', require('./routes/organizations'));
app.use('/api/flags',         require('./routes/flags'));

// Landing page at root (must come after /api routes)
app.use('/', express.static(path.join(__dirname, '../../frontend-landing')));

// Global error handler
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nServer running at http://localhost:${PORT}`);
  console.log(`  Landing      →  http://localhost:${PORT}/`);
  console.log(`  Super Admin  →  http://localhost:${PORT}/super-admin`);
  console.log(`  Admin        →  http://localhost:${PORT}/admin`);
  console.log(`  User         →  http://localhost:${PORT}/user\n`);
});
