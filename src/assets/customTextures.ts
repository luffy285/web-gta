const DB_NAME = 'web-gta-custom-textures';
const STORE_NAME = 'textures';

type StoredReplacement = { name: string; blob: Blob };
const replacements = new Map<string, CanvasImageSource>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: 'name' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open texture storage.'));
  });
}

async function getStored(): Promise<StoredReplacement[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as StoredReplacement[]);
    request.onerror = () => reject(request.error ?? new Error('Could not read texture storage.'));
  });
}

async function putStored(item: StoredReplacement) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(item);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not store texture.'));
  });
}

export async function loadCustomTextures() {
  replacements.clear();
  await Promise.all((await getStored()).map(async ({ name, blob }) => {
    try {
      const bitmap = await createImageBitmap(blob);
      replacements.set(name.toLowerCase(), bitmap);
    } catch {
      // A stale or invalid replacement is ignored; the original GTA texture remains active.
    }
  }));
  return replacements.size;
}

export function customTexture(name: string) {
  return replacements.get(name.toLowerCase());
}

export async function installCustomTexture(name: string, url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Texture download failed (${response.status}).`);
  const source = await createImageBitmap(await response.blob());
  const scale = Math.min(1, 1024 / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not encode texture.')), 'image/png'));
  await putStored({ name: name.toLowerCase(), blob });
  const replacement = await createImageBitmap(blob);
  replacements.set(name.toLowerCase(), replacement);
  return { width: canvas.width, height: canvas.height };
}

export async function removeCustomTexture(name: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).delete(name.toLowerCase());
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not remove texture.'));
  });
  replacements.delete(name.toLowerCase());
}

export async function clearCustomTextures() {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not clear texture replacements.'));
  });
  replacements.clear();
}
