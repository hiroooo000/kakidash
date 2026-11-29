import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ModalNotificationHandler } from '../../../src/presentation/components/ModalNotificationHandler';

describe('ModalNotificationHandler', () => {
  let alertSpy: ReturnType<typeof vi.fn>;
  let confirmSpy: ReturnType<typeof vi.fn>;
  let handler: ModalNotificationHandler;

  beforeEach(() => {
    document.body.replaceChildren();
    alertSpy = vi.fn();
    confirmSpy = vi.fn(() => true);
    vi.stubGlobal('alert', alertSpy);
    vi.stubGlobal('confirm', confirmSpy);
    handler = new ModalNotificationHandler('en', 5000);
  });

  afterEach(() => {
    handler?.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  describe('confirm', () => {
    it('should resolve true when OK button is clicked and never call window.confirm', async () => {
      const promise = handler.confirm('Proceed?');
      const dialog = document.querySelector('[data-kakidash-dialog="confirm"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.textContent).toContain('Confirmation');
      expect(dialog?.textContent).toContain('Proceed?');

      const okButton = dialog?.querySelector(
        '[data-kakidash-action="ok"]',
      ) as HTMLButtonElement | null;
      expect(okButton?.textContent).toBe('OK');
      okButton?.click();

      await expect(promise).resolves.toBe(true);
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).toBeNull();
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it('should resolve false when Cancel button is clicked', async () => {
      const promise = handler.confirm('Proceed?');
      const cancelButton = document.querySelector<HTMLButtonElement>(
        '[data-kakidash-action="cancel"]',
      );
      expect(cancelButton?.textContent).toBe('Cancel');
      cancelButton?.click();

      await expect(promise).resolves.toBe(false);
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).toBeNull();
    });

    it('should resolve false when Escape key is pressed', async () => {
      const promise = handler.confirm('Proceed?');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      await expect(promise).resolves.toBe(false);
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).toBeNull();
    });

    it('should resolve false when overlay backdrop is clicked', async () => {
      const promise = handler.confirm('Proceed?');
      const overlay = document.querySelector('[data-kakidash-dialog="confirm"]') as HTMLElement;
      overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));

      await expect(promise).resolves.toBe(false);
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).toBeNull();
    });

    it('should localize title and buttons for ja locale', async () => {
      const jaHandler = new ModalNotificationHandler('ja');
      const promise = jaHandler.confirm('続行しますか？');
      const dialog = document.querySelector('[data-kakidash-dialog="confirm"]');
      expect(dialog?.textContent).toContain('確認');
      expect(dialog?.querySelector('[data-kakidash-action="cancel"]')?.textContent).toBe(
        'キャンセル',
      );
      expect(dialog?.querySelector('[data-kakidash-action="ok"]')?.textContent).toBe('OK');

      jaHandler.destroy();
      await expect(promise).resolves.toBe(false);
    });

    it('should safely escape HTML/XSS payloads in confirm messages', async () => {
      const payload = '<img src=x onerror=alert(1)>';
      const promise = handler.confirm(payload);
      const dialog = document.querySelector('[data-kakidash-dialog="confirm"]');
      expect(dialog?.querySelectorAll('img').length).toBe(0);
      expect(dialog?.textContent).toContain(payload);

      (dialog?.querySelector('[data-kakidash-action="cancel"]') as HTMLButtonElement).click();
      await expect(promise).resolves.toBe(false);
    });
  });

  describe('notify', () => {
    it('should render toast with role="alert" and never call window.alert', () => {
      handler.notify('Export failed', 'error');
      const toast = document.querySelector('[data-kakidash-dialog="notification"]');
      expect(toast).not.toBeNull();
      expect(toast?.getAttribute('role')).toBe('alert');
      expect(toast?.getAttribute('data-notification-type')).toBe('error');
      expect(toast?.textContent).toContain('Export failed');
      expect(alertSpy).not.toHaveBeenCalled();
      expect(confirmSpy).not.toHaveBeenCalled();
    });

    it('should safely escape HTML/XSS payloads in notification messages', () => {
      const payload = '<script>alert(1)</script>';
      handler.notify(payload, 'warning');
      const toast = document.querySelector('[data-kakidash-dialog="notification"]');
      expect(toast?.querySelectorAll('script').length).toBe(0);
      expect(toast?.textContent).toContain(payload);
    });

    it('should remove toast when close button is clicked', () => {
      handler.notify('Info message', 'info');
      const closeBtn = document.querySelector<HTMLButtonElement>(
        '[data-kakidash-action="close-notification"]',
      );
      expect(closeBtn).not.toBeNull();
      expect(closeBtn?.getAttribute('aria-label')).toBe('Close');

      closeBtn?.click();
      expect(document.querySelector('[data-kakidash-dialog="notification"]')).toBeNull();
    });

    it('should auto-dismiss toast after configured duration', () => {
      vi.useFakeTimers();
      const timedHandler = new ModalNotificationHandler('en', 3000);
      timedHandler.notify('Temporary message', 'info');
      expect(document.querySelector('[data-kakidash-dialog="notification"]')).not.toBeNull();

      vi.advanceTimersByTime(3000);
      expect(document.querySelector('[data-kakidash-dialog="notification"]')).toBeNull();
      timedHandler.destroy();
    });

    it('should clean up active notifications and pending modals on destroy', async () => {
      vi.useFakeTimers();
      handler.notify('Toast 1', 'info');
      const confirmPromise = handler.confirm('Pending confirm');

      expect(document.querySelector('[data-kakidash-dialog="notification"]')).not.toBeNull();
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).not.toBeNull();

      handler.destroy();

      await expect(confirmPromise).resolves.toBe(false);
      expect(document.querySelector('[data-kakidash-dialog="notification"]')).toBeNull();
      expect(document.querySelector('[data-kakidash-dialog="confirm"]')).toBeNull();
    });
  });
});
