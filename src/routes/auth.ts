import { Router } from 'express';
import { AuthService } from '../services/authService';
import { authenticateToken, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import Joi from 'joi';

const router = Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Авторизация саппорт агента
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email агента
 *               password:
 *                 type: string
 *                 description: Пароль
 *           example:
 *             email: "agent@example.com"
 *             password: "password123"
 *     responses:
 *       200:
 *         description: Успешная авторизация
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                     agent:
 *                       type: object
 *       401:
 *         description: Неверные учетные данные
 */
router.post('/login', async (req, res) => {
  try {
    const schema = Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required()
    });

    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: error.details[0].message
      });
    }

    const { email, password } = req.body;
    const result = await AuthService.login(email, password);

    if (!result) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Получить информацию о текущем агенте
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Информация об агенте
 *       401:
 *         description: Не авторизован
 */
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const agent = await AuthService.getAgentById(req.agent!.agentId);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    res.json({
      success: true,
      data: agent
    });
  } catch (error) {
    console.error('Get agent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get agent info'
    });
  }
});

/**
 * @swagger
 * /auth/agents:
 *   get:
 *     summary: Получить список всех агентов (только для админов)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список агентов
 *       403:
 *         description: Недостаточно прав
 */
router.get('/agents', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const agents = await AuthService.getAllAgents();
    
    res.json({
      success: true,
      data: agents
    });
  } catch (error) {
    console.error('Get agents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get agents'
    });
  }
});

/**
 * @swagger
 * /auth/agents:
 *   post:
 *     summary: Создать нового агента (только для админов)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, name, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               name:
 *                 type: string
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [AGENT, ADMIN, SUPERVISOR]
 *                 default: AGENT
 *     responses:
 *       201:
 *         description: Агент создан
 *       400:
 *         description: Ошибка валидации
 *       403:
 *         description: Недостаточно прав
 */
router.post('/agents', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const schema = Joi.object({
      email: Joi.string().email().required(),
      name: Joi.string().min(2).required(),
      password: Joi.string().min(6).required(),
      role: Joi.string().valid('AGENT', 'ADMIN', 'SUPERVISOR').default('AGENT')
    });

    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: error.details[0].message
      });
    }

    const agent = await AuthService.createAgent(req.body);
    
    res.status(201).json({
      success: true,
      data: agent
    });
  } catch (error) {
    console.error('Create agent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create agent'
    });
  }
});

/**
 * @swagger
 * /auth/agents/{id}:
 *   patch:
 *     summary: Обновить агента (только для админов)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               role:
 *                 type: string
 *                 enum: [AGENT, ADMIN, SUPERVISOR]
 *               isActive:
 *                 type: boolean
 *               password:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Агент обновлен
 *       404:
 *         description: Агент не найден
 *       403:
 *         description: Недостаточно прав
 */
router.patch('/agents/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const schema = Joi.object({
      name: Joi.string().min(2).optional(),
      email: Joi.string().email().optional(),
      role: Joi.string().valid('AGENT', 'ADMIN', 'SUPERVISOR').optional(),
      isActive: Joi.boolean().optional(),
      password: Joi.string().min(6).optional()
    });

    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: error.details[0].message
      });
    }

    const updated = await AuthService.updateAgent(req.params.id, req.body);
    
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    res.json({
      success: true,
      message: 'Agent updated successfully'
    });
  } catch (error) {
    console.error('Update agent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update agent'
    });
  }
});

export default router;