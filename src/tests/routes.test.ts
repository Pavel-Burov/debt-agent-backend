import request from 'supertest';
import app from '../index';

// Mock services to avoid database dependencies
jest.mock('../services/orderService');
jest.mock('../services/promoCodeService');
jest.mock('../services/supportService');
jest.mock('../services/telegramService');

describe('API Routes', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('service', 'debt-cancellation-backend');
    });
  });

  describe('Orders API', () => {
    it('should validate required fields for order creation', async () => {
      const response = await request(app)
        .post('/api/orders')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Validation error');
    });

    it('should validate email format', async () => {
      const response = await request(app)
        .post('/api/orders')
        .send({
          email: 'invalid-email',
          amount: 100
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate positive amount', async () => {
      const response = await request(app)
        .post('/api/orders')
        .send({
          email: 'test@example.com',
          amount: -10
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Promo Codes API', () => {
    it('should validate promo code request', async () => {
      const response = await request(app)
        .post('/api/promo/validate')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Validation error');
    });
  });

  describe('Support API', () => {
    it('should validate support message request', async () => {
      const response = await request(app)
        .post('/api/support/messages')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate UUID format for orderId', async () => {
      const response = await request(app)
        .post('/api/support/messages')
        .send({
          orderId: 'invalid-uuid',
          message: 'Test message'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown-route')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Route not found');
    });
  });
});