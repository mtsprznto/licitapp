/**
 * Seeder de usuarios del sistema.
 * Ejecutar: pnpm seed:users
 *
 * Crea los usuarios base si no existen:
 *   - super_admin : desarrollador/mantenedor con acceso total
 *   - admin       : administrador de la empresa cliente
 *   - proveedor   : usuario demo de tipo proveedor
 *
 * Los usuarios solo se insertan si el email no existe (idempotente).
 */

import 'reflect-metadata';
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config();
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../modules/users/entities/user.entity';
import { Licitacion } from '../../modules/licitaciones/entities/licitacion.entity';

// ─── Usuarios a crear ────────────────────────────────────────────────────────
//
// Las contraseñas vienen de variables de entorno para no hardcodearlas.
// Si no están definidas en .env, el seeder lanza error con instrucciones.
//
const SEED_USERS: Array<{
  email: string;
  name: string;
  userType: 'super_admin' | 'admin' | 'proveedor';
  envVar: string;
}> = [
  {
    email: 'super@licitapp.cl',
    name: 'Super Admin Licitapp',
    userType: 'super_admin',
    envVar: 'SEED_SUPER_ADMIN_PASS',
  },
  {
    email: 'admin@licitapp.cl',
    name: 'Admin Empresa Demo',
    userType: 'admin',
    envVar: 'SEED_ADMIN_PASS',
  },
  {
    email: 'proveedor@licitapp.cl',
    name: 'Proveedor Demo',
    userType: 'proveedor',
    envVar: 'SEED_PROVEEDOR_PASS',
  },
];

async function run(): Promise<void> {
  // Validar que todas las contraseñas estén definidas antes de conectar
  const missing = SEED_USERS.filter((u) => !process.env[u.envVar]);
  if (missing.length > 0) {
    console.error('\n❌  Faltan variables de entorno para el seeder:');
    missing.forEach((u) => console.error(`   ${u.envVar}=<contraseña-segura>`));
    console.error('\nAgrega estas variables a apps/api/.env y vuelve a correr el seeder.\n');
    process.exit(1);
  }

  const ds = new DataSource({
    type: 'postgres',
    url: process.env['DATABASE_URL'],
    ssl: process.env['DB_SSL'] === 'true' ? { rejectUnauthorized: false } : false,
    entities: [User, Licitacion],
    synchronize: false,
  });

  await ds.initialize();
  console.log('✓ Conectado a PostgreSQL');

  const repo = ds.getRepository(User);

  for (const seed of SEED_USERS) {
    const exists = await repo.findOne({ where: { email: seed.email } });
    if (exists) {
      console.log(`  skip  ${seed.email} (ya existe, userType: ${exists.userType})`);
      continue;
    }

    const plainPass = process.env[seed.envVar] as string;
    const hash = await bcrypt.hash(plainPass, 12);

    const user = repo.create({
      email: seed.email,
      name: seed.name,
      userType: seed.userType,
      passwordHash: hash,
      verifiedEmail: true,
      isActive: true,
    });

    await repo.save(user);
    console.log(`  ✓ creado  ${seed.email} [${seed.userType}]`);
  }

  await ds.destroy();
  console.log('\n✓ Seeder completado\n');
}

run().catch((err: unknown) => {
  console.error('Error en seeder:', err);
  process.exit(1);
});
