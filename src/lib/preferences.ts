import { getLocalDatabase } from "@/lib/sqlite";

const memory = new Map<string, boolean>();

// Mantiene el orden de guardado si se pulsa varias veces rápidamente.
let pendingWrites: Promise<void> = Promise.resolve();

async function getPreferencesDatabase() {
  const db = await getLocalDatabase();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS preferences (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  return db;
}

export async function getPreference(
  key: string,
  fallback: boolean,
): Promise<boolean> {
  const cached = memory.get(key);

  if (cached !== undefined) {
    return cached;
  }

  try {
    const db = await getPreferencesDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM preferences WHERE key = ?",
      key,
    );

    // Una interacción reciente tiene prioridad sobre la lectura pendiente.
    const latest = memory.get(key);

    if (latest !== undefined) {
      return latest;
    }

    if (row?.value === "true") {
      return true;
    }

    if (row?.value === "false") {
      return false;
    }
  } catch {
    // En web SQLite no está disponible; se conserva el respaldo en memoria.
  }

  return memory.get(key) ?? fallback;
}

export async function setPreference(
  key: string,
  value: boolean,
): Promise<void> {
  memory.set(key, value);

  pendingWrites = pendingWrites.then(async () => {
    try {
      const db = await getPreferencesDatabase();

      await db.runAsync(
        "INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)",
        key,
        value ? "true" : "false",
      );
    } catch {
      // Si SQLite falla, el interruptor conserva su valor en memoria.
    }
  });

  await pendingWrites;
}
