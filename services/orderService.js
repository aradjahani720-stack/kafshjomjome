/**
 * Order Service
 * Business logic for orders
 */

import { randomBytes } from 'node:crypto';

export function createOrderService({ orderRepository }) {
  return {
    /**
     * Create a new order
     */
    async createOrder({ userId, phone, items, total }) {
      const id = `ORD-${randomBytes(8).toString('hex').toUpperCase()}`;

      // Validate items
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error('سفارش نباید خالی باشد');
      }

      if (total <= 0) {
        throw new Error('مبلغ سفارش نامعتبر است');
      }

      // Validate each item
      let calculatedTotal = 0;
      items.forEach((item) => {
        if (!item.productId || !item.size || !item.price) {
          throw new Error('اطلاعات محصول ناقص است');
        }
        calculatedTotal += item.price;
      });

      // Verify total matches calculated sum
      if (calculatedTotal !== total) {
        throw new Error('مبلغ سفارش صحیح نیست');
      }

      return orderRepository.create({
        id,
        userId,
        phone,
        items,
        total,
      });
    },

    /**
     * Get order by ID
     */
    async getOrder(id) {
      const order = orderRepository.findById(id);
      if (!order) {
        throw new Error('سفارش یافت نشد');
      }
      return order;
    },

    /**
     * Get user's orders
     */
    async getUserOrders(userId) {
      return orderRepository.findByUserId(userId);
    },
  };
}
