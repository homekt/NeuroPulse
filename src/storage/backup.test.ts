/**
 * 程式名稱：backup.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:46
 * 程式用途：使用 fake-indexeddb 驗證 JSON 備份匯入之冪等去重與損壞檔案原子回滾
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SessionRecord } from '../core/types';
import { createDatabase, type CognitiveTrainerDB } from './db';
import { exportBackupJson, importBackupJson } from './backup';

function makeSampleSession(sessionId: string): SessionRecord {
  return {
    sessionId,
    moduleId: 'schulte',
    variant: 'grid_3x3',
    startedAt: '2026-12-05T08:00:00.000Z',
    durationMs: 8500,
    inputProfile: 'mouse',
    viewportWidth: 1440,
    viewportHeight: 900,
    primaryMetricName: 'completionTimeMs',
    primaryMetricValue: 8500,
    accuracy: 1,
    meanReactionTimeMs: 944.4,
    qualityFlags: {
      hadFrameDrop: false,
      hadVisibilityHidden: false,
      hadAudioFallback: false,
    },
    metadata: { errorCount: 0 },
    trials: [
      {
        trialIndex: 0,
        isScored: true,
        condition: 'target_1',
        stimulus: '1',
        expectedResponse: '1',
        actualResponse: '1',
        isCorrect: true,
        inputDevice: 'mouse',
        reactionTimeMs: 400,
        timestampOffsetMs: 400,
      },
    ],
  };
}

describe('Backup export & idempotent atomic import', () => {
  let testDb: CognitiveTrainerDB;

  beforeEach(async () => {
    testDb = createDatabase(`test-db-${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('imports the same backup twice without duplicating sessions', async () => {
    await testDb.sessions.add(makeSampleSession('uuid-001'));
    await testDb.settings.put({ key: 'wpm', value: 350 });

    const json = await exportBackupJson(testDb);

    // Clear and re-import twice
    await testDb.sessions.clear();
    await testDb.settings.clear();

    const first = await importBackupJson(json, testDb);
    expect(first.importedSessions).toBe(1);
    expect(first.skippedDuplicates).toBe(0);

    const second = await importBackupJson(json, testDb);
    expect(second.importedSessions).toBe(0);
    expect(second.skippedDuplicates).toBe(1);

    const count = await testDb.sessions.count();
    expect(count).toBe(1);
  });

  it('rejects malformed or schema-invalid JSON without altering existing DB rows', async () => {
    await testDb.sessions.add(makeSampleSession('uuid-existing'));
    expect(await testDb.sessions.count()).toBe(1);

    await expect(importBackupJson('{ bad json', testDb)).rejects.toThrow();
    expect(await testDb.sessions.count()).toBe(1);

    const missingFields = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-05T08:00:00.000Z',
      sessions: [{ sessionId: 'uuid-broken', moduleId: 'schulte' }],
      settings: [],
    });
    await expect(importBackupJson(missingFields, testDb)).rejects.toThrow();
    expect(await testDb.sessions.count()).toBe(1);
  });
});
