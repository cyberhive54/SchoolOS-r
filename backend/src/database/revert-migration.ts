/**
 * revert-migration.ts — CLI script to revert the last TypeORM migration.
 * Usage: pnpm --filter schoolos-backend run migration:revert
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';

async function revert(): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL ?? 'postgresql://schoolos:schoolos_dev_password@localhost:5432/schoolos',
    synchronize: false,
    logging: true,
    entities: [join(__dirname, '../modules/**/*.entity.{ts,js}')],
    migrations: [join(__dirname, './migrations/*.{ts,js}')],
  });

  await dataSource.initialize();
  console.log('Reverting last migration...');
  await dataSource.undoLastMigration();
  console.log('✓ Last migration reverted');
  await dataSource.destroy();
}

revert().catch((err: unknown) => {
  console.error('Revert failed:', err);
  process.exit(1);
});
