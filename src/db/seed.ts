import { connectDB } from '../config/db';
import { Service, CoinPackage, User, Wallet, Mechanic } from '../models';
import { hashPassword } from '../utils/auth';
import mongoose from 'mongoose';

async function main() {
  await connectDB();

  console.log('Seeding services...');
  const services = [
    { category: 'INSPECTION', name: 'EV Inspection', description: 'Full pre-purchase or routine inspection', coinCost: 5, icon: 'search' },
    { category: 'REPAIR', name: 'General Repair', description: 'Motor, electrical, and mechanical repair', coinCost: 7, icon: 'wrench' },
    { category: 'BATTERY_DIAGNOSIS', name: 'Battery Diagnosis', description: 'Battery health and capacity check', coinCost: 6, icon: 'battery' },
    { category: 'CHARGING_ISSUE', name: 'Charging Issue', description: 'Diagnose and fix charging faults', coinCost: 6, icon: 'plug' },
    { category: 'HOME_CHARGER_INSTALLATION', name: 'Home Charger Installation', description: 'Install a home EV charging station', coinCost: 8, icon: 'home' },
    { category: 'MAINTENANCE', name: 'Routine Maintenance', description: 'Scheduled maintenance service', coinCost: 5, icon: 'tool' },
    { category: 'EMERGENCY', name: 'Emergency Assistance', description: 'Urgent roadside EV assistance', coinCost: 10, icon: 'alert-triangle' },
    { category: 'OTHER', name: 'Other EV Service', description: 'Custom or uncategorized request', coinCost: 5, icon: 'more-horizontal' },
  ];

  for (const s of services) {
    await Service.findOneAndUpdate(
      { category: s.category },
      { $set: { ...s, isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  console.log('Seeding coin packages...');
  const packages = [
    { birrPrice: 100, coins: 10, label: 'Starter' },
    { birrPrice: 500, coins: 55, label: 'Popular' },
    { birrPrice: 1000, coins: 120, label: 'Pro' },
    { birrPrice: 5000, coins: 650, label: 'Business' },
  ];

  for (const p of packages) {
    const existing = await CoinPackage.findOne({ birrPrice: p.birrPrice });
    if (!existing) {
      await CoinPackage.create(p);
    }
  }

  console.log('Seeding sample accounts...');
  await seedSampleAccounts();

  console.log('Seed complete.');
}

const SAMPLE_PASSWORD = 'Password123!'; // meets the 8-char minimum; same for all sample accounts below

async function seedSampleAccounts() {
  const passwordHash = await hashPassword(SAMPLE_PASSWORD);

  // ---- Admin ----
  let admin = await User.findOne({ phone: '0911000001' });
  if (!admin) {
    admin = await User.create({
      role: 'ADMIN',
      name: 'Volt Admin',
      phone: '0911000001',
      email: 'admin@volt.test',
      passwordHash,
      isPhoneVerified: true,
      isActive: true,
    });
    console.log('  created ADMIN     phone=0911000001');
  }

  // ---- Customer ----
  let customer = await User.findOne({ phone: '0911000002' });
  if (!customer) {
    customer = await User.create({
      role: 'CUSTOMER',
      name: 'Sample Customer',
      phone: '0911000002',
      email: 'customer@volt.test',
      passwordHash,
      isPhoneVerified: true,
      isActive: true,
    });
    await Wallet.create({ userId: customer.id, coinBalance: 0 });
    console.log('  created CUSTOMER  phone=0911000002');
  }

  // ---- Mechanic (pre-approved, online, stocked with coins so job-accept flows work immediately) ----
  let mechanicUser = await User.findOne({ phone: '0911000003' });
  if (!mechanicUser) {
    mechanicUser = await User.create({
      role: 'MECHANIC',
      name: 'Sample Mechanic',
      phone: '0911000003',
      email: 'mechanic@volt.test',
      passwordHash,
      isPhoneVerified: true,
      isActive: true,
    });

    const mechanicProfile = await Mechanic.create({
      userId: mechanicUser.id,
      nationalId: 'SAMPLE-ID-0001',
      businessLicenseUrl: 'https://example.com/sample-license.pdf',
      yearsExperience: 5,
      garageAddress: 'Bole Road, Addis Ababa',
      latitude: 8.9806,
      longitude: 38.7578,
      specializations: [
        'INSPECTION',
        'REPAIR',
        'BATTERY_DIAGNOSIS',
        'CHARGING_ISSUE',
        'HOME_CHARGER_INSTALLATION',
        'MAINTENANCE',
        'EMERGENCY',
        'OTHER',
      ],
      availability: 'ONLINE',
      approvalStatus: 'APPROVED',
      approvedAt: new Date(),
    });

    await Wallet.create({ mechanicId: mechanicProfile.id, coinBalance: 100 });
    console.log('  created MECHANIC  phone=0911000003 (pre-approved, 100 coins)');
  }

  console.log(`  (all sample accounts share the password: ${SAMPLE_PASSWORD})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => mongoose.connection.close());
