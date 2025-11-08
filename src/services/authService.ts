import bcrypt from 'bcryptjs';
import prisma from '../config/database';

const jwt = require('jsonwebtoken');

export interface AuthPayload {
  agentId: string;
  email: string;
  role: string;
}

export class AuthService {
  private static JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
  private static JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateToken(payload: AuthPayload): string {
    return jwt.sign(
      payload as object, 
      this.JWT_SECRET as string, 
      { expiresIn: this.JWT_EXPIRES_IN }
    );
  }

  static verifyToken(token: string): AuthPayload | null {
    try {
      return jwt.verify(token, this.JWT_SECRET as string) as AuthPayload;
    } catch (error) {
      return null;
    }
  }

  static async login(email: string, password: string): Promise<{ token: string; agent: any } | null> {
    try {
      const agent = await prisma.supportAgent.findUnique({
        where: { email: email.toLowerCase() }
      });

      if (!agent || !agent.isActive) {
        return null;
      }

      const isPasswordValid = await this.comparePassword(password, agent.password);
      if (!isPasswordValid) {
        return null;
      }

      // Update last login
      await prisma.supportAgent.update({
        where: { id: agent.id },
        data: { lastLogin: new Date() }
      });

      const payload: AuthPayload = {
        agentId: agent.id,
        email: agent.email,
        role: agent.role
      };

      const token = this.generateToken(payload);

      return {
        token,
        agent: {
          id: agent.id,
          email: agent.email,
          name: agent.name,
          role: agent.role,
          lastLogin: new Date()
        }
      };
    } catch (error) {
      console.error('Login error:', error);
      return null;
    }
  }

  static async createAgent(data: {
    email: string;
    name: string;
    password: string;
    role?: string;
  }): Promise<any> {
    try {
      const hashedPassword = await this.hashPassword(data.password);
      
      const agent = await prisma.supportAgent.create({
        data: {
          email: data.email.toLowerCase(),
          name: data.name,
          password: hashedPassword,
          role: (data.role as any) || 'AGENT'
        }
      });

      return {
        id: agent.id,
        email: agent.email,
        name: agent.name,
        role: agent.role,
        isActive: agent.isActive,
        createdAt: agent.createdAt
      };
    } catch (error) {
      console.error('Create agent error:', error);
      throw new Error('Failed to create agent');
    }
  }

  static async getAgentById(id: string): Promise<any | null> {
    try {
      const agent = await prisma.supportAgent.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLogin: true
        }
      });

      return agent;
    } catch (error) {
      console.error('Get agent error:', error);
      return null;
    }
  }

  static async getAllAgents(): Promise<any[]> {
    try {
      const agents = await prisma.supportAgent.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLogin: true
        },
        orderBy: { createdAt: 'desc' }
      });

      return agents;
    } catch (error) {
      console.error('Get all agents error:', error);
      return [];
    }
  }

  static async updateAgent(id: string, data: {
    name?: string;
    email?: string;
    role?: string;
    isActive?: boolean;
    password?: string;
  }): Promise<boolean> {
    try {
      const updateData: any = {};
      
      if (data.name) updateData.name = data.name;
      if (data.email) updateData.email = data.email.toLowerCase();
      if (data.role) updateData.role = data.role;
      if (typeof data.isActive === 'boolean') updateData.isActive = data.isActive;
      if (data.password) updateData.password = await this.hashPassword(data.password);

      await prisma.supportAgent.update({
        where: { id },
        data: updateData
      });

      return true;
    } catch (error) {
      console.error('Update agent error:', error);
      return false;
    }
  }
}