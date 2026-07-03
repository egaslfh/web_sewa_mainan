const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;
const dataFile = path.join(__dirname, 'toys.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

function loadData() {
  if (!fs.existsSync(dataFile)) {
    return { toys: [] };
  }
  const json = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(json || '{"toys": []}');
}

function saveData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/toys', (req, res) => {
  const data = loadData();
  res.json({ success: true, toys: data.toys });
});

app.post('/api/rent', (req, res) => {
  const toyId = Number(req.body.toy_id || 0);
  const hours = Number(req.body.hours || 0);
  if (!toyId || !hours || hours < 1) {
    return res.json({ success: false, message: 'Durasi sewa harus lebih dari 0 jam.' });
  }

  const data = loadData();
  const toy = data.toys.find((item) => item.id === toyId);
  if (!toy) {
    return res.json({ success: false, message: 'Mainan tidak ditemukan.' });
  }
  if (toy.status === 'rented') {
    return res.json({ success: false, message: 'Mainan ini sedang disewa.' });
  }

  const now = Math.floor(Date.now() / 1000);
  toy.status = 'rented';
  toy.rented_at = now;
  toy.rented_hours = hours;
  toy.due_at = now + hours * 3600;

  saveData(data);
  res.json({ success: true, message: 'Mainan berhasil disewa.' });
});

app.post('/api/return', (req, res) => {
  const toyId = Number(req.body.toy_id || 0);
  if (!toyId) {
    return res.json({ success: false, message: 'Mainan tidak ditemukan.' });
  }

  const data = loadData();
  const toy = data.toys.find((item) => item.id === toyId);
  if (!toy) {
    return res.json({ success: false, message: 'Mainan tidak ditemukan.' });
  }
  if (toy.status !== 'rented') {
    return res.json({ success: false, message: 'Mainan ini belum disewa.' });
  }

  toy.status = 'available';
  toy.rented_at = null;
  toy.rented_hours = 0;
  toy.due_at = null;

  saveData(data);
  res.json({ success: true, message: 'Mainan berhasil dikembalikan.' });
});

app.get('/api/notifications', (req, res) => {
  const data = loadData();
  const now = Math.floor(Date.now() / 1000);
  const overdue = data.toys.filter((toy) => toy.status === 'rented' && toy.due_at && toy.due_at < now);
  res.json({ success: true, overdue });
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});
