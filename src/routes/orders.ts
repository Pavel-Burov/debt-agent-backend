import { Router } from 'express';
import { OrderService } from '../services/orderService';
import { GeoService } from '../services/geoService';
import { validateCreateOrder, validateOrderSearch, validateUpdateOrderTariff } from '../middleware/validation';

const router = Router();
const orderService = new OrderService();

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Создать новый заказ
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOrderRequest'
 *           example:
 *             email: "user@example.com"
 *             amount: 100.00
 *             promoCode: "WELCOME10"
 *     responses:
 *       201:
 *         description: Заказ успешно создан
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Order'
 *       400:
 *         description: Ошибка валидации
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Внутренняя ошибка сервера
 */
router.post('/', validateCreateOrder, async (req, res) => {
  try {
    const clientIP = GeoService.getClientIP(req);
    const orderData = {
      ...req.body,
      ipAddress: clientIP,
      userAgent: req.headers['user-agent']
    };

    const order = await orderService.createOrder(orderData);
    
    res.status(201).json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order'
    });
  }
});

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Получить заказ по ID
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID заказа
 *     responses:
 *       200:
 *         description: Заказ найден
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Order'
 *       404:
 *         description: Заказ не найден
 *       500:
 *         description: Внутренняя ошибка сервера
 */
router.get('/:id', async (req, res) => {
  try {
    const order = await orderService.getOrder(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error getting order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order'
    });
  }
});

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Поиск заказов (для саппорт панели)
 *     tags: [Orders]
 *     parameters:
 *       - in: query
 *         name: email
 *         schema:
 *           type: string
 *           format: email
 *         description: Поиск по email
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PAID, CANCELLED, REFUNDED]
 *         description: Фильтр по статусу
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *           minLength: 2
 *           maxLength: 2
 *         description: Фильтр по стране (2-буквенный код)
 *       - in: query
 *         name: promoCode
 *         schema:
 *           type: string
 *         description: Поиск по промокоду
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Номер страницы
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Количество на странице
 *     responses:
 *       200:
 *         description: Список заказов
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 */
router.get('/', validateOrderSearch, async (req, res) => {
  try {
    const result = await orderService.searchOrders(req.query as any);
    
    res.json({
      success: true,
      data: result.orders,
      pagination: {
        total: result.total,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        totalPages: Math.ceil(result.total / (parseInt(req.query.limit as string) || 20))
      }
    });
  } catch (error) {
    console.error('Error searching orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search orders'
    });
  }
});

/**
 * @swagger
 * /orders/{id}/tariff:
 *   patch:
 *     summary: Обновить заказ с выбранным тарифным планом и промокодом
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *                 description: Сумма выбранного тарифа
 *               promoCode:
 *                 type: string
 *                 description: Промокод для скидки (опционально)
 *           example:
 *             amount: 100.00
 *             promoCode: "WELCOME10"
 *     responses:
 *       200:
 *         description: Заказ обновлен
 *       404:
 *         description: Заказ не найден
 */
router.patch('/:id/tariff', validateUpdateOrderTariff, async (req, res) => {
  try {
    const { amount, promoCode } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    const order = await orderService.updateOrderWithTariff(req.params.id, amount, promoCode);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error updating order with tariff:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order with tariff'
    });
  }
});

// Update order status (webhook endpoint)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, paymentId } = req.body;
    
    if (!['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const updated = await orderService.updateOrderStatus(req.params.id, status, paymentId);
    
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      message: 'Order status updated'
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
});

// Get order statistics
router.get('/admin/stats', async (req, res) => {
  try {
    const stats = await orderService.getOrderStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error getting order stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order stats'
    });
  }
});

export default router;