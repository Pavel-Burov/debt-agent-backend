import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/database';
import { CreateOrderRequest, OrderResponse } from '../types';
import { PromoCodeService } from './promoCodeService';
import { GeoService } from './geoService';
import { TelegramService } from './telegramService';

export class OrderService {
  private telegramService: TelegramService;

  constructor() {
    this.telegramService = new TelegramService();
  }

  async createOrder(data: CreateOrderRequest): Promise<OrderResponse> {
    try {
      const country = data.country || (data.ipAddress ? GeoService.getCountryFromIP(data.ipAddress) : null);

      // Create order without amount and promo code - will be set after tariff plan selection
      const order = await prisma.order.create({
        data: {
          id: uuidv4(),
          email: data.email,
          phone: data.phone || null,
          country,
          state: data.state || null,
          discount: 0,
          finalAmount: null,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent
        }
      });

      // Send Telegram notification
      const notificationData = {
        orderId: order.id,
        type: 'ORDER_CREATED' as const,
        orderData: {
          email: order.email,
          phone: order.phone || undefined,
          country: order.country || undefined,
          state: order.state || undefined
        }
      };

      await this.telegramService.sendNotification(notificationData);

      return {
        id: order.id,
        email: order.email,
        phone: order.phone || undefined,
        country: order.country || undefined,
        state: order.state || undefined,
        status: order.status,
        createdAt: order.createdAt.toISOString()
      };
    } catch (error) {
      console.error('Error creating order:', error);
      throw new Error('Failed to create order');
    }
  }

  async getOrder(id: string): Promise<OrderResponse | null> {
    try {
      const order = await prisma.order.findUnique({
        where: { id }
      });

      if (!order) return null;

      return {
        id: order.id,
        email: order.email,
        phone: order.phone || undefined,
        country: order.country || undefined,
        state: order.state || undefined,
        finalAmount: order.finalAmount || undefined,
        status: order.status,
        promoCode: order.promoCode || undefined,
        discount: order.discount || undefined,
        paymentUrl: order.paymentUrl || undefined,
        createdAt: order.createdAt.toISOString()
      };
    } catch (error) {
      console.error('Error getting order:', error);
      return null;
    }
  }

  async searchOrders(query: {
    email?: string;
    status?: string;
    country?: string;
    promoCode?: string;
    page?: number;
    limit?: number;
  }): Promise<{ orders: OrderResponse[]; total: number }> {
    try {
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100);
      const skip = (page - 1) * limit;

      const where: any = {};
      
      if (query.email) {
        where.email = { contains: query.email, mode: 'insensitive' };
      }
      if (query.status) {
        where.status = query.status;
      }
      if (query.country) {
        where.country = query.country;
      }
      if (query.promoCode) {
        where.promoCode = { contains: query.promoCode, mode: 'insensitive' };
      }

      const [orders, total] = await Promise.all([
        prisma.order.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
      ]);

      return {
        orders: orders.map(order => ({
          id: order.id,
          email: order.email,
          phone: order.phone || undefined,
          country: order.country || undefined,
          state: order.state || undefined,
          finalAmount: order.finalAmount || undefined,
          status: order.status,
          promoCode: order.promoCode || undefined,
          discount: order.discount || undefined,
          paymentUrl: order.paymentUrl || undefined,
          createdAt: order.createdAt.toISOString()
        })),
        total
      };
    } catch (error) {
      console.error('Error searching orders:', error);
      throw new Error('Failed to search orders');
    }
  }

  async updateOrderStatus(id: string, status: string, paymentId?: string): Promise<boolean> {
    try {
      const updateData: any = { 
        status,
        updatedAt: new Date()
      };

      if (status === 'PAID') {
        updateData.paidAt = new Date();
        if (paymentId) {
          updateData.paymentId = paymentId;
        }
      }

      const order = await prisma.order.update({
        where: { id },
        data: updateData
      });

      // Send notification for status change
      if (status === 'PAID' || status === 'CANCELLED') {
        const notificationData = {
          orderId: order.id,
          type: status === 'PAID' ? 'ORDER_PAID' as const : 'ORDER_CANCELLED' as const,
          orderData: {
            email: order.email,
            phone: order.phone || undefined,
            finalAmount: order.finalAmount || undefined,
            promoCode: order.promoCode || undefined,
            country: order.country || undefined,
            state: order.state || undefined
          }
        };

        await this.telegramService.sendNotification(notificationData);
      }

      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  }

  async updateOrderWithTariff(orderId: string, amount: number, promoCode?: string): Promise<OrderResponse | null> {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId }
      });

      if (!order) return null;

      let discount = 0;
      let promoCodeValid = false;
      let validPromoCode: string | null = null;

      // Validate promo code if provided
      if (promoCode) {
        const validation = await PromoCodeService.validatePromoCode(promoCode);
        if (validation.isValid && validation.discount && validation.discountType) {
          discount = PromoCodeService.calculateDiscount(
            amount, 
            validation.discount, 
            validation.discountType
          );
          promoCodeValid = true;
          validPromoCode = promoCode;

          // Increment promo code usage
          await PromoCodeService.incrementPromoCodeUsage(promoCode);
        }
      }

      const finalAmount = Math.max(0, amount - discount);

      // Update order with tariff, promo code and payment info
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          promoCode: validPromoCode,
          discount,
          finalAmount,
          paymentUrl: this.generatePaymentUrl(finalAmount)
        }
      });

      // Send notification if promo code was used
      if (promoCodeValid) {
        const notificationData = {
          orderId: updatedOrder.id,
          type: 'PROMO_USED' as const,
          orderData: {
            email: updatedOrder.email,
            phone: updatedOrder.phone || undefined,
            finalAmount: updatedOrder.finalAmount || undefined,
            promoCode: updatedOrder.promoCode || undefined,
            country: updatedOrder.country || undefined,
            state: updatedOrder.state || undefined
          }
        };

        await this.telegramService.sendNotification(notificationData);
      }

      return {
        id: updatedOrder.id,
        email: updatedOrder.email,
        phone: updatedOrder.phone || undefined,
        country: updatedOrder.country || undefined,
        state: updatedOrder.state || undefined,
        finalAmount: updatedOrder.finalAmount || undefined,
        status: updatedOrder.status,
        promoCode: updatedOrder.promoCode || undefined,
        discount: updatedOrder.discount || undefined,
        paymentUrl: updatedOrder.paymentUrl || undefined,
        createdAt: updatedOrder.createdAt.toISOString()
      };
    } catch (error) {
      console.error('Error updating order with tariff:', error);
      return null;
    }
  }

  private generatePaymentUrl(amount: number): string {
    // This would integrate with your payment provider
    // For now, returning a placeholder
    return `https://payment.example.com/pay?amount=${amount}&currency=USD&id=${uuidv4()}`;
  }

  async getOrderStats(): Promise<any> {
    try {
      const [totalOrders, totalRevenue, statusStats, countryStats] = await Promise.all([
        prisma.order.count(),
        prisma.order.aggregate({
          _sum: { finalAmount: true },
          where: { status: 'PAID' }
        }),
        prisma.order.groupBy({
          by: ['status'],
          _count: { id: true }
        }),
        prisma.order.groupBy({
          by: ['country'],
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10
        })
      ]);

      return {
        totalOrders,
        totalRevenue: totalRevenue._sum.finalAmount || 0,
        statusStats,
        countryStats
      };
    } catch (error) {
      console.error('Error getting order stats:', error);
      throw new Error('Failed to get order stats');
    }
  }
}