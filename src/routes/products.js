const express = require("express");
const pool = require("../db");

const {
  encodeCursor,
  decodeCursor,
} = require("../utils/cursor");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const limit = 20;

    const { cursor, category, snapshot } = req.query;

    const currentSnapshot =
      snapshot || new Date().toISOString();

    let conditions = [];
    let values = [];
    let paramIndex = 1;

    // snapshot filter
    conditions.push(`updated_at <= $${paramIndex}`);
    values.push(currentSnapshot);
    paramIndex++;

    // category filter
    if (category) {
      conditions.push(`category = $${paramIndex}`);
      values.push(category);
      paramIndex++;
    }

    // cursor pagination
    if (cursor) {
      const decoded = decodeCursor(cursor);

      conditions.push(
        `(updated_at, id) < ($${paramIndex}, $${paramIndex + 1})`
      );

      values.push(decoded.updatedAt);
      values.push(decoded.id);

      paramIndex += 2;
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const query = `
      SELECT *
      FROM products
      ${whereClause}
      ORDER BY updated_at DESC, id DESC
      LIMIT $${paramIndex}
    `;

    values.push(limit + 1);

    const result = await pool.query(query, values);

    const products = result.rows;

    let nextCursor = null;

    if (products.length > limit) {
      const lastItem = products[limit - 1];

      nextCursor = encodeCursor(
        lastItem.updated_at,
        Number(lastItem.id)
      );

      products.pop();
    }

    res.json({
      products,
      nextCursor,
      snapshot: currentSnapshot,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Internal Server Error",
    });
  }
});

module.exports = router;
