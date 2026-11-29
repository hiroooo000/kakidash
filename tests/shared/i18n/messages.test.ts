import { describe, it, expect } from 'vitest';
import { getMessage, MESSAGES, MessageKey } from '../../../src/shared/i18n/messages';

describe('i18n messages', () => {
  const allKeys: MessageKey[] = [
    'confirmReplaceMindMap',
    'importXMindFailed',
    'exportSvgFailed',
    'exportPngFailed',
    'exportMarkdownFailed',
    'dialogConfirmTitle',
    'dialogOk',
    'dialogCancel',
    'dialogClose',
  ];

  it('should define non-empty strings for every MessageKey in both en and ja', () => {
    for (const key of allKeys) {
      expect(typeof MESSAGES.en[key]).toBe('string');
      expect(MESSAGES.en[key].length).toBeGreaterThan(0);
      expect(typeof MESSAGES.ja[key]).toBe('string');
      expect(MESSAGES.ja[key].length).toBeGreaterThan(0);
    }
    expect(Object.keys(MESSAGES.en).sort()).toEqual([...allKeys].sort());
    expect(Object.keys(MESSAGES.ja).sort()).toEqual([...allKeys].sort());
  });

  it('should return exact localized English messages via getMessage', () => {
    expect(getMessage('en', 'confirmReplaceMindMap')).toBe(
      'Current mind map will be replaced. Continue?',
    );
    expect(getMessage('en', 'importXMindFailed')).toBe('Failed to import XMind file.');
    expect(getMessage('en', 'exportSvgFailed')).toBe('Failed to export SVG.');
    expect(getMessage('en', 'exportPngFailed')).toBe('Failed to export PNG.');
    expect(getMessage('en', 'exportMarkdownFailed')).toBe('Failed to save file.');
    expect(getMessage('en', 'dialogConfirmTitle')).toBe('Confirmation');
    expect(getMessage('en', 'dialogOk')).toBe('OK');
    expect(getMessage('en', 'dialogCancel')).toBe('Cancel');
    expect(getMessage('en', 'dialogClose')).toBe('Close');
  });

  it('should return exact localized Japanese messages via getMessage', () => {
    expect(getMessage('ja', 'confirmReplaceMindMap')).toBe(
      '現在のマインドマップが置き換えられます。続行しますか？',
    );
    expect(getMessage('ja', 'importXMindFailed')).toBe('XMindファイルのインポートに失敗しました。');
    expect(getMessage('ja', 'exportSvgFailed')).toBe('SVGのエクスポートに失敗しました。');
    expect(getMessage('ja', 'exportPngFailed')).toBe('PNGのエクスポートに失敗しました。');
    expect(getMessage('ja', 'exportMarkdownFailed')).toBe('ファイルの保存に失敗しました。');
    expect(getMessage('ja', 'dialogConfirmTitle')).toBe('確認');
    expect(getMessage('ja', 'dialogOk')).toBe('OK');
    expect(getMessage('ja', 'dialogCancel')).toBe('キャンセル');
    expect(getMessage('ja', 'dialogClose')).toBe('閉じる');
  });
});
