import { PrismaClient, UserRole, VehicleType } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as crypto from 'crypto';

const pool = new pg.Pool({
  connectionString: process.env['DATABASE_URL'],
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Simple hash for dev seeds (NOT for production)
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Clean existing data ───────────────────────
  await prisma.auditLog.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.address.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.pharmacy.deleteMany();
  await prisma.client.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // ─── Admin ─────────────────────────────────────
  const admin = await prisma.user.create({
    data: {
      email: 'admin@livrasante.fr',
      phone: '+33600000001',
      passwordHash: hashPassword('Admin123!'),
      role: UserRole.ADMIN,
      isVerified: true,
    },
  });
  console.log(`  ✅ Admin: ${admin.email}`);

  // ─── Client ────────────────────────────────────
  const clientUser = await prisma.user.create({
    data: {
      email: 'client@test.fr',
      phone: '+33600000002',
      passwordHash: hashPassword('Client123!'),
      role: UserRole.CLIENT,
      isVerified: true,
    },
  });

  const client = await prisma.client.create({
    data: {
      userId: clientUser.id,
      firstName: 'Marie',
      lastName: 'Dupont',
    },
  });

  const address = await prisma.address.create({
    data: {
      clientId: client.id,
      label: 'Domicile',
      street: '12 Rue de la Paix',
      city: 'Paris',
      postalCode: '75002',
      lat: 48.8698,
      lng: 2.3311,
      isDefault: true,
    },
  });
  console.log(`  ✅ Client: ${clientUser.email} (${client.firstName} ${client.lastName})`);

  // ─── Pharmacy ──────────────────────────────────
  const pharmacyUser = await prisma.user.create({
    data: {
      email: 'pharma@test.fr',
      phone: '+33600000003',
      passwordHash: hashPassword('Pharma123!'),
      role: UserRole.PHARMACY,
      isVerified: true,
    },
  });

  const pharmacy = await prisma.pharmacy.create({
    data: {
      userId: pharmacyUser.id,
      name: 'Pharmacie du Centre',
      siret: '12345678901234',
      address: '45 Avenue des Champs-Élysées',
      city: 'Paris',
      postalCode: '75008',
      lat: 48.8698,
      lng: 2.3075,
      phone: '+33145678900',
      isValidated: true,
      isOnline: true,
      openingHours: {
        lundi: { open: '08:30', close: '19:30' },
        mardi: { open: '08:30', close: '19:30' },
        mercredi: { open: '08:30', close: '19:30' },
        jeudi: { open: '08:30', close: '19:30' },
        vendredi: { open: '08:30', close: '19:30' },
        samedi: { open: '09:00', close: '13:00' },
        dimanche: null,
      },
    },
  });
  console.log(`  ✅ Pharmacie: ${pharmacy.name}`);

  // ─── Products ──────────────────────────────────
  const products = await Promise.all([
    prisma.product.create({
      data: {
        pharmacyId: pharmacy.id,
        name: 'Doliprane 1000mg',
        description: 'Paracétamol 1000mg - Boîte de 8 comprimés',
        category: 'Douleur & Fièvre',
        price: 2.18,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacy.id,
        name: 'Smecta',
        description: 'Poudre pour suspension buvable - 12 sachets',
        category: 'Digestion',
        price: 5.49,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacy.id,
        name: 'Vitamines C 1000mg',
        description: 'Comprimés effervescents - 20 comprimés',
        category: 'Vitamines',
        price: 6.90,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacy.id,
        name: 'Spray nasal Physiomer',
        description: 'Eau de mer hypertonique - 135ml',
        category: 'Nez & Gorge',
        price: 8.50,
        inStock: false,
      },
    }),
  ]);
  console.log(`  ✅ ${products.length} produits créés`);

  // ─── Driver ────────────────────────────────────
  const driverUser = await prisma.user.create({
    data: {
      email: 'livreur@test.fr',
      phone: '+33600000004',
      passwordHash: hashPassword('Driver123!'),
      role: UserRole.DRIVER,
      isVerified: true,
    },
  });

  const driver = await prisma.driver.create({
    data: {
      userId: driverUser.id,
      firstName: 'Karim',
      lastName: 'Benali',
      vehicleType: VehicleType.SCOOTER,
      isValidated: true,
      isAvailable: true,
      currentLat: 48.8566,
      currentLng: 2.3522,
    },
  });
  console.log(`  ✅ Livreur: ${driver.firstName} ${driver.lastName}`);

  // ─── Sample Order ──────────────────────────────
  const order = await prisma.order.create({
    data: {
      clientId: client.id,
      pharmacyId: pharmacy.id,
      driverId: driver.id,
      addressId: address.id,
      status: 'DELIVERED',
      totalAmount: 7.67,
      deliveryFee: 2.90,
      platformFee: 0.77,
      deliveredAt: new Date('2026-02-19T14:30:00Z'),
      items: {
        create: [
          {
            productId: products[0].id,
            label: products[0].name,
            quantity: 1,
            unitPrice: products[0].price,
          },
          {
            productId: products[1].id,
            label: products[1].name,
            quantity: 1,
            unitPrice: products[1].price,
          },
        ],
      },
    },
  });
  console.log(`  ✅ Commande exemple: ${order.id} (DELIVERED)`);

  // ─── Settings ──────────────────────────────────
  await prisma.setting.createMany({
    data: [
      { key: 'delivery_fee_base', value: 2.90 },
      { key: 'platform_fee_percent', value: 10 },
      { key: 'driver_payout_percent', value: 80 },
      { key: 'max_delivery_radius_km', value: 15 },
      { key: 'mission_timeout_seconds', value: 60 },
    ],
  });
  console.log('  ✅ Paramètres globaux créés');

  console.log('\n🎉 Seed terminé avec succès !');
  console.log('\n📋 Comptes de test :');
  console.log('  Admin:     admin@livrasante.fr / Admin123!');
  console.log('  Client:    client@test.fr / Client123!');
  console.log('  Pharmacie: pharma@test.fr / Pharma123!');
  console.log('  Livreur:   livreur@test.fr / Driver123!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
