// monolith/server.js
const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory DB
let users = [
  { id: 1, name: 'Suraj Shukla', email: 'SurajShuklu@gmail.com', password: 'admin123' }
];
let orders = [];
let tracking = {};

function genTrackingId() {
  return `RJC-MS-${Date.now()}-${Math.floor(Math.random()*1000)}`;
}

// Auth
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const u = users.find(x => x.email === email && x.password === password);
  if (!u) return res.status(401).json({ success: false, message: 'Invalid credentials' });
  return res.json({ success: true, user: { id: u.id, name: u.name, email: u.email } });
});

app.post('/api/signup', (req, res) => {
  const { name, email, password } = req.body;
  if (users.some(u => u.email === email)) {
    return res.status(400).json({ success: false, message: 'User with this email already exists.' });
  }
  const newUser = { id: Date.now(), name, email, password };
  users.push(newUser);
  return res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email } });
});

// Orders & tracking
app.post('/api/orders', (req, res) => {
  const order = req.body;
  const trackingId = genTrackingId();
  const newOrder = { ...order, trackingId, status: 'Shipment Created' };
  orders.push(newOrder);
  tracking[trackingId] = [{ status: 'Shipment information received', timestamp: new Date().toLocaleString() }];
  return res.json({ success: true, order: newOrder });
});

app.get('/api/orders/user/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  return res.json(orders.filter(o => o.userId === userId));
});

app.put('/api/orders/:trackingId/status', (req, res) => {
  const trackingId = req.params.trackingId;
  const { status, note } = req.body;
  const order = orders.find(o => o.trackingId === trackingId);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  order.status = status;
  if (!tracking[trackingId]) tracking[trackingId] = [];
  tracking[trackingId].push({ status: note || status, timestamp: new Date().toLocaleString() });
  return res.json({ success: true, order });
});

app.get('/api/tracking/:trackingId', (req, res) => {
  const t = tracking[req.params.trackingId] || null;
  return res.json(t);
});

app.get('/api/dashboard/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  const userOrders = orders.filter(o => o.userId === userId);
  const totalOrders = userOrders.length;
  const inTransit = userOrders.filter(o => o.status === 'In Transit' || o.status === 'Out for Delivery').length;
  const deliveredCount = userOrders.filter(o => o.status === 'Delivered').length;
  return res.json({ totalOrders, inTransit, deliveredCount });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Monolith server running on http://localhost:${PORT}`));
