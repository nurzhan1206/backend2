const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

/* ---------- Middleware ---------- */
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

/* ---------- Database ---------- */
const db = new sqlite3.Database('./db/database.db');

db.run(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL
  )
`);

/* ---------- Routes ---------- */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

/* ---------- API CRUD ---------- */

app.get('/api/items', (req, res) => {
  db.all('SELECT * FROM items ORDER BY id ASC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.status(200).json(rows);
  });
});

app.get('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  db.get('SELECT * FROM items WHERE id = ?', [id], (err, row) => {
    if (!row) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.status(200).json(row);
  });
});

app.post('/api/items', (req, res) => {
  const { title, description } = req.body;

  if (!title || !description) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  db.run(
    'INSERT INTO items (title, description) VALUES (?, ?)',
    [title, description],
    function () {
      res.status(201).json({
        id: this.lastID,
        title,
        description
      });
    }
  );
});

app.put('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const { title, description } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  if (!title || !description) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  db.run(
    'UPDATE items SET title = ?, description = ? WHERE id = ?',
    [title, description, id],
    function () {
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      res.status(200).json({ message: 'Item updated' });
    }
  );
});

app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  db.run('DELETE FROM items WHERE id = ?', [id], function () {
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.status(200).json({ message: 'Item deleted' });
  });
});

/* ---------- 404 ---------- */
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    res.status(404).json({ error: 'API route not found' });
  } else {
    res.status(404).sendFile(path.join(__dirname, 'views', '404.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:3000`);
});
