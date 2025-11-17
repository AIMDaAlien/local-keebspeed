import { DBSchema } from 'idb';
import type { Session, KeyStats, UserProfile, AppSettings } from '@/types';

/**
 * IndexedDB schema for TypingLab
 * Stores all user data locally (privacy-first)
 */
export interface TypingLabDB extends DBSchema {
  users: {
    key: string; // userId
    value: UserProfile;
    indexes: { 'by-lastSession': Date };
  };
  
  sessions: {
    key: string; // sessionId
    value: Session;
    indexes: { 
      'by-userId': string;
      'by-timestamp': Date;
    };
  };
  
  keyStats: {
    key: string; // userId-letter composite key
    value: KeyStats & { userId: string };
    indexes: { 
      'by-userId': string;
      'by-confidence': number;
    };
  };
  
  settings: {
    key: string; // userId
    value: AppSettings & { userId: string };
  };
}

export const DB_NAME = 'typinglab-db';
export const DB_VERSION = 1;

// Migration logic for future schema changes
export const migrations = {
  1: (db: IDBDatabase) => {
    // Create users store
    const userStore = db.createObjectStore('users', { keyPath: 'id' });
    userStore.createIndex('by-lastSession', 'lastSession');
    
    // Create sessions store
    const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' });
    sessionStore.createIndex('by-userId', 'userId');
    sessionStore.createIndex('by-timestamp', 'timestamp');
    
    // Create keyStats store
    const keyStatsStore = db.createObjectStore('keyStats', { keyPath: 'id' });
    keyStatsStore.createIndex('by-userId', 'userId');
    keyStatsStore.createIndex('by-confidence', 'confidence');
    
    // Create settings store
    db.createObjectStore('settings', { keyPath: 'userId' });
  }
};
