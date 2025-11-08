import { Router } from 'express';
import { PromoCodeService } from '../services/promoCodeService';
import { validatePromoCode } from '../middleware/validation';

const router = Router();

/**
 * @swagger
 * /promo/validate:
 *   post:
 *     summary: Валидация промокода
 *     tags: [Promo Codes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *                 description: Промокод для проверки
 *           example:
 *             code: "WELCOME10"
 *     responses:
 *       200:
 *         description: Результат валидации промокода
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/PromoCodeValidation'
 *             examples:
 *               valid:
 *                 summary: Валидный промокод
 *                 value:
 *                   success: true
 *                   data:
 *                     isValid: true
 *                     discount: 10
 *                     discountType: "PERCENTAGE"
 *               invalid:
 *                 summary: Невалидный промокод
 *                 value:
 *                   success: true
 *                   data:
 *                     isValid: false
 *                     message: "Промокод не найден"
 *       400:
 *         description: Ошибка валидации
 *       500:
 *         description: Внутренняя ошибка сервера
 */
router.post('/validate', validatePromoCode, async (req, res) => {
  try {
    const { code } = req.body;
    const validation = await PromoCodeService.validatePromoCode(code);
    
    res.json({
      success: true,
      data: validation
    });
  } catch (error) {
    console.error('Error validating promo code:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate promo code'
    });
  }
});

export default router;