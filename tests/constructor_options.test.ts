import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Kakidash, KakidashOptions } from '../src/index';

describe('Kakidash Constructor Options', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    // Initial dimensions are needed for some internal calculations if they happen
    container.style.width = '800px';
    container.style.height = '600px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should default maxNodeWidth to 300 when not provided', () => {
    const kakidash = new Kakidash(container);
    expect(kakidash.getMaxNodeWidth()).toBe(300);
    kakidash.destroy();
  });

  it('should allow unlimited maxNodeWidth (-1) via constructor options', () => {
    const kakidash = new Kakidash(container, { maxNodeWidth: -1 });
    expect(kakidash.getMaxNodeWidth()).toBe(-1);
    kakidash.destroy();
  });

  it('should set maxNodeWidth via constructor options', () => {
    const options: KakidashOptions = {
      maxNodeWidth: 300,
    };
    const kakidash = new Kakidash(container, options);
    expect(kakidash.getMaxNodeWidth()).toBe(300);
  });

  it('should set customStyles via constructor options', () => {
    const options: KakidashOptions = {
      customStyles: {
        rootNode: {
          background: 'red',
        },
      },
    };
    // Theme must be 'custom' for customStyles to apply visually,
    // but updateGlobalStyles saves them regardless.
    // However, if we want to verify they are applied to DOM, we might need to set theme to custom?
    // Wait, the constructor calls updateGlobalStyles, which saves them.
    // But they are only applied to DOM if theme is 'custom'.
    // Default theme is usually not 'custom'? Let's check.
    // MindMapService initializes MindMap with default theme?
    // MindMap entity defaults to 'default'.

    // But we can check if they are saved in the instance if we had access,
    // or we can switch theme to 'custom' and check DOM.

    const kakidash = new Kakidash(container, options);

    // Switch to custom theme to apply styles
    kakidash.setTheme('custom');

    // Check CSS variable on container
    // Accessing private property 'renderer' is hard, but we can check container style properties directly?
    // The container passed to constructor is `container`.
    // But `renderer` wraps it or uses it?
    // SvgRenderer constructor takes container.
    // And updateGlobalStyles applies vars to `this.renderer.container`.
    // So `container` should have the styles.

    expect(container.style.getPropertyValue('--mindmap-root-background')).toBe('red');
  });

  it('should not throw if options are empty', () => {
    expect(() => {
      new Kakidash(container, {});
    }).not.toThrow();
    expect(() => {
      new Kakidash(container);
    }).not.toThrow();
  });

  it('should delegate confirm/notify to notificationHandler option and emit notification event', async () => {
    const alertSpy = vi.fn();
    const confirmSpy = vi.fn(() => true);
    vi.stubGlobal('alert', alertSpy);
    vi.stubGlobal('confirm', confirmSpy);

    const customConfirm = vi.fn().mockResolvedValue(true);
    const customNotify = vi.fn();
    const onImportFile = vi.fn().mockResolvedValue('invalid-xmind-content');

    const kakidash = new Kakidash(container, {
      locale: 'ja',
      fileHandler: {
        onImportFile,
        onExportFile: vi.fn(),
      },
      notificationHandler: {
        confirm: customConfirm,
        notify: customNotify,
      },
    });

    const notificationEvents: Array<{ message: string; type: string }> = [];
    kakidash.on('notification', (payload) => {
      notificationEvents.push(payload);
    });

    kakidash.addNode(kakidash.getRootId(), 'Child Node');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // @ts-expect-error: Accessing internal service for integration verification
    const result = await kakidash.controller.fileIOService.importXMind();

    expect(result).toBeNull();
    expect(customConfirm).toHaveBeenCalledWith(
      '現在のマインドマップが置き換えられます。続行しますか？',
    );
    expect(customNotify).toHaveBeenCalledWith('XMindファイルのインポートに失敗しました。', 'error');
    expect(notificationEvents).toEqual([
      {
        message: 'XMindファイルのインポートに失敗しました。',
        type: 'error',
      },
    ]);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
    vi.unstubAllGlobals();
    kakidash.destroy();
  });

  it('should fall back to built-in modal when notificationHandler only overrides notify', async () => {
    const customNotify = vi.fn();
    const kakidash = new Kakidash(container, {
      locale: 'en',
      fileHandler: {
        onImportFile: vi.fn().mockResolvedValue(null),
        onExportFile: vi.fn(),
      },
      notificationHandler: {
        notify: customNotify,
      },
    });

    kakidash.addNode(kakidash.getRootId(), 'Child Node');

    // @ts-expect-error: Accessing internal service for integration verification
    const importPromise = kakidash.controller.fileIOService.importXMind();
    const okBtn = document.querySelector<HTMLButtonElement>('[data-kakidash-action="ok"]');
    expect(okBtn).not.toBeNull();
    okBtn?.click();

    await expect(importPromise).resolves.toBeNull();
    kakidash.destroy();
  });

  it('should retain more than 10 history states by default and support full undo/redo', () => {
    const kakidash = new Kakidash(container);
    const rootId = kakidash.getRootId();

    for (let i = 1; i <= 15; i++) {
      kakidash.addNode(rootId, `Node ${i}`);
    }
    expect(kakidash.getRoot().children).toHaveLength(15);

    for (let i = 0; i < 15; i++) {
      kakidash.undo();
    }
    expect(kakidash.getRoot().children).toHaveLength(0);

    for (let i = 0; i < 15; i++) {
      kakidash.redo();
    }
    expect(kakidash.getRoot().children).toHaveLength(15);

    kakidash.destroy();
  });

  it('should respect maxHistorySize constructor option', () => {
    const kakidash = new Kakidash(container, { maxHistorySize: 3 });
    const rootId = kakidash.getRootId();

    for (let i = 1; i <= 5; i++) {
      kakidash.addNode(rootId, `Node ${i}`);
    }
    expect(kakidash.getRoot().children).toHaveLength(5);

    // Undo 5 times, but only the last 3 changes should be undone
    for (let i = 0; i < 5; i++) {
      kakidash.undo();
    }
    expect(kakidash.getRoot().children).toHaveLength(2);

    kakidash.destroy();
  });
});
