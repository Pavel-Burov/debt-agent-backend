import prisma from '../config/database';
import { PromoCodeValidation } from '../types';

export class PromoCodeService {
  static async validatePromoCode(code: string): Promise<PromoCodeValidation> {
    try {
      const promoCode = await prisma.promoCode.findUnique({
        where: { code: code.toUpperCase() }
      });

      if (!promoCode) {
        return { isValid: false, message: 'Промокод не найден' };
      }

      if (!promoCode.isActive) {
        return { isValid: false, message: 'Промокод неактивен' };
      }

      if (promoCode.expiresAt && promoCode.expiresAt < new Date()) {
        return { isValid: false, message: 'Промокод истек' };
      }

      if (promoCode.maxUses && promoCode.usedCount >= promoCode.maxUses) {
        return { isValid: false, message: 'Промокод исчерпан' };
      }

      return {
        isValid: true,
        discount: promoCode.discount,
        discountType: promoCode.discountType
      };
    } catch (error) {
      console.error('Error validating promo code:', error);
      return { isValid: false, message: 'Ошибка проверки промокода' };
    }
  }

  static async incrementPromoCodeUsage(code: string): Promise<void> {
    try {
      await prisma.promoCode.update({
        where: { code: code.toUpperCase() },
        data: { usedCount: { increment: 1 } }
      });
    } catch (error) {
      console.error('Error incrementing promo code usage:', error);
    }
  }

  static calculateDiscount(amount: number, discount: number, discountType: string): number {
    if (discountType === 'PERCENTAGE') {
      return Math.round((amount * discount / 100) * 100) / 100;
    } else {
      return Math.min(discount, amount);
    }
  }
}