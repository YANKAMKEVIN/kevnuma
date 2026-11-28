/**
 * Accès aux illustrations SVG (fichiers séparés, mis en cache par le service worker).
 */
const numa = import.meta.glob<string>('../assets/numa/*.svg', { eager: true, query: '?url', import: 'default' });
const iles = import.meta.glob<string>('../assets/iles/*.svg', { eager: true, query: '?url', import: 'default' });
const scenes = import.meta.glob<string>('../assets/scenes/*.svg', { eager: true, query: '?url', import: 'default' });
const objets = import.meta.glob<string>('../assets/objets/*.svg', { eager: true, query: '?url', import: 'default' });
const creatures = import.meta.glob<string>('../assets/creatures/*.svg', { eager: true, query: '?url', import: 'default' });

export type NumaPose = 'idle' | 'joie' | 'reflechit' | 'encourage' | 'bravo' | 'dort';

function find(map: Record<string, string>, name: string): string {
  const key = Object.keys(map).find((k) => k.endsWith(`/${name}.svg`));
  return key ? map[key]! : '';
}

export const numaUrl = (pose: NumaPose): string => find(numa, `numa-${pose}`);
export const ileUrl = (n: number): string => find(iles, `ile-${n}`);
export const sceneUrl = (name: string): string => find(scenes, name);
export const objetUrl = (id: string): string => find(objets, id);
export const creatureUrl = (id: string): string => find(creatures, id);
