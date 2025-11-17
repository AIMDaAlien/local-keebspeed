/**
 * IndexedDB database wrapper
 * Single connection instance, type-safe operations
 */
import { openDB, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION, type TypingLabDB, migrations } from './schema';

let dbInstance: IDBPDatabase<TypingLabDB> | null = null;
let dbPromise: Promise<IDBPDatabase<TypingLabDB>> | null = null;

/**
 * Get or create database connection
 * Implements connection pooling - reuses single instance
 */
export const getDB = async (): Promise<IDBPDatabase<TypingLabDB>> => {
  if (dbInstance) {
    return dbInstance;
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = openDB<TypingLabDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, newVersion) {
      console.log(`Upgrading DB from v${oldVersion} to v${newVersion}`);
      
      // Run migrations
      for (let version = oldVersion + 1; version <= (newVersion ?? DB_VERSION); version++) {
        const migration = migrations[version as keyof typeof migrations];
        if (migration) {
          migration(db as unknown as IDBDatabase);
        }
      }
    },
    blocked() {
      console.warn('DB upgrade blocked - close other tabs');
    },
    blocking() {
      console.warn('DB blocking other connections');
      // Close this connection to allow upgrade
      if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
      }
    },
    terminated() {
      console.error('DB connection terminated unexpectedly');
      dbInstance = null;
      dbPromise = null;
    }
  });

  try {
    dbInstance = await dbPromise;
    return dbInstance;
  } catch (error) {
    dbPromise = null;
    throw error;
  }
};

/**
 * Close database connection
 * Should only be called on app shutdown
 */
export const closeDB = async (): Promise<void> => {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    dbPromise = null;
  }
};

/**
 * Clear all data (for testing/reset)
 */
export const clearAllData = async (): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction(['users', 'sessions', 'keyStats', 'settings'], 'readwrite');
  
  await Promise.all([
    tx.objectStore('users').clear(),
    tx.objectStore('sessions').clear(),
    tx.objectStore('keyStats').clear(),
    tx.objectStore('settings').clear(),
    tx.done
  ]);
};

/**
 * Get database info (size, record counts)
 */
export const getDBInfo = async () => {
  const db = await getDB();
  
  const [userCount, sessionCount, keyStatCount, settingsCount] = await Promise.all([
    db.count('users'),
    db.count('sessions'),
    db.count('keyStats'),
    db.count('settings')
  ]);

  return {
    name: DB_NAME,
    version: DB_VERSION,
    stores: {
      users: userCount,
      sessions: sessionCount,
      keyStats: keyStatCount,
      settings: settingsCount
    }
  };
};
