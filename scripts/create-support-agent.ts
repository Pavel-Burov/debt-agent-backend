import { PrismaClient } from '@prisma/client';
import { AuthService } from '../src/services/authService';
import readline from 'readline';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function createSupportAgent() {
  try {
    console.log('🔧 Создание саппорт агента\n');

    const email = await question('Email: ');
    const name = await question('Имя: ');
    const password = await question('Пароль (минимум 6 символов): ');
    
    console.log('\nВыберите роль:');
    console.log('1. AGENT (обычный агент)');
    console.log('2. ADMIN (администратор)');
    console.log('3. SUPERVISOR (супервизор)');
    
    const roleChoice = await question('Роль (1-3): ');
    
    const roles = ['AGENT', 'ADMIN', 'SUPERVISOR'];
    const role = roles[parseInt(roleChoice) - 1] || 'AGENT';

    if (!email || !name || !password) {
      console.error('❌ Все поля обязательны для заполнения');
      process.exit(1);
    }

    if (password.length < 6) {
      console.error('❌ Пароль должен содержать минимум 6 символов');
      process.exit(1);
    }

    // Check if agent already exists
    const existingAgent = await prisma.supportAgent.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingAgent) {
      console.error('❌ Агент с таким email уже существует');
      process.exit(1);
    }

    // Create agent
    const agent = await AuthService.createAgent({
      email,
      name,
      password,
      role
    });

    console.log('\n✅ Саппорт агент успешно создан!');
    console.log(`📧 Email: ${agent.email}`);
    console.log(`👤 Имя: ${agent.name}`);
    console.log(`🔑 Роль: ${agent.role}`);
    console.log(`🆔 ID: ${agent.id}`);
    console.log(`📅 Создан: ${agent.createdAt}`);

  } catch (error) {
    console.error('❌ Ошибка создания агента:', error);
  } finally {
    await prisma.$disconnect();
    rl.close();
  }
}

async function listAgents() {
  try {
    console.log('📋 Список саппорт агентов:\n');

    const agents = await AuthService.getAllAgents();

    if (agents.length === 0) {
      console.log('Агенты не найдены');
      return;
    }

    agents.forEach((agent, index) => {
      console.log(`${index + 1}. ${agent.name} (${agent.email})`);
      console.log(`   Роль: ${agent.role}`);
      console.log(`   Статус: ${agent.isActive ? '✅ Активен' : '❌ Неактивен'}`);
      console.log(`   Создан: ${new Date(agent.createdAt).toLocaleDateString()}`);
      console.log(`   Последний вход: ${agent.lastLogin ? new Date(agent.lastLogin).toLocaleDateString() : 'Никогда'}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Ошибка получения списка агентов:', error);
  }
}

async function main() {
  console.log('🚀 Управление саппорт агентами\n');
  console.log('1. Создать нового агента');
  console.log('2. Показать список агентов');
  console.log('3. Выход');

  const choice = await question('\nВыберите действие (1-3): ');

  switch (choice) {
    case '1':
      await createSupportAgent();
      break;
    case '2':
      await listAgents();
      break;
    case '3':
      console.log('👋 До свидания!');
      break;
    default:
      console.log('❌ Неверный выбор');
  }

  rl.close();
  await prisma.$disconnect();
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { createSupportAgent, listAgents };