const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'db.json');

// Initialize DB file if missing
function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const initial = { products: [] };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE);
    return JSON.parse(raw);
  } catch (e) {
    console.error("Read data failed:", e);
    return { products: [] };
  }
}

function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Write data failed:", e);
  }
}

// Helpers
function findIndexById(data, id) {
  return data.products.findIndex(p => String(p.id) === String(id));
}

// Routes

// Health
app.get('/', (req, res) => res.send('Backend running ✅'));

// Get all products (optionally filter by category)
app.get('/products', (req, res) => {
  const data = readData();
  const { category } = req.query;
  if (category) {
    return res.json(data.products.filter(p => p.category === category));
  }
  res.json(data.products);
});

// Add product
app.post('/products', (req, res) => {
  const data = readData();
  const prod = req.body;
  if (!prod || !prod.name) return res.status(400).json({ error: 'Invalid product' });
  // ensure id
  if (!prod.id) prod.id = Date.now();
  data.products.push(prod);
  writeData(data);
  res.json({ message: 'Product added', product: prod });
});

// Update status
app.post('/update-status', (req, res) => {
  const { id, status } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing id' });
  const data = readData();
  const idx = findIndexById(data, id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  data.products[idx].status = status;
  writeData(data);
  res.json({ message: 'Status updated', product: data.products[idx] });
});

// Delete product (POST /delete-product) - accepts {id}
app.post('/delete-product', (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing id' });
  const data = readData();
  const idx = findIndexById(data, id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const removed = data.products.splice(idx, 1)[0];
  writeData(data);
  res.json({ message: 'Deleted', product: removed });
});

// Also support DELETE /products/:id
app.delete('/products/:id', (req, res) => {
  const id = req.params.id;
  const data = readData();
  const idx = findIndexById(data, id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const removed = data.products.splice(idx, 1)[0];
  writeData(data);
  res.json({ message: 'Deleted', product: removed });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));