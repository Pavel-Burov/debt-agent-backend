import { Router } from 'express';
import { TelegramService } from '../services/telegramService';
import { GeoService } from '../services/geoService';
import { VisitNotificationRequest } from '../types';

const router = Router();
const telegramService = new TelegramService();

/**
 * @swagger
 * /visits/notify:
 *   post:
 *     summary: Отправить уведомление о посещении сайта
 *     tags: [Visits]
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               page:
 *                 type: string
 *                 description: URL страницы
 *               referrer:
 *                 type: string
 *                 description: Источник перехода
 *           example:
 *             page: "/pricing"
 *             referrer: "https://google.com"
 *     description: User-Agent автоматически извлекается из HTTP-заголовков запроса
 *     responses:
 *       200:
 *         description: Уведомление отправлено
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Ошибка отправки уведомления
 */
router.post('/notify', async (req, res) => {
  try {
    const { page, referrer } = req.body as VisitNotificationRequest;
    
    // Получаем User-Agent из HTTP-заголовков входящего запроса
    // Если заголовок отсутствует, используем "unknown"
    const userAgent = req.get('user-agent') || 'unknown';
    
    // Получаем IP и геолокацию
    const clientIP = GeoService.getClientIP(req);
    const geoData = GeoService.getGeoData(clientIP);
    
    // Формируем данные для уведомления
    // userAgent добавляется в данные, которые будут отправлены на внешний сервис (Telegram)
    const notificationData = {
      orderId: `visit-${Date.now()}`,
      type: 'SITE_VISIT' as const,
      orderData: {
        email: page || req.path || '/',
        phone: referrer || req.headers.referer || 'Прямой переход',
        country: geoData?.country,
        state: geoData?.region
      },
      clientIP,
      userAgent // User-Agent передается в body запроса к внешнему сервису
    };

    // Отправляем уведомление в Telegram
    await telegramService.sendNotification(notificationData);
    
    res.json({
      success: true,
      message: 'Visit notification sent'
    });
  } catch (error) {
    console.error('Error sending visit notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send visit notification'
    });
  }
});

export default router;
