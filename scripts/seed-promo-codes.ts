import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedPromoCodes() {
  try {
    console.log('🌱 Seeding promo codes...');

    const promoCodes = [
      {
        code: 'WELCOME10',
        discount: 10,
        discountType: 'PERCENTAGE' as any,
        maxUses: 100,
        isActive: true,
        expiresAt: new Date('2025-12-31')
      },
      {
        code: 'SAVE50',
        discount: 50,
        discountType: 'FIXED' as any,
        maxUses: 50,
        isActive: true,
        expiresAt: new Date('2025-12-31')
      },
      {
        code: 'FIRST20',
        discount: 20,
        discountType: 'PERCENTAGE' as any,
        maxUses: 200,
        isActive: true,
        expiresAt: new Date('2025-12-31')
      },
      {
        code: 'VIP25',
        discount: 25,
        discountType: 'PERCENTAGE' as any,
        maxUses: null, // unlimited
        isActive: true,
        expiresAt: null // no expiration
      }
    ];

    for (const promoCode of promoCodes) {
      await prisma.promoCode.upsert({
        where: { code: promoCode.code },
        update: promoCode,
        create: promoCode
      });
      console.log(`✅ Created/Updated promo code: ${promoCode.code}`);
    }

    console.log('🎉 Promo codes seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding promo codes:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedPromoCodes();