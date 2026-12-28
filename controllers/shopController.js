/**
 * Shop Controller
 * Handles shop API endpoints: verify auth, orders
 */

export function createShopController({ authService, orderService, config }) {
  return {
    /**
     * GET /api/auth/verify
     * Verify authentication status and return user info
     */
    async verifyAuth(req, res) {
      res.json({
        success: true,
        user: req.user,
      });
    },

    /**
     * POST /api/orders
     * Create a new order
     */
    async createOrder(req, res) {
      const { items, total } = req.body;

      if (!Array.isArray(items) || !total) {
        return res.status(400).json({
          success: false,
          message: 'اطلاعات سفارش ناقص است',
        });
      }

      try {
        const order = await orderService.createOrder({
          userId: req.user.sub,
          phone: req.user.phone,
          items,
          total,
        });

        res.json({
          success: true,
          message: 'سفارش با موفقیت ثبت شد',
          orderId: order.id,
          data: order,
        });
      } catch (error) {
        res.status(400).json({
          success: false,
          message: error.message || 'خرابی در ثبت سفارش',
        });
      }
    },

    /**
     * GET /api/orders
     * Get user's orders
     */
    async getOrders(req, res) {
      try {
        const orders = await orderService.getUserOrders(req.user.sub);
        res.json({
          success: true,
          data: orders,
        });
      } catch (error) {
        res.status(400).json({
          success: false,
          message: error.message || 'خرابی در بازیابی سفارش‌ها',
        });
      }
    },

    /**
     * GET /api/orders/:id
     * Get specific order
     */
    async getOrder(req, res) {
      try {
        const order = await orderService.getOrder(req.params.id);

        // Check ownership
        if (order.user_id !== Number(req.user.sub)) {
          return res.status(403).json({
            success: false,
            message: 'شما دسترسی به این سفارش ندارید',
          });
        }

        res.json({
          success: true,
          data: order,
        });
      } catch (error) {
        res.status(404).json({
          success: false,
          message: error.message || 'سفارش یافت نشد',
        });
      }
    },
  };
}
