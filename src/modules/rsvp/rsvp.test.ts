/**
 * 程式名稱：rsvp.test.ts
 * 生成日期：2026-12-05
 * 生成時間：15:56
 * 程式用途：驗證 RSVP ORP 對齊、標點延時倍數、5 篇內建題庫與自由貼文 accuracy===null 規則
 */

import { describe, expect, it } from 'vitest';
import {
  BUILTIN_PASSAGES,
  buildRsvpToken,
  computeTokenDurationMs,
  finalizeRsvpSession,
  tokenizeRsvpText,
} from './engine';

describe('RSVP Speed Reader Engine', () => {
  it('computes ORP indices and punctuation delay multipliers accurately', () => {
    const en = buildRsvpToken('reading', false);
    expect(en.orpIndex).toBe(Math.floor(7 * 0.35)); // 2 -> 'a'
    expect(en.orpChar).toBe('a');

    const zh = buildRsvpToken('工作記憶', true);
    expect(zh.orpIndex).toBe(2);
    expect(zh.orpChar).toBe('記');

    // At 300 WPM, base = 200ms
    expect(computeTokenDurationMs('hello', 300)).toBe(200);
    expect(computeTokenDurationMs('hello,', 300)).toBe(280); // 1.4x
    expect(computeTokenDurationMs('world.', 300)).toBe(400); // 2.0x
    expect(computeTokenDurationMs('結束。', 300)).toBe(400); // 2.0x

    const tokens = tokenizeRsvpText('專注訓練，保持穩定。');
    expect(tokens.length).toBeGreaterThan(1);
  });

  it('includes 5 built-in passages with 3 questions each and sets accuracy === null for custom text', () => {
    expect(BUILTIN_PASSAGES).toHaveLength(5);
    for (const p of BUILTIN_PASSAGES) {
      expect(p.questions).toHaveLength(3);
      for (const q of p.questions) {
        expect(q.options).toHaveLength(4);
      }
    }

    // Hand-calc matrix: custom pasted 100-word article at 400 WPM -> wpm=400, accuracy=null (not 0)
    const customSummary = finalizeRsvpSession({
      wpm: 400,
      hasQuiz: false,
      correctAnswers: 0,
      totalQuestions: 0,
    });
    expect(customSummary.wpm).toBe(400);
    expect(customSummary.accuracy).toBeNull();
    expect(customSummary.accuracy).not.toBe(0);
  });
});
