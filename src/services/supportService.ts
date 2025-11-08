import prisma from '../config/database';
import { SupportChatMessage } from '../types';

export class SupportService {
  async addMessage(data: SupportChatMessage): Promise<boolean> {
    try {
      await prisma.supportChat.create({
        data: {
          orderId: data.orderId || null,
          email: data.email || null,
          phone: data.phone || null,
          country: data.country || null,
          state: data.state || null,
          message: data.message,
          isFromUser: data.isFromUser,
          agentId: data.agentId || null
        }
      });
      return true;
    } catch (error) {
      console.error('Error adding support message:', error);
      return false;
    }
  }

  async getOrderMessages(orderId: string): Promise<any[]> {
    try {
      const messages = await prisma.supportChat.findMany({
        where: { orderId },
        orderBy: { createdAt: 'asc' }
      });

      return messages.map((msg: any) => ({
        id: msg.id,
        message: msg.message,
        isFromUser: msg.isFromUser,
        agentId: msg.agentId,
        createdAt: msg.createdAt.toISOString()
      }));
    } catch (error) {
      console.error('Error getting order messages:', error);
      return [];
    }
  }

  async getOrderWithMessages(orderId: string): Promise<any> {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          supportChats: {
            orderBy: { createdAt: 'asc' },
            include: {
              agent: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          }
        }
      });

      if (!order) return null;

      return {
        id: order.id,
        email: order.email,
        phone: order.phone,
        country: order.country,
        state: order.state,
        finalAmount: order.finalAmount,
        status: order.status,
        promoCode: order.promoCode,
        discount: order.discount,
        createdAt: order.createdAt.toISOString(),
        messages: order.supportChats.map((msg: any) => ({
          id: msg.id,
          message: msg.message,
          isFromUser: msg.isFromUser,
          agentId: msg.agentId,
          agent: msg.agent,
          createdAt: msg.createdAt.toISOString()
        }))
      };
    } catch (error) {
      console.error('Error getting order with messages:', error);
      return null;
    }
  }

  async getRecentChats(limit: number = 50): Promise<any[]> {
    try {
      const recentChats = await prisma.supportChat.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              email: true,
              phone: true,
              country: true,
              state: true,
              status: true,
              finalAmount: true
            }
          }
        }
      });

      return recentChats.map((chat: any) => ({
        id: chat.id,
        orderId: chat.orderId,
        email: chat.email || chat.order?.email,
        phone: chat.phone || chat.order?.phone,
        country: chat.country || chat.order?.country,
        state: chat.state || chat.order?.state,
        message: chat.message,
        isFromUser: chat.isFromUser,
        createdAt: chat.createdAt.toISOString(),
        order: chat.order ? {
          email: chat.order.email,
          phone: chat.order.phone,
          country: chat.order.country,
          state: chat.order.state,
          status: chat.order.status,
          finalAmount: chat.order.finalAmount
        } : null
      }));
    } catch (error) {
      console.error('Error getting recent chats:', error);
      return [];
    }
  }
}