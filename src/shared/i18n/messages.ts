import { Locale } from '../kernel/NotificationHandler';

/**
 * Keys for localized UI and notification messages.
 */
export type MessageKey =
  | 'confirmReplaceMindMap'
  | 'importXMindFailed'
  | 'exportSvgFailed'
  | 'exportPngFailed'
  | 'exportMarkdownFailed'
  | 'dialogConfirmTitle'
  | 'dialogOk'
  | 'dialogCancel'
  | 'dialogClose';

/**
 * Localized message dictionary keyed by locale (`'en' | 'ja'`) and `MessageKey`.
 */
export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  en: {
    confirmReplaceMindMap: 'Current mind map will be replaced. Continue?',
    importXMindFailed: 'Failed to import XMind file.',
    exportSvgFailed: 'Failed to export SVG.',
    exportPngFailed: 'Failed to export PNG.',
    exportMarkdownFailed: 'Failed to save file.',
    dialogConfirmTitle: 'Confirmation',
    dialogOk: 'OK',
    dialogCancel: 'Cancel',
    dialogClose: 'Close',
  },
  ja: {
    confirmReplaceMindMap: '現在のマインドマップが置き換えられます。続行しますか？',
    importXMindFailed: 'XMindファイルのインポートに失敗しました。',
    exportSvgFailed: 'SVGのエクスポートに失敗しました。',
    exportPngFailed: 'PNGのエクスポートに失敗しました。',
    exportMarkdownFailed: 'ファイルの保存に失敗しました。',
    dialogConfirmTitle: '確認',
    dialogOk: 'OK',
    dialogCancel: 'キャンセル',
    dialogClose: '閉じる',
  },
};

/**
 * Retrieves a localized message for the given locale and key.
 * @param locale Target locale (`'en'` or `'ja'`).
 * @param key Message identifier.
 * @returns The localized message string.
 */
export function getMessage(locale: Locale, key: MessageKey): string {
  return MESSAGES[locale][key];
}
