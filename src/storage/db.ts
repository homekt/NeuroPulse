/**
 * 程式名稱：db.ts
 * 生成日期：2026-12-05
 * 生成時間：15:44
 * 程式用途：定義 Dexie.js v4 IndexedDB 資料庫架構與複合索引（CognitiveTrainerDB）
 */

import Dexie, { type EntityTable } from 'dexie';
import type { SessionRecord, SettingRecord } from '../core/types';

export class CognitiveTrainerDB extends Dexie {
  public sessions!: EntityTable<SessionRecord, 'id'>;
  public settings!: EntityTable<SettingRecord, 'key'>;

  constructor(name = 'CognitiveTrainerDB') {
    super(name);
    this.version(1).stores({
      sessions:
        '++id, &sessionId, moduleId, startedAt, inputProfile, [moduleId+startedAt], [moduleId+inputProfile]',
      settings: 'key',
    });
  }
}

export function createDatabase(name = 'CognitiveTrainerDB'): CognitiveTrainerDB {
  return new CognitiveTrainerDB(name);
}

export const db = createDatabase();
