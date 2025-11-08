import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Debt Cancellation API',
      version: '1.0.0',
      description: 'MVP backend для сайта по отмене долгов',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        Order: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'Уникальный ID заказа'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email пользователя'
            },
            amount: {
              type: 'number',
              description: 'Изначальная сумма заказа'
            },
            finalAmount: {
              type: 'number',
              description: 'Финальная сумма после скидки'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'],
              description: 'Статус заказа'
            },
            promoCode: {
              type: 'string',
              description: 'Использованный промокод'
            },
            discount: {
              type: 'number',
              description: 'Размер скидки'
            },
            paymentUrl: {
              type: 'string',
              description: 'Ссылка для оплаты'
            },
            country: {
              type: 'string',
              description: 'Страна пользователя'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Дата создания заказа'
            }
          }
        },
        CreateOrderRequest: {
          type: 'object',
          required: ['email', 'amount'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              description: 'Email пользователя'
            },
            amount: {
              type: 'number',
              minimum: 0.01,
              description: 'Сумма заказа'
            },
            promoCode: {
              type: 'string',
              description: 'Промокод (опционально)'
            }
          }
        },
        PromoCodeValidation: {
          type: 'object',
          properties: {
            isValid: {
              type: 'boolean',
              description: 'Валиден ли промокод'
            },
            discount: {
              type: 'number',
              description: 'Размер скидки'
            },
            discountType: {
              type: 'string',
              enum: ['PERCENTAGE', 'FIXED'],
              description: 'Тип скидки'
            },
            message: {
              type: 'string',
              description: 'Сообщение об ошибке (если промокод невалиден)'
            }
          }
        },
        SupportMessage: {
          type: 'object',
          required: ['orderId', 'message'],
          properties: {
            orderId: {
              type: 'string',
              format: 'uuid',
              description: 'ID заказа'
            },
            message: {
              type: 'string',
              minLength: 1,
              maxLength: 1000,
              description: 'Текст сообщения'
            },
            isFromUser: {
              type: 'boolean',
              default: true,
              description: 'От пользователя или от саппорта'
            }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              description: 'Успешность операции'
            },
            message: {
              type: 'string',
              description: 'Сообщение'
            },
            data: {
              type: 'object',
              description: 'Данные ответа'
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              description: 'Описание ошибки'
            },
            details: {
              type: 'string',
              description: 'Дополнительные детали ошибки'
            }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.ts']
};

const specs = swaggerJsdoc(options);

export { swaggerUi, specs };