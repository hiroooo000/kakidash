/* eslint-disable */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FileIOService } from '../../../src/features/io/FileIOService';
import { MindMap } from '../../../src/features/core/domain/MindMap';
import { Node } from '../../../src/features/core/domain/Node';
import { ImageExporter } from '../../../src/features/io/ImageExporter';
import { MarkdownExporter } from '../../../src/features/io/MarkdownExporter';
import { XMindImporter } from '../../../src/features/io/XMindImporter';
import { NotificationHandler } from '../../../src/shared/kernel/NotificationHandler';

// ImageExporter, MarkdownExporter, XMindImporter のモック
vi.mock('../../../src/features/io/ImageExporter', () => {
  const ImageExporter = vi.fn();
  ImageExporter.prototype.exportToPng = vi.fn().mockResolvedValue(undefined);
  ImageExporter.prototype.exportToSvg = vi.fn().mockResolvedValue(undefined);
  return { ImageExporter };
});
vi.mock('../../../src/features/io/MarkdownExporter', () => {
  const MarkdownExporter = vi.fn();
  MarkdownExporter.prototype.export = vi.fn().mockResolvedValue(undefined);
  return { MarkdownExporter };
});
vi.mock('../../../src/features/io/XMindImporter', () => {
  const XMindImporter = vi.fn();
  XMindImporter.prototype.extractMindMapData = vi.fn().mockResolvedValue({
    nodeData: { id: 'import-root', topic: 'Imported', children: [] },
  });
  return { XMindImporter };
});

describe('FileIOService', () => {
  let mindMap: MindMap;
  let renderer: any;
  let eventBus: any;
  let fileHandler: any;
  let notificationHandler: {
    notify: ReturnType<typeof vi.fn<NotificationHandler['notify']>>;
    confirm: ReturnType<typeof vi.fn<NotificationHandler['confirm']>>;
  };
  let alertSpy: ReturnType<typeof vi.fn>;
  let confirmSpy: ReturnType<typeof vi.fn>;
  let service: FileIOService;

  beforeEach(() => {
    vi.clearAllMocks();
    mindMap = new MindMap(new Node('root', 'Root Topic'));
    renderer = { container: document.createElement('div') };
    eventBus = { emit: vi.fn() };
    fileHandler = { onImportFile: vi.fn() };
    notificationHandler = {
      notify: vi.fn<NotificationHandler['notify']>().mockResolvedValue(undefined),
      confirm: vi.fn<NotificationHandler['confirm']>().mockResolvedValue(true),
    };

    alertSpy = vi.fn();
    confirmSpy = vi.fn(() => true);
    vi.stubGlobal('confirm', confirmSpy);
    vi.stubGlobal('alert', alertSpy);

    service = new FileIOService({
      mindMap,
      renderer,
      eventBus,
      fileHandler,
      notificationHandler,
      locale: 'en',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('exportPng', () => {
    it('should emit command and pass notificationHandler and locale to ImageExporter', async () => {
      await service.exportPng();
      expect(eventBus.emit).toHaveBeenCalledWith('command', { name: 'exportPng' });
      expect(ImageExporter).toHaveBeenCalledWith({ notificationHandler, locale: 'en' });
    });
  });

  describe('exportSvg', () => {
    it('should emit command and pass notificationHandler and locale to ImageExporter', async () => {
      await service.exportSvg();
      expect(eventBus.emit).toHaveBeenCalledWith('command', { name: 'exportSvg' });
      expect(ImageExporter).toHaveBeenCalledWith({ notificationHandler, locale: 'en' });
    });
  });

  describe('exportMarkdown', () => {
    it('should emit command and pass notificationHandler and locale to MarkdownExporter', async () => {
      await service.exportMarkdown();
      expect(eventBus.emit).toHaveBeenCalledWith('command', { name: 'exportMarkdown' });
      expect(MarkdownExporter).toHaveBeenCalledWith({ notificationHandler, locale: 'en' });
    });
  });

  describe('importXMind', () => {
    it('should emit command and return parsed data if fileHandler provides content', async () => {
      fileHandler.onImportFile.mockResolvedValue('fake-file-content');
      const data = await service.importXMind();

      expect(eventBus.emit).toHaveBeenCalledWith('command', { name: 'importXMind' });
      expect(data).toBeDefined();
      expect(data?.nodeData.topic).toBe('Imported');
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it('should ask for confirmation via notificationHandler in en locale if mindmap is not empty', async () => {
      mindMap.root.children.push(new Node('child', 'Child Topic')); // Not empty
      fileHandler.onImportFile.mockResolvedValue('fake-file-content');

      await service.importXMind();
      expect(notificationHandler.confirm).toHaveBeenCalledWith(
        'Current mind map will be replaced. Continue?',
      );
      expect(confirmSpy).not.toHaveBeenCalled();
    });

    it('should ask for confirmation in ja locale when locale is ja', async () => {
      const jaService = new FileIOService({
        mindMap,
        renderer,
        eventBus,
        fileHandler,
        notificationHandler,
        locale: 'ja',
      });
      mindMap.root.children.push(new Node('child', 'Child Topic'));
      fileHandler.onImportFile.mockResolvedValue('fake-file-content');

      await jaService.importXMind();
      expect(notificationHandler.confirm).toHaveBeenCalledWith(
        '現在のマインドマップが置き換えられます。続行しますか？',
      );
      expect(confirmSpy).not.toHaveBeenCalled();
    });

    it('should cancel import without calling fileHandler if confirmation is rejected', async () => {
      mindMap.root.children.push(new Node('child', 'Child Topic'));
      notificationHandler.confirm.mockResolvedValue(false);

      const data = await service.importXMind();
      expect(data).toBeNull();
      expect(fileHandler.onImportFile).not.toHaveBeenCalled();
      expect(confirmSpy).not.toHaveBeenCalled();
    });

    it('should notify localized error without calling window.alert when import fails', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      fileHandler.onImportFile.mockResolvedValue('bad-content');
      vi.mocked(XMindImporter.prototype.extractMindMapData).mockRejectedValueOnce(
        new Error('Corrupt zip'),
      );

      const jaService = new FileIOService({
        mindMap,
        renderer,
        eventBus,
        fileHandler,
        notificationHandler,
        locale: 'ja',
      });
      const result = await jaService.importXMind();

      expect(result).toBeNull();
      expect(notificationHandler.notify).toHaveBeenCalledWith(
        'XMindファイルのインポートに失敗しました。',
        'error',
      );
      expect(alertSpy).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
