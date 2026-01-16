import TelegramBot from 'node-telegram-bot-api';
import { TelegramNotificationData } from '../types';
import prisma from '../config/database';

export class TelegramService {
  private bot: TelegramBot;
  private promoChatId: string;
  private generalChatId: string;

  private visitsChatId: string;

  constructor() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN is required');
    }

    this.bot = new TelegramBot(token, { polling: false });
    this.promoChatId = process.env.TELEGRAM_PROMO_CHAT_ID || '';
    this.generalChatId = process.env.TELEGRAM_GENERAL_CHAT_ID || '';
    this.visitsChatId = process.env.TELEGRAM_VISITS_CHAT_ID || '';
  }

  async sendNotification(data: TelegramNotificationData): Promise<void> {
    try {
      const message = this.formatMessage(data);
      const chatId = this.getChatId(data.type);

      if (chatId) {
        await this.bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
        
        // Save notification to database
        await prisma.telegramNotification.create({
          data: {
            orderId: data.orderId,
            type: data.type,
            message,
            sent: true,
            sentAt: new Date()
          }
        });
      }
    } catch (error) {
      console.error('Error sending Telegram notification:', error);
      
      // Save failed notification
      await prisma.telegramNotification.create({
        data: {
          orderId: data.orderId,
          type: data.type,
          message: this.formatMessage(data),
          sent: false
        }
      });
    }
  }

  private formatMessage(data: TelegramNotificationData): string {
    const { orderData, type } = data;
    const countryFlag = this.getCountryFlag(orderData.country);
    
    switch (type) {
      case 'PROMO_USED':
        return `🎫 <b>Промокод использован</b>\n\n` +
               `📧 Email: ${orderData.email}\n` +
               `${orderData.phone ? `📞 Телефон: ${orderData.phone}\n` : ''}` +
               `🏷️ Промокод: ${orderData.promoCode}\n` +
               `💸 Итого: ${orderData.finalAmount || 'Не указано'}\n` +
               `${countryFlag} Страна: ${orderData.country || 'Неизвестно'}\n` +
               `${orderData.state ? `📍 Штат: ${orderData.state}\n` : ''}` +
               `🆔 ID: ${data.orderId}`;

      case 'ORDER_CREATED':
        return `📝 <b>Новый заказ создан</b>\n\n` +
               `📧 Email: ${orderData.email}\n` +
               `${orderData.phone ? `📞 Телефон: ${orderData.phone}\n` : ''}` +
               `${orderData.promoCode ? `🏷️ Промокод: ${orderData.promoCode}\n` : ''}` +
               `${countryFlag} Страна: ${orderData.country || 'Неизвестно'}\n` +
               `${orderData.state ? `📍 Штат: ${orderData.state}\n` : ''}` +
               `🆔 ID: ${data.orderId}`;

      case 'ORDER_PAID':
        return `✅ <b>Заказ оплачен</b>\n\n` +
               `📧 Email: ${orderData.email}\n` +
               `${orderData.phone ? `📞 Телефон: ${orderData.phone}\n` : ''}` +
               `💰 Сумма: ${orderData.finalAmount || 'Не указано'}\n` +
               `${orderData.promoCode ? `🏷️ Промокод: ${orderData.promoCode}\n` : ''}` +
               `${countryFlag} Страна: ${orderData.country || 'Неизвестно'}\n` +
               `${orderData.state ? `📍 Штат: ${orderData.state}\n` : ''}` +
               `🆔 ID: ${data.orderId}`;

      case 'ORDER_CANCELLED':
        return `❌ <b>Заказ отменен</b>\n\n` +
               `📧 Email: ${orderData.email}\n` +
               `${orderData.phone ? `📞 Телефон: ${orderData.phone}\n` : ''}` +
               `💰 Сумма: ${orderData.finalAmount || 'Не указано'}\n` +
               `${countryFlag} Страна: ${orderData.country || 'Неизвестно'}\n` +
               `${orderData.state ? `📍 Штат: ${orderData.state}\n` : ''}` +
               `🆔 ID: ${data.orderId}`;

      case 'SITE_VISIT':
        return `👁️ <b>Новое посещение сайта</b>\n\n` +
               `🌐 IP: <code>${data.clientIP || 'Неизвестно'}</code>\n` +
               `${countryFlag} Страна: ${orderData.country || 'Неизвестно'}\n` +
               `${orderData.state ? `📍 Штат: ${orderData.state}\n` : ''}` +
               `${orderData.email ? `📄 Страница: ${orderData.email}\n` : ''}` +
               `${orderData.phone ? `🔗 Referrer: ${orderData.phone}\n` : ''}` +
               `${data.userAgent ? `🖥️ User-Agent: <code>${data.userAgent}</code>\n` : ''}` +
               `🕐 Время: ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })}`;

      default:
        return `📊 Уведомление по заказу ${data.orderId}`;
    }
  }

  private getChatId(type: string): string {
    switch (type) {
      case 'PROMO_USED':
        return this.promoChatId;
      case 'SITE_VISIT':
        return this.visitsChatId;
      default:
        return this.generalChatId;
    }
  }

  private getCountryFlag(country?: string): string {
    const flags: { [key: string]: string } = {
      'US': '🇺🇸',
      'RU': '🇷🇺',
      'UA': '🇺🇦',
      'DE': '🇩🇪',
      'FR': '🇫🇷',
      'GB': '🇬🇧',
      'CA': '🇨🇦',
      'AU': '🇦🇺',
      'JP': '🇯🇵',
      'CN': '🇨🇳',
      'IN': '🇮🇳',
      'BR': '🇧🇷',
      'MX': '🇲🇽',
      'ES': '🇪🇸',
      'IT': '🇮🇹',
      'NL': '🇳🇱',
      'SE': '🇸🇪',
      'NO': '🇳🇴',
      'DK': '🇩🇰',
      'FI': '🇫🇮'
    };
    
    return country ? (flags[country] || '🌍') : '🌍';
  }

  async sendDailyStats(): Promise<void> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const stats = await prisma.order.groupBy({
        by: ['status', 'country'],
        where: {
          createdAt: {
            gte: today
          }
        },
        _count: {
          id: true
        },
        _sum: {
          finalAmount: true
        }
      });

      const message = this.formatDailyStats(stats);
      
      if (this.generalChatId) {
        await this.bot.sendMessage(this.generalChatId, message, { parse_mode: 'HTML' });
      }
    } catch (error) {
      console.error('Error sending daily stats:', error);
    }
  }

  private formatDailyStats(stats: any[]): string {
    let message = `📊 <b>Статистика за сегодня</b>\n\n`;
    
    const totalOrders = stats.reduce((sum, stat) => sum + stat._count.id, 0);
    const totalAmount = stats.reduce((sum, stat) => sum + (stat._sum.finalAmount || 0), 0);
    
    message += `📝 Всего заказов: ${totalOrders}\n`;
    message += `💰 Общая сумма: ${totalAmount.toFixed(2)}\n\n`;
    
    const byStatus = stats.reduce((acc, stat) => {
      acc[stat.status] = (acc[stat.status] || 0) + stat._count.id;
      return acc;
    }, {});
    
    message += `<b>По статусам:</b>\n`;
    Object.entries(byStatus).forEach(([status, count]) => {
      const emoji = status === 'PAID' ? '✅' : status === 'PENDING' ? '⏳' : '❌';
      message += `${emoji} ${status}: ${count}\n`;
    });
    
    const byCountry = stats.reduce((acc, stat) => {
      const country = stat.country || 'Unknown';
      acc[country] = (acc[country] || 0) + stat._count.id;
      return acc;
    }, {});
    
    if (Object.keys(byCountry).length > 0) {
      message += `\n<b>По странам:</b>\n`;
      Object.entries(byCountry)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 5)
        .forEach(([country, count]) => {
          const flag = this.getCountryFlag(country);
          message += `${flag} ${country}: ${count}\n`;
        });
    }
    
    return message;
  }
}
