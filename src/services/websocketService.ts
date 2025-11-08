import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { AuthService } from './authService';
import { SupportService } from './supportService';

export class WebSocketService {
  private io: SocketIOServer;
  private supportService: SupportService;
  private connectedAgents: Map<string, string> = new Map(); // agentId -> socketId
  private connectedUsers: Map<string, string> = new Map(); // orderId -> socketId

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "*",
        methods: ["GET", "POST"]
      }
    });

    this.supportService = new SupportService();
    this.setupSocketHandlers();
  }

  private setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`Socket connected: ${socket.id}`);

      // Agent authentication
      socket.on('agent:authenticate', async (data) => {
        try {
          const { token } = data;
          const payload = AuthService.verifyToken(token);
          
          if (!payload) {
            socket.emit('auth:error', { message: 'Invalid token' });
            return;
          }

          // Join agent to support room
          socket.join('support-agents');
          this.connectedAgents.set(payload.agentId, socket.id);
          
          socket.data.agent = payload;
          socket.emit('auth:success', { 
            message: 'Authenticated successfully',
            agent: payload 
          });

          // Send pending chats to agent
          this.sendPendingChats(socket);
          
          console.log(`Agent ${payload.email} connected`);
        } catch (error) {
          console.error('Agent auth error:', error);
          socket.emit('auth:error', { message: 'Authentication failed' });
        }
      });

      // User joins order chat
      socket.on('user:join', async (data) => {
        try {
          const { orderId, email } = data;
          
          if (!orderId || !email) {
            socket.emit('error', { message: 'Order ID and email required' });
            return;
          }

          // Verify order exists and belongs to user
          const order = await this.supportService.getOrderWithMessages(orderId);
          if (!order || order.email !== email) {
            socket.emit('error', { message: 'Order not found or access denied' });
            return;
          }

          socket.join(`order:${orderId}`);
          this.connectedUsers.set(orderId, socket.id);
          socket.data.orderId = orderId;
          socket.data.email = email;

          socket.emit('chat:joined', { 
            orderId,
            messages: order.messages 
          });

          // Notify agents about user joining
          socket.to('support-agents').emit('user:joined', {
            orderId,
            email,
            order: {
              id: order.id,
              email: order.email,
              status: order.status,
              finalAmount: order.finalAmount
            }
          });

          console.log(`User ${email} joined order ${orderId}`);
        } catch (error) {
          console.error('User join error:', error);
          socket.emit('error', { message: 'Failed to join chat' });
        }
      });

      // Send message from user
      socket.on('user:message', async (data) => {
        try {
          const { message } = data;
          const orderId = socket.data.orderId;
          const email = socket.data.email;

          if (!orderId || !email || !message) {
            socket.emit('error', { message: 'Invalid message data' });
            return;
          }

          // Save message to database
          const success = await this.supportService.addMessage({
            orderId,
            message,
            isFromUser: true
          });

          if (!success) {
            socket.emit('error', { message: 'Failed to send message' });
            return;
          }

          const messageData = {
            orderId,
            message,
            isFromUser: true,
            timestamp: new Date().toISOString(),
            email
          };

          // Send to user
          socket.emit('message:sent', messageData);

          // Send to agents
          socket.to('support-agents').emit('user:message', messageData);

          console.log(`Message from user ${email} in order ${orderId}`);
        } catch (error) {
          console.error('User message error:', error);
          socket.emit('error', { message: 'Failed to send message' });
        }
      });

      // Send message from agent
      socket.on('agent:message', async (data) => {
        try {
          const { orderId, message } = data;
          const agent = socket.data.agent;

          if (!agent || !orderId || !message) {
            socket.emit('error', { message: 'Invalid message data' });
            return;
          }

          // Save message to database
          const success = await this.supportService.addMessage({
            orderId,
            message,
            isFromUser: false,
            agentId: agent.agentId
          });

          if (!success) {
            socket.emit('error', { message: 'Failed to send message' });
            return;
          }

          const messageData = {
            orderId,
            message,
            isFromUser: false,
            timestamp: new Date().toISOString(),
            agent: {
              id: agent.agentId,
              name: agent.email
            }
          };

          // Send to user in order room
          socket.to(`order:${orderId}`).emit('agent:message', messageData);

          // Send to other agents
          socket.to('support-agents').emit('agent:message', messageData);

          // Confirm to sender
          socket.emit('message:sent', messageData);

          console.log(`Message from agent ${agent.email} to order ${orderId}`);
        } catch (error) {
          console.error('Agent message error:', error);
          socket.emit('error', { message: 'Failed to send message' });
        }
      });

      // Agent joins specific order chat
      socket.on('agent:join-order', async (data) => {
        try {
          const { orderId } = data;
          const agent = socket.data.agent;

          if (!agent || !orderId) {
            socket.emit('error', { message: 'Invalid data' });
            return;
          }

          socket.join(`order:${orderId}`);
          
          // Get order with messages
          const order = await this.supportService.getOrderWithMessages(orderId);
          if (order) {
            socket.emit('order:joined', {
              orderId,
              order,
              messages: order.messages
            });
          }

          console.log(`Agent ${agent.email} joined order ${orderId}`);
        } catch (error) {
          console.error('Agent join order error:', error);
          socket.emit('error', { message: 'Failed to join order' });
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
        
        // Remove from connected agents
        for (const [agentId, socketId] of this.connectedAgents.entries()) {
          if (socketId === socket.id) {
            this.connectedAgents.delete(agentId);
            break;
          }
        }

        // Remove from connected users
        for (const [orderId, socketId] of this.connectedUsers.entries()) {
          if (socketId === socket.id) {
            this.connectedUsers.delete(orderId);
            // Notify agents about user leaving
            socket.to('support-agents').emit('user:left', { orderId });
            break;
          }
        }
      });
    });
  }

  private async sendPendingChats(socket: any) {
    try {
      const recentChats = await this.supportService.getRecentChats(20);
      socket.emit('chats:recent', recentChats);
    } catch (error) {
      console.error('Error sending pending chats:', error);
    }
  }

  // Public methods for external use
  public notifyAgentsNewOrder(orderData: any) {
    this.io.to('support-agents').emit('order:new', orderData);
  }

  public notifyOrderStatusChange(orderId: string, status: string) {
    this.io.to(`order:${orderId}`).emit('order:status-changed', { orderId, status });
    this.io.to('support-agents').emit('order:status-changed', { orderId, status });
  }

  public getConnectedAgentsCount(): number {
    return this.connectedAgents.size;
  }

  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }
}