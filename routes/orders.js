const express = require('express');
const Order = require('../models/Orders');
const MenuItem = require('../models/MenuItems');
const router = express.Router();

// Calculate total
async function calculateTotalPrice(items) {
  const ids = items.map(i => i.menuItem);
  const menuItems = await MenuItem.find({ _id: { $in: ids } });

  let map = {};
  menuItems.forEach(i => map[i._id] = i.price);

  let total = 0;
  for (let item of items) {
    if (!map[item.menuItem]) throw new Error('Invalid menu item');
    total += map[item.menuItem] * item.quantity;
  }
  return total;
}

// Create order
router.post('/', async (req, res) => {
  try {
    const { student, items } = req.body;

    if (!student || !items || items.length === 0)
      return res.status(400).json({ error: 'Invalid data' });

    const totalPrice = await calculateTotalPrice(items);

    const order = new Order({ student, items, totalPrice });
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('student')
      .populate('items.menuItem');

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all orders (pagination)
router.get('/', async (req, res) => {
  try {
    let { page = 1, limit = 5 } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    const orders = await Order.find()
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 })
      .populate('student')
      .populate('items.menuItem');

    const total = await Order.countDocuments();

    res.json({
      total,
      page,
      pages: Math.ceil(total / limit),
      orders
    });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get by ID
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('student')
      .populate('items.menuItem');

    if (!order) return res.status(404).json({ error: 'Not found' });

    res.json(order);
  } catch {
    res.status(400).json({ error: 'Invalid ID' });
  }
});

// Update status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    )
      .populate('student')
      .populate('items.menuItem');

    if (!updated) return res.status(404).json({ error: 'Not found' });

    res.json(updated);
  } catch {
    res.status(400).json({ error: 'Error updating' });
  }
});

// Delete
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Not found' });

    res.json({ message: 'Deleted successfully' });
  } catch {
    res.status(400).json({ error: 'Invalid ID' });
  }
});

module.exports = router;