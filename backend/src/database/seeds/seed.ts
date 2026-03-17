/**
 * seed.ts — Development seed script
 *
 * Creates:
 *   1. One development school (slug: "demo", domain: null)
 *   2. One super_admin user (email: admin@demo.schoolos.com, password: Admin@123)
 *   3. Role permissions for all roles
 *   4. Permissions catalog (master list of all permission strings)
 *
 * Run with:
 *   pnpm --filter schoolos-backend run seed
 *
 * NEVER run this in production. Use environment check guard at the top.
 */

import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { ROLE_DEFAULT_PERMISSIONS, PERMISSIONS } from '@schoolos/config';
import { SchoolEntity } from '../../modules/schools/entities/school.entity';
import { UserEntity } from '../../modules/users/entities/user.entity';
import { SchoolMembershipEntity } from '../../modules/users/entities/school-membership.entity';
import { RolePermissionEntity } from '../../modules/platform/permissions/entities/role-permission.entity';
import { PermissionEntity } from '../../modules/platform/permissions/entities/permission.entity';
import { join } from 'path';

if (process.env.NODE_ENV === 'production') {
  console.error('ERROR: seed.ts must not be run in production!');
  process.exit(1);
}

async function seed(): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL ?? 'postgresql://schoolos:schoolos_dev_password@localhost:5432/schoolos',
    synchronize: false,
    logging: true,
    entities: [
      join(__dirname, '../../modules/**/*.entity.{ts,js}'),
    ],
  });

  await dataSource.initialize();
  console.log('Database connected for seeding...');

  try {
    // ── Seed school ─────────────────────────────────────────────────────────
    const schoolRepo = dataSource.getRepository(SchoolEntity);
    let school = await schoolRepo.findOne({ where: { slug: 'demo' } });

    if (!school) {
      school = schoolRepo.create({
        id: uuidv4(),
        name: 'Demo School',
        slug: 'demo',
        domain: null,
        active_modules: [
          'students', 'academics', 'attendance', 'fees',
          'examinations', 'communication', 'hr', 'admissions',
        ],
        subscription_tier: 'enterprise',
        theme: {
          color_primary: '#1e40af',
          color_secondary: '#1e3a8a',
          color_accent: '#3b82f6',
          color_surface: '#f8fafc',
          radius_md: '0.5rem',
          radius_lg: '0.75rem',
          font_heading: 'Inter',
          font_body: 'Inter',
        },
        is_active: true,
      });
      await schoolRepo.save(school);
      console.log(`✓ School created: ${school.name} (id: ${school.id})`);
    } else {
      console.log(`  School already exists: ${school.name}`);
    }

    // ── Seed super_admin user ────────────────────────────────────────────────
    const userRepo = dataSource.getRepository(UserEntity);
    let user = await userRepo.findOne({ where: { email: 'admin@demo.schoolos.com' } });

    if (!user) {
      const passwordHash = await bcrypt.hash('Admin@123', 12);
      user = userRepo.create({
        id: uuidv4(),
        email: 'admin@demo.schoolos.com',
        first_name: 'Admin',
        last_name: 'User',
        password_hash: passwordHash,
        is_active: true,
      });
      await userRepo.save(user);
      console.log(`✓ Super admin created: ${user.email}`);
    } else {
      console.log(`  Super admin already exists: ${user.email}`);
    }

    // ── Seed school membership ───────────────────────────────────────────────
    const membershipRepo = dataSource.getRepository(SchoolMembershipEntity);
    const existingMembership = await membershipRepo.findOne({
      where: { school_id: school.id, user_id: user.id },
    });

    if (!existingMembership) {
      const membership = membershipRepo.create({
        id: uuidv4(),
        school_id: school.id,
        user_id: user.id,
        role: 'super_admin',
        is_active: true,
      });
      await membershipRepo.save(membership);
      console.log(`✓ Membership created: ${user.email} → super_admin @ ${school.name}`);
    } else {
      console.log(`  Membership already exists`);
    }

    // ── Seed permissions catalog ─────────────────────────────────────────────
    // Inserts all defined permission strings into the master `permissions` table.
    // Each entry is derived from the dot-notation format: "{module}.{resource}.{action}"
    const permCatalogRepo = dataSource.getRepository(PermissionEntity);
    let permCatalogInserted = 0;

    for (const permKey of Object.values(PERMISSIONS)) {
      const existing = await permCatalogRepo.findOne({
        where: { permission_key: permKey },
      });
      if (!existing) {
        const parts = permKey.split('.');
        const [module, resource, action] = parts;
        const entry = permCatalogRepo.create({
          id: uuidv4(),
          permission_key: permKey,
          module: module ?? permKey,
          resource: resource ?? permKey,
          action: action ?? permKey,
          description: null,
        });
        await permCatalogRepo.save(entry);
        permCatalogInserted++;
      }
    }
    console.log(`✓ Permissions catalog seeded: ${permCatalogInserted} new entries`);

    // ── Seed role permissions ────────────────────────────────────────────────
    const permRepo = dataSource.getRepository(RolePermissionEntity);
    let totalInserted = 0;

    for (const [role, permissions] of Object.entries(ROLE_DEFAULT_PERMISSIONS)) {
      for (const permission of permissions) {
        const existing = await permRepo.findOne({ where: { role: role as never, permission } });
        if (!existing) {
          const rp = permRepo.create({
            id: uuidv4(),
            role: role as never,
            permission,
          });
          await permRepo.save(rp);
          totalInserted++;
        }
      }
    }
    console.log(`✓ Role permissions seeded: ${totalInserted} new entries`);

    console.log('\n✅ Seed complete!');
    console.log('─────────────────────────────────────────');
    console.log(`  School slug:    demo`);
    console.log(`  X-School-ID:    ${school.id}`);
    console.log(`  Admin email:    admin@demo.schoolos.com`);
    console.log(`  Admin password: Admin@123`);
    console.log('─────────────────────────────────────────');
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((err: unknown) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
