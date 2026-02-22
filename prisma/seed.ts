import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole, VehicleType } from '@prisma/client';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env['DATABASE_URL'],
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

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
  await prisma.user.deleteMany();

  // ─── Admin ─────────────────────────────────────
  // vizgoAuthId = identifiant fictif pour le dev (sera remplacé par les vrais IDs Vizyo Auth)
  const admin = await prisma.user.create({
    data: {
      vizgoAuthId: 'vizyo_dev_admin_001',
      email: 'admin@livrasante.fr',
      displayName: 'Admin LivraSanté',
      phone: '+33600000001',
      role: UserRole.ADMIN,
      isVerified: true,
    },
  });
  console.log(`  ✅ Admin: ${admin.email}`);

  // ─── Client ────────────────────────────────────
  const clientUser = await prisma.user.create({
    data: {
      vizgoAuthId: 'vizyo_dev_client_001',
      email: 'test-new@example.com',
      displayName: 'Client Test',
      phone: '+33600000002',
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

  // Accurate GPS coordinates (geocoded via api-adresse.data.gouv.fr)
  const address = await prisma.address.create({
    data: {
      clientId: client.id,
      label: 'Domicile',
      street: '12 Rue de la Paix',
      city: 'Paris',
      postalCode: '75002',
      lat: 48.8689, // Real coords for 12 Rue de la Paix, Paris
      lng: 2.3308,
      isDefault: true,
    },
  });

  await prisma.address.create({
    data: {
      clientId: client.id,
      label: 'Bureau',
      street: '125 chemin de Tucaut',
      city: 'Toulouse',
      postalCode: '31100',
      lat: 43.5682, // Real coords for Chemin de Tucaut, Toulouse-Lardenne
      lng: 1.3802,
      isDefault: false,
    },
  });
  console.log(
    `  ✅ Client: ${clientUser.email} (${client.firstName} ${client.lastName})`,
  );

  // ─── Pharmacy ──────────────────────────────────
  const pharmacyUser = await prisma.user.create({
    data: {
      vizgoAuthId: 'vizyo_dev_pharma_001',
      email: 'pharma@test.fr',
      displayName: 'Pharmacie du Centre',
      phone: '+33600000003',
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
        price: 6.9,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacy.id,
        name: 'Spray nasal Physiomer',
        description: 'Eau de mer hypertonique - 135ml',
        category: 'Nez & Gorge',
        price: 8.5,
        inStock: false,
      },
    }),
  ]);
  console.log(`  ✅ ${products.length} produits créés (Pharmacie du Centre)`);

  // ─── Pharmacy Toulouse ───────────────────────────
  const pharmacyUser2 = await prisma.user.create({
    data: {
      vizgoAuthId: 'vizyo_dev_pharma_002',
      email: 'pharma2@test.fr',
      displayName: 'Pharmacie Toulouse Capitole',
      phone: '+33561123456',
      role: UserRole.PHARMACY,
      isVerified: true,
    },
  });

  const pharmacyToulouse = await prisma.pharmacy.create({
    data: {
      userId: pharmacyUser2.id,
      name: 'Pharmacie Toulouse Capitole',
      siret: '98765432109876',
      address: '8 Place du Capitole',
      city: 'Toulouse',
      postalCode: '31000',
      lat: 43.6045,
      lng: 1.444,
      phone: '+33561123456',
      isValidated: true,
      isOnline: true,
      openingHours: {
        lundi: { open: '08:00', close: '20:00' },
        mardi: { open: '08:00', close: '20:00' },
        mercredi: { open: '08:00', close: '20:00' },
        jeudi: { open: '08:00', close: '20:00' },
        vendredi: { open: '08:00', close: '20:00' },
        samedi: { open: '09:00', close: '18:00' },
        dimanche: null,
      },
    },
  });
  console.log(`  ✅ Pharmacie: ${pharmacyToulouse.name}`);

  // ─── Products Toulouse ───────────────────────────
  const productsToulouse = await Promise.all([
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Ibuprofène 400mg',
        description: 'Anti-inflammatoire - Boîte de 10 comprimés',
        category: 'Douleur & Fièvre',
        price: 3.25,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Doliprane 500mg',
        description: 'Paracétamol 500mg - Boîte de 16 comprimés',
        category: 'Douleur & Fièvre',
        price: 1.95,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Gaviscon Menthe',
        description: 'Suspension buvable - 250ml',
        category: 'Digestion',
        price: 7.2,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Strepsils Miel Citron',
        description: 'Pastilles pour la gorge - 24 pastilles',
        category: 'Nez & Gorge',
        price: 5.8,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Magnésium B6',
        description: 'Comprimés pelliculés - 60 comprimés',
        category: 'Vitamines',
        price: 9.5,
        inStock: true,
      },
    }),
    prisma.product.create({
      data: {
        pharmacyId: pharmacyToulouse.id,
        name: 'Crème solaire SPF50',
        description: 'Protection haute - 50ml',
        category: 'Hygiène & Beauté',
        price: 12.9,
        inStock: true,
      },
    }),
  ]);
  console.log(
    `  ✅ ${productsToulouse.length} produits créés (Pharmacie Toulouse)`,
  );

  // ─── Driver ────────────────────────────────────
  const driverUser = await prisma.user.create({
    data: {
      vizgoAuthId: 'vizyo_dev_driver_001',
      email: 'livreur@test.fr',
      displayName: 'Karim Benali',
      phone: '+33600000004',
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
      deliveryFee: 2.9,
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
      { key: 'delivery_fee_base', value: 2.9 },
      { key: 'platform_fee_percent', value: 10 },
      { key: 'driver_payout_percent', value: 80 },
      { key: 'max_delivery_radius_km', value: 15 },
      { key: 'mission_timeout_seconds', value: 60 },
    ],
  });
  console.log('  ✅ Paramètres globaux créés');

  console.log('\n🎉 Seed terminé avec succès !');
  console.log('\n📋 Comptes de test (DB locale uniquement) :');
  console.log('  ⚠️  Ces comptes ont des vizgoAuthId fictifs.');
  console.log(
    "  ⚠️  Pour tester login, inscrivez-les d'abord via POST /api/v1/auth/register",
  );
  console.log('  Admin:     admin@livrasante.fr / AdminAdmin123!');
  console.log('  Client:    test-new@example.com / ClientTest123!');
  console.log('  Pharmacie: pharma@test.fr / PharmaTest123! (Paris)');
  console.log('  Pharmacie: pharma2@test.fr / PharmaTest123! (Toulouse)');
  console.log('  Livreur:   livreur@test.fr / DriverTest123!');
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
