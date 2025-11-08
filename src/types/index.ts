export interface CreateOrderRequest {
  email: string;
  phone?: string;
  country?: string;
  state?: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface UpdateOrderTariffRequest {
  amount: number;
  promoCode?: string;
}

export interface OrderResponse {
  id: string;
  email: string;
  phone?: string;
  country?: string;
  state?: string;
  finalAmount?: number;
  status: string;
  promoCode?: string;
  discount?: number;
  paymentUrl?: string;
  createdAt: string;
}

export interface PromoCodeValidation {
  isValid: boolean;
  discount?: number;
  discountType?: string;
  message?: string;
}

export interface SupportChatMessage {
  orderId?: string;
  email?: string;
  phone?: string;
  country?: string;
  state?: string;
  message: string;
  isFromUser: boolean;
  agentId?: string;
}

export interface TelegramNotificationData {
  orderId: string;
  type: 'PROMO_USED' | 'ORDER_CREATED' | 'ORDER_PAID' | 'ORDER_CANCELLED';
  orderData: {
    email: string;
    phone?: string;
    finalAmount?: number;
    promoCode?: string;
    country?: string;
    state?: string;
  };
}