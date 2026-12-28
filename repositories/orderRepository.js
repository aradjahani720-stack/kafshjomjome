/**
 * Order Repository
 * Handles all database operations for orders
 */

export function createOrderRepository({ db }) {
  return {
    /**
     * Create order table if not exists
     */
    init() {
      db.exec(`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          phone TEXT NOT NULL,
          total INTEGER NOT NULL,
          items TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);
    },

    /**
     * Create a new order
     */
    create({ id, userId, phone, items, total }) {
      const stmt = db.prepare(`
        INSERT INTO orders (id, user_id, phone, items, total)
        VALUES (?, ?, ?, ?, ?)
      `);

      stmt.run(id, userId, phone, JSON.stringify(items), total);
      return this.findById(id);
    },

    /**
     * Find order by ID
     */
    findById(id) {
      const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
      const row = stmt.get(id);

      if (!row) return null;

      return {
        ...row,
        items: JSON.parse(row.items),
      };
    },

    /**
     * Find orders by user ID
     */
    findByUserId(userId) {
      const stmt = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
      const rows = stmt.all(userId);

      return rows.map((row) => ({
        ...row,
        items: JSON.parse(row.items),
      }));
    },

    /**
     * Update order status
     */
    updateStatus(id, status) {
      const stmt = db.prepare('UPDATE orders SET status = ? WHERE id = ?');
      stmt.run(status, id);
      return this.findById(id);
    },
  };
}
