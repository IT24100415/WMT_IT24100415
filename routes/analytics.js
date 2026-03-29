const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Orders');
const router = express.Router();

// Total spent
router.get('/total-spent/:studentId', async (req, res) => {
  try {
    const id = req.params.studentId;

    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ error: 'Invalid ID' });

    const result = await Order.aggregate([
      { $match: { student: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: '$student',
          totalSpent: { $sum: '$totalPrice' }
        }
      }
    ]);

    res.json({
      studentId: id,
      totalSpent: result[0]?.totalSpent || 0
    });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Top items
router.get('/top-menu-items', async (req, res) => {
  try {
    let { limit = 5 } = req.query;
    limit = parseInt(limit);

    const result = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          totalQuantity: { $sum: '$items.quantity' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit }
    ]);

    res.json(result);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Daily orders
router.get('/daily-orders', async (req, res) => {
  try {
    const result = await Order.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    res.json(result);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;