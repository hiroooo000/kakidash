import { MindMap } from '../core/domain/MindMap';
import { IMindMapEventBus } from '../core/domain/KakidashEvents';
import { FileHandler } from '../../shared/kernel/FileHandler';
import { Locale, NotificationHandler } from '../../shared/kernel/NotificationHandler';
import { getMessage } from '../../shared/i18n/messages';
import { ImageExporter } from './ImageExporter';
import { MarkdownExporter } from './MarkdownExporter';
import { XMindImporter } from './XMindImporter';
import { MindMapData } from '../core/domain/MindMapData';

/**
 * Minimal container interface required by FileIOService for image exports.
 */
export interface ExportContainer {
  container: HTMLElement;
}

export interface FileIOServiceDependencies {
  mindMap: MindMap;
  renderer: ExportContainer;
  eventBus: IMindMapEventBus;
  fileHandler?: FileHandler;
  notificationHandler?: NotificationHandler;
  locale?: Locale;
}

export class FileIOService {
  private mindMap: MindMap;
  private renderer: ExportContainer;
  private eventBus: IMindMapEventBus;
  private fileHandler?: FileHandler;
  private notificationHandler?: NotificationHandler;
  private locale: Locale;

  constructor(deps: FileIOServiceDependencies) {
    this.mindMap = deps.mindMap;
    this.renderer = deps.renderer;
    this.eventBus = deps.eventBus;
    this.fileHandler = deps.fileHandler;
    this.notificationHandler = deps.notificationHandler;
    this.locale = deps.locale ?? 'en';
  }

  public async exportPng(): Promise<void> {
    this.eventBus.emit('command', { name: 'exportPng' });
    const exporter = new ImageExporter({
      notificationHandler: this.notificationHandler,
      locale: this.locale,
    });
    await exporter.exportToPng(this.renderer.container, this.fileHandler);
  }

  public async exportSvg(): Promise<void> {
    this.eventBus.emit('command', { name: 'exportSvg' });
    const exporter = new ImageExporter({
      notificationHandler: this.notificationHandler,
      locale: this.locale,
    });
    await exporter.exportToSvg(this.renderer.container, this.fileHandler);
  }

  public async exportMarkdown(): Promise<void> {
    this.eventBus.emit('command', { name: 'exportMarkdown' });
    const exporter = new MarkdownExporter({
      notificationHandler: this.notificationHandler,
      locale: this.locale,
    });
    await exporter.export(this.mindMap, this.fileHandler);
  }

  public async importXMind(): Promise<MindMapData | null> {
    this.eventBus.emit('command', { name: 'importXMind' });

    // Check if root has children to confirm replacement
    if (this.mindMap.root.children.length > 0) {
      const confirmed = this.notificationHandler
        ? await this.notificationHandler.confirm(getMessage(this.locale, 'confirmReplaceMindMap'))
        : false;
      if (!confirmed) {
        return null;
      }
    }

    if (this.fileHandler) {
      const content = await this.fileHandler.onImportFile('xmind');
      if (content) {
        try {
          const importer = new XMindImporter();
          let file: File;
          if (content instanceof ArrayBuffer) {
            file = new File([content], 'imported.xmind');
          } else if (typeof content === 'string') {
            file = new File([content], 'imported.xmind');
          } else {
            return null;
          }

          const data = await importer.extractMindMapData(file);
          return data;
        } catch (err) {
          console.error(err);
          await this.notificationHandler?.notify(
            getMessage(this.locale, 'importXMindFailed'),
            'error',
          );
          return null;
        }
      }
      return null;
    }

    // Fallback for browser file input handling
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xmind';
      input.style.display = 'none';
      document.body.appendChild(input);

      input.onchange = async (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];
        if (file) {
          try {
            const importer = new XMindImporter();
            const data = await importer.extractMindMapData(file);
            resolve(data);
          } catch (err) {
            console.error(err);
            await this.notificationHandler?.notify(
              getMessage(this.locale, 'importXMindFailed'),
              'error',
            );
            resolve(null);
          }
        } else {
          resolve(null);
        }
        document.body.removeChild(input);
      };

      input.click();
    });
  }
}
