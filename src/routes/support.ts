import { Router } from 'express';
import { SupportService } from '../services/supportService';
import { validateSupportMessage } from '../middleware/validation';
import { authenticateToken, requireAgent, AuthenticatedRequest } from '../middleware/auth';

const router = Router();
const supportService = new SupportService();

/**
 * @swagger
 * /support/messages:
 *   post:
 *     summary: Добавить сообщение в саппорт чат (с или без заказа)
 *     tags: [Support]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SupportMessage'
 *           examples:
 *             withOrder:
 *               summary: Сообщение с привязкой к заказу
 *               value:
 *                 orderId: "123e4567-e89b-12d3-a456-426614174000"
 *                 message: "Помогите с заказом"
 *                 isFromUser: true
 *             withoutOrder:
 *               summary: Сообщение без заказа
 *               value:
 *                 email: "user@example.com"
 *                 phone: "+1234567890"
 *                 country: "US"
 *                 state: "CA"
 *                 message: "У меня вопрос по услуге"
 *                 isFromUser: true
 *     responses:
 *       201:
 *         description: Сообщение добавлено
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Ошибка валидации
 *       500:
 *         description: Внутренняя ошибка сервера
 */
router.post('/messages', validateSupportMessage, async (req, res) => {
  try {
    const success = await supportService.addMessage(req.body);
    
    if (!success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to add message'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Message added successfully'
    });
  } catch (error) {
    console.error('Error adding support message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add support message'
    });
  }
});

/**
 * @swagger
 * /support/orders/{orderId}/messages:
 *   get:
 *     summary: Получить сообщения по заказу
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Список сообщений
 *       401:
 *         description: Не авторизован
 */
router.get('/orders/:orderId/messages', authenticateToken, requireAgent, async (req, res) => {
  try {
    const messages = await supportService.getOrderMessages(req.params.orderId);
    
    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Error getting order messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order messages'
    });
  }
});

/**
 * @swagger
 * /support/orders/{orderId}:
 *   get:
 *     summary: Получить заказ с сообщениями (для саппорт панели)
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Заказ с сообщениями
 *       401:
 *         description: Не авторизован
 *       404:
 *         description: Заказ не найден
 */
router.get('/orders/:orderId', authenticateToken, requireAgent, async (req, res) => {
  try {
    const orderWithMessages = await supportService.getOrderWithMessages(req.params.orderId);
    
    if (!orderWithMessages) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: orderWithMessages
    });
  } catch (error) {
    console.error('Error getting order with messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order with messages'
    });
  }
});

/**
 * @swagger
 * /support/chats/recent:
 *   get:
 *     summary: Получить последние чаты (для саппорт дашборда)
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Список последних чатов
 *       401:
 *         description: Не авторизован
 */
router.get('/chats/recent', authenticateToken, requireAgent, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const chats = await supportService.getRecentChats(limit);
    
    res.json({
      success: true,
      data: chats
    });
  } catch (error) {
    console.error('Error getting recent chats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recent chats'
    });
  }
});

export default router;