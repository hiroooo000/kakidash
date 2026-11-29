import { getMessage } from '../../shared/i18n/messages';
import {
  Locale,
  NotificationHandler,
  NotificationType,
} from '../../shared/kernel/NotificationHandler';

/**
 * Default browser UI implementation of `NotificationHandler`.
 * Renders non-blocking DOM confirmation modals and toast notifications without
 * invoking `window.alert` or `window.confirm`.
 */
export class ModalNotificationHandler implements NotificationHandler {
  private locale: Locale;
  private autoDismissMs: number;
  private activeCleanups: Set<() => void> = new Set();

  /**
   * Creates a new `ModalNotificationHandler`.
   * @param locale UI locale for button and dialog labels (`'en'` or `'ja'`).
   * @param autoDismissMs Duration in milliseconds before notifications auto-dismiss (`0` disables auto-dismiss).
   */
  constructor(locale: Locale = 'en', autoDismissMs: number = 5000) {
    this.locale = locale;
    this.autoDismissMs = autoDismissMs;
  }

  /**
   * Displays a non-blocking toast notification.
   * @param message Notification message text (rendered safely via `textContent`).
   * @param type Severity type (`'info'`, `'warning'`, or `'error'`).
   */
  public notify(message: string, type: NotificationType = 'info'): void {
    if (typeof document === 'undefined' || !document.body) return;

    const toast = document.createElement('div');
    toast.setAttribute('role', 'alert');
    toast.setAttribute('data-kakidash-dialog', 'notification');
    toast.setAttribute('data-notification-type', type);

    const palette = this.getToastPalette(type);
    toast.style.position = 'fixed';
    toast.style.top = '16px';
    toast.style.right = '16px';
    toast.style.zIndex = '3001';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '12px';
    toast.style.maxWidth = '380px';
    toast.style.padding = '12px 16px';
    toast.style.borderRadius = '8px';
    toast.style.backgroundColor = palette.background;
    toast.style.color = palette.color;
    toast.style.border = `1px solid ${palette.border}`;
    toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    toast.style.fontFamily = 'sans-serif';
    toast.style.fontSize = '14px';

    const messageSpan = document.createElement('span');
    messageSpan.textContent = message;
    messageSpan.style.flex = '1';
    messageSpan.style.wordBreak = 'break-word';
    toast.appendChild(messageSpan);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('data-kakidash-action', 'close-notification');
    closeBtn.setAttribute('aria-label', getMessage(this.locale, 'dialogClose'));
    closeBtn.style.background = 'none';
    closeBtn.style.border = 'none';
    closeBtn.style.color = palette.color;
    closeBtn.style.fontSize = '18px';
    closeBtn.style.lineHeight = '1';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.padding = '0 4px';
    toast.appendChild(closeBtn);

    let timerId: ReturnType<typeof setTimeout> | undefined;
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (timerId !== undefined) {
        clearTimeout(timerId);
        timerId = undefined;
      }
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      this.activeCleanups.delete(cleanup);
    };

    closeBtn.addEventListener('click', cleanup);

    if (this.autoDismissMs > 0) {
      timerId = setTimeout(cleanup, this.autoDismissMs);
    }

    this.activeCleanups.add(cleanup);
    document.body.appendChild(toast);
  }

  /**
   * Displays a non-blocking modal confirmation dialog and resolves with the user's choice.
   * @param message Confirmation prompt text (rendered safely via `textContent`).
   * @returns A Promise resolving to `true` if confirmed, `false` if cancelled or dismissed.
   */
  public confirm(message: string): Promise<boolean> {
    if (typeof document === 'undefined' || !document.body) {
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      const overlay = document.createElement('div');
      overlay.setAttribute('data-kakidash-dialog', 'confirm');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.style.position = 'fixed';
      overlay.style.top = '0';
      overlay.style.left = '0';
      overlay.style.width = '100vw';
      overlay.style.height = '100vh';
      overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
      overlay.style.zIndex = '3000';
      overlay.style.display = 'flex';
      overlay.style.justifyContent = 'center';
      overlay.style.alignItems = 'center';

      const modal = document.createElement('div');
      modal.style.backgroundColor = '#ffffff';
      modal.style.color = '#333333';
      modal.style.padding = '20px 24px';
      modal.style.borderRadius = '8px';
      modal.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.2)';
      modal.style.maxWidth = '420px';
      modal.style.width = '90%';
      modal.style.fontFamily = 'sans-serif';

      const title = document.createElement('h3');
      title.textContent = getMessage(this.locale, 'dialogConfirmTitle');
      title.style.margin = '0 0 12px 0';
      title.style.fontSize = '16px';
      title.style.fontWeight = '600';
      modal.appendChild(title);

      const body = document.createElement('p');
      body.textContent = message;
      body.style.margin = '0 0 20px 0';
      body.style.fontSize = '14px';
      body.style.lineHeight = '1.5';
      body.style.wordBreak = 'break-word';
      modal.appendChild(body);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.justifyContent = 'flex-end';
      actions.style.gap = '8px';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = getMessage(this.locale, 'dialogCancel');
      cancelBtn.setAttribute('data-kakidash-action', 'cancel');
      cancelBtn.style.padding = '6px 14px';
      cancelBtn.style.borderRadius = '4px';
      cancelBtn.style.border = '1px solid #cccccc';
      cancelBtn.style.backgroundColor = '#ffffff';
      cancelBtn.style.color = '#333333';
      cancelBtn.style.cursor = 'pointer';

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.textContent = getMessage(this.locale, 'dialogOk');
      okBtn.setAttribute('data-kakidash-action', 'ok');
      okBtn.style.padding = '6px 14px';
      okBtn.style.borderRadius = '4px';
      okBtn.style.border = '1px solid #2563eb';
      okBtn.style.backgroundColor = '#2563eb';
      okBtn.style.color = '#ffffff';
      okBtn.style.cursor = 'pointer';

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
      modal.appendChild(actions);
      overlay.appendChild(modal);

      let settled = false;

      const settle = (result: boolean) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', handleKeyDown);
        if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
        this.activeCleanups.delete(cleanup);
        resolve(result);
      };

      const cleanup = () => settle(false);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          settle(false);
        }
      };

      okBtn.addEventListener('click', () => settle(true));
      cancelBtn.addEventListener('click', () => settle(false));
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          settle(false);
        }
      });
      document.addEventListener('keydown', handleKeyDown);

      this.activeCleanups.add(cleanup);
      document.body.appendChild(overlay);
    });
  }

  /**
   * Dismisses any active notifications and confirmation modals and clears pending timers.
   */
  public destroy(): void {
    for (const cleanup of Array.from(this.activeCleanups)) {
      cleanup();
    }
    this.activeCleanups.clear();
  }

  private getToastPalette(type: NotificationType): {
    background: string;
    color: string;
    border: string;
  } {
    switch (type) {
      case 'error':
        return { background: '#fef2f2', color: '#991b1b', border: '#fecaca' };
      case 'warning':
        return { background: '#fffbeb', color: '#92400e', border: '#fde68a' };
      case 'info':
      default:
        return { background: '#eff6ff', color: '#1e40af', border: '#bfdbfe' };
    }
  }
}
