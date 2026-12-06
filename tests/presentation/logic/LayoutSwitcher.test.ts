// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { LayoutSwitcher } from '../../../src/presentation/logic/LayoutSwitcher';

describe('LayoutSwitcher', () => {
  it('should render dark theme button and trigger onThemeChange("dark") on click', () => {
    const container = document.createElement('div');
    const onThemeChange = vi.fn();
    const switcher = new LayoutSwitcher(container, {
      onLayoutChange: vi.fn(),
      onThemeChange,
    });

    const darkBtn = switcher.themeButtons.get('dark');
    expect(darkBtn).toBeDefined();

    darkBtn!.click();
    expect(onThemeChange).toHaveBeenCalledWith('dark');
  });

  it('should include dark theme in icon descriptions for both en and ja', () => {
    const container = document.createElement('div');
    const switcher = new LayoutSwitcher(container, {
      onLayoutChange: vi.fn(),
      onThemeChange: vi.fn(),
    });

    expect(switcher.getIconDescriptions('en').some((d) => d.id === 'dark')).toBe(true);
    expect(switcher.getIconDescriptions('ja').some((d) => d.id === 'dark')).toBe(true);
  });

  it('should update layout button state via syncMode without invoking onLayoutChange', () => {
    const container = document.createElement('div');
    const onLayoutChange = vi.fn();
    const switcher = new LayoutSwitcher(container, {
      onLayoutChange,
      onThemeChange: vi.fn(),
    });

    switcher.syncMode('Left');
    expect(onLayoutChange).not.toHaveBeenCalled();

    const leftBtn = switcher.layoutButtons.get('Left')!;
    const rightBtn = switcher.layoutButtons.get('Right')!;
    expect(leftBtn.style.backgroundColor).not.toBe('transparent');
    expect(rightBtn.style.backgroundColor).toBe('transparent');

    leftBtn.click();
    expect(onLayoutChange).not.toHaveBeenCalled();
  });

  it('should update theme button state via syncTheme without invoking onThemeChange', () => {
    const container = document.createElement('div');
    const onThemeChange = vi.fn();
    const switcher = new LayoutSwitcher(container, {
      onLayoutChange: vi.fn(),
      onThemeChange,
    });

    switcher.syncTheme('colorful');
    expect(onThemeChange).not.toHaveBeenCalled();

    const colorfulBtn = switcher.themeButtons.get('colorful')!;
    const defaultBtn = switcher.themeButtons.get('default')!;
    expect(colorfulBtn.style.backgroundColor).not.toBe('transparent');
    expect(defaultBtn.style.backgroundColor).toBe('transparent');

    colorfulBtn.click();
    expect(onThemeChange).not.toHaveBeenCalled();
  });
});
