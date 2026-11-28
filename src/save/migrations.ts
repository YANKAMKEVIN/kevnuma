/**
 * Migrations successives de la sauvegarde. Chaque migration fait passer de la
 * version `from` à `from + 1`. On n'en supprime jamais : une sauvegarde de la
 * toute première version doit toujours pouvoir être relue.
 */
import { SAVE_VERSION } from './schema';

export type Raw = Record<string, unknown>;
export type Migration = (data: Raw) => Raw;

/** Aucune migration pour l'instant : la v1 est la première version publiée. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

export class MigrationError extends Error {}

export function migrate(input: unknown, migrations: Readonly<Record<number, Migration>> = MIGRATIONS, target: number = SAVE_VERSION): unknown {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new MigrationError('Sauvegarde illisible');
  let data = input as Raw;
  let version = typeof data.version === 'number' && Number.isInteger(data.version) ? data.version : 1;
  if (version > target) throw new MigrationError(`Sauvegarde trop récente (v${version})`);
  if (version < 1) throw new MigrationError(`Version inconnue (v${version})`);
  while (version < target) {
    const step = migrations[version];
    if (!step) throw new MigrationError(`Pas de migration depuis v${version}`);
    data = step(data);
    version += 1;
    data = { ...data, version };
  }
  return data;
}
