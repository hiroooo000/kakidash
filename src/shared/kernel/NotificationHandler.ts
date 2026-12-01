/**
 * Supported UI locales for Kakidash messages and modals.
 */
export type Locale = 'en' | 'ja';

/**
 * Severity / category for user notifications.
 */
export type NotificationType = 'info' | 'warning' | 'error';

/**
 * Interface for abstracting user notifications and confirmation dialogs.
 * Allows host environments (such as VS Code Webview) to replace built-in UI modals
 * without relying on browser-blocking `window.alert` or `window.confirm`.
 */
export interface NotificationHandler {
  /**
   * Displays a notification message to the user.
   * @param message The localized message to display.
   * @param type Optional notification severity level. Defaults to `'info'`.
   */
  notify(message: string, type?: NotificationType): void | Promise<void>;

  /**
   * Requests confirmation from the user.
   * @param message The localized confirmation prompt.
   * @returns `true` if the user confirmed, `false` otherwise.
   */
  confirm(message: string): boolean | Promise<boolean>;
}
