/**
 * run-migrations.ts — CLI script to run pending TypeORM migrations.
 * Usage: pnpm --filter schoolos-backend run migration:run
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';

async function run(): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL ?? 'postgresql://schoolos:schoolos_dev_password@localhost:5432/schoolos',
    synchronize: false,
    logging: true,
    entities: [join(__dirname, '../modules/**/*.entity.{ts,js}')],
    migrations: [join(__dirname, './migrations/*.{ts,js}')],
  });

  await dataSource.initialize();
  console.log('Running migrations...');
  const result = await dataSource.runMigrations();
  console.log(`✓ ${result.length} migration(s) executed`);
  await dataSource.destroy();
}

run().catch((err: unknown) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
