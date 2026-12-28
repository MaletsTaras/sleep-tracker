import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatDuration } from '../src/domain/format';
import { resolveLanguage, setLanguage } from '../src/i18n';
import { ENGLISH_TIP_TEXTS } from '../src/tips/englishTips';
import { LOCAL_TIPS } from '../src/tips/localTips';
import { localTips, tipsFeed } from '../src/tips/localized';

test('«Як у телефоні»: українська лише на україномовному телефоні', () => {
  assert.equal(resolveLanguage('system', 'uk'), 'uk');
  assert.equal(resolveLanguage('system', 'de'), 'en');
  assert.equal(resolveLanguage('system', null), 'en');
  assert.equal(resolveLanguage('uk', 'en'), 'uk');
  assert.equal(resolveLanguage('en', 'uk'), 'en');
});

test('кожна вбудована порада має англійський текст, і зайвих немає', () => {
  assert.deepEqual(Object.keys(ENGLISH_TIP_TEXTS).sort(), LOCAL_TIPS.map((t) => t.id).sort());
  const english = localTips('en');
  assert.equal(english.length, LOCAL_TIPS.length);
  for (const tip of english) assert.doesNotMatch(tip.text, /[а-яіїєґ]/i, tip.id);
  assert.equal(new Set(english.map((t) => t.text)).size, english.length);
});

test('українська стрічка не потрапляє в англійський інтерфейс', () => {
  assert.equal(tipsFeed('uk')?.cacheKey, 'tips.remote.cache.v1');
  assert.notEqual(tipsFeed('en')?.url, tipsFeed('uk')?.url);
});

test('тривалість форматується поточною мовою', () => {
  const uk = formatDuration(450);
  setLanguage('en');
  try {
    assert.doesNotMatch(formatDuration(450), /[а-яіїєґ]/i);
  } finally {
    setLanguage('uk');
  }
  assert.equal(formatDuration(450), uk);
});
