import { Renderer } from './Renderer';
import { MindMap } from '../../features/core/domain/MindMap';
import { ThemeRegistry } from '../../features/theme/registry/ThemeRegistry';
import { ThemeDefinition } from '../../features/theme/domain/Theme';
import { Node } from '../../features/core/domain/Node';
import { LayoutMode } from '../../features/core/domain/LayoutMode';
import { SVG_ICONS } from '../../features/theme/resources/Icons';
import { ConnectionLayout, LayoutResult } from '../layout/LayoutTypes';

export interface SvgRendererOptions {
  onImageZoom?: (active: boolean) => void;
  onToggleFold?: (nodeId: string) => void;
  getImage?: (ref: string) => string | undefined;
}

interface RenderedNodeCache {
  kind: 'image' | 'text';
  topic: string;
  icon: string | undefined;
  imageSource: string | undefined;
  imageWidth: number | undefined;
  imageHeight: number | undefined;
  effectiveMaxWidth: number | undefined;
  isRoot: boolean;
  imgElement?: HTMLImageElement;
  iconElement?: Element;
  textSpan?: HTMLSpanElement;
}

/**
 * Renders the mind map using an SVG connection layer and a positioned HTML node layer,
 * reusing existing DOM and SVG elements across renders via differential updates.
 */
export class SvgRenderer implements Renderer {
  container: HTMLElement;
  svg: SVGSVGElement;
  nodeContainer: HTMLDivElement;
  options: SvgRendererOptions;
  maxWidth: number = -1;
  private measureCache: Map<string, { width: number; height: number }> = new Map();
  private nodeElementMap: Map<string, HTMLElement> = new Map();
  private nodeRenderCache: Map<string, RenderedNodeCache> = new Map();
  private connectionElementMap: Map<string, SVGPathElement> = new Map();
  private toggleButtonMap: Map<string, HTMLDivElement> = new Map();
  private previousSelectedIds: Set<string> = new Set();
  private mindMap?: MindMap;

  constructor(container: HTMLElement, options: SvgRendererOptions = {}) {
    this.container = container;
    this.container.style.position = 'relative';
    this.container.style.width = '100%';
    this.container.style.height = '100%';
    this.container.style.overflow = 'hidden';
    this.container.style.backgroundColor = 'var(--vscode-editor-background, transparent)';

    // SVG Layer for lines
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.style.position = 'absolute';
    this.svg.style.top = '0';
    this.svg.style.left = '0';
    this.svg.style.width = '100%';
    this.svg.style.height = '100%';
    this.svg.style.zIndex = '0';
    this.svg.style.pointerEvents = 'none'; // Click through to nodes
    this.svg.style.overflow = 'visible';
    this.svg.style.transformOrigin = '0 0';
    this.container.appendChild(this.svg);

    // Div Layer for nodes
    this.nodeContainer = document.createElement('div');
    this.nodeContainer.style.position = 'absolute';
    this.nodeContainer.style.top = '0';
    this.nodeContainer.style.left = '0';
    this.nodeContainer.style.width = '100%';
    this.nodeContainer.style.height = '100%';
    this.nodeContainer.style.zIndex = '1';
    this.nodeContainer.style.transformOrigin = '0 0';
    this.container.appendChild(this.nodeContainer);
    this.options = options;
  }

  /**
   * Differentially updates SVG connections, node DOM elements, and fold toggle buttons
   * from the calculated layout result, reusing existing elements whenever possible.
   */
  renderFromLayout(
    layout: LayoutResult,
    mindMap: MindMap,
    selectedNodeIds: Set<string>,
    layoutMode: LayoutMode = 'Right',
  ): void {
    this.mindMap = mindMap;
    this.measureCache.clear();

    // Update connections first (bottom layer)
    this.syncConnections(layout.connections, mindMap);

    // Track active nodes and toggle buttons to prune removed elements
    const activeNodeIds = new Set<string>();
    const activeToggleKeys = new Set<string>();

    // Render or update visible nodes
    for (const nodeLayout of layout.nodes) {
      const node = mindMap.findNode(nodeLayout.nodeId);
      if (node) {
        activeNodeIds.add(node.id);
        this.renderNodeElement(
          node,
          nodeLayout.x,
          nodeLayout.y,
          nodeLayout.width,
          nodeLayout.direction,
          selectedNodeIds,
          layoutMode,
          mindMap,
          activeToggleKeys,
        );
      }
    }

    // Remove deleted or folded node DOM elements
    for (const [nodeId, el] of this.nodeElementMap.entries()) {
      if (!activeNodeIds.has(nodeId)) {
        this.removeElement(el, this.nodeContainer);
        this.nodeElementMap.delete(nodeId);
        this.nodeRenderCache.delete(nodeId);
      }
    }

    // Remove stale fold toggle buttons
    for (const [key, btn] of this.toggleButtonMap.entries()) {
      if (!activeToggleKeys.has(key)) {
        this.removeElement(btn, this.nodeContainer);
        this.toggleButtonMap.delete(key);
      }
    }

    // Sync previous selection state for future delta updates
    this.previousSelectedIds = new Set(selectedNodeIds);
  }

  updateTransform(panX: number, panY: number, scale: number = 1): void {
    const transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    this.svg.style.transform = transform;
    this.nodeContainer.style.transform = transform;
  }

  private getThemeColor(node: Node, mindMap: MindMap): string {
    const currentTheme = ThemeRegistry.getInstance().getCurrentTheme();

    if (currentTheme.getColor) {
      if (node.isRoot) return '#333';

      // Find the direct child of root that is an ancestor of this node (or is this node)
      let current = node;
      let depth = 0;
      while (current.parentId && current.parentId !== mindMap.root.id) {
        const parent = mindMap.findNode(current.parentId);
        if (!parent) break;
        current = parent;
        depth++;
      }

      const rootChildren = mindMap.root.children;
      const index = rootChildren.findIndex((c) => c.id === current.id);

      if (index !== -1) {
        return currentTheme.getColor(index, depth);
      }
    }

    // Fallback to connection color from theme style if not dynamic
    return currentTheme.styles?.connection?.color || '#ccc';
  }

  private renderNodeElement(
    node: Node,
    x: number,
    y: number,
    nodeWidth: number,
    direction: 'left' | 'right',
    selectedNodeIds: Set<string>,
    layoutMode: LayoutMode,
    mindMap: MindMap,
    activeToggleKeys?: Set<string>,
  ): void {
    this.mindMap = mindMap;
    const isRoot = node.isRoot;
    const currentTheme = ThemeRegistry.getInstance().getCurrentTheme();

    const existingEl = this.nodeElementMap.get(node.id);
    const isReused = existingEl !== undefined && existingEl.parentNode === this.nodeContainer;
    const el = isReused ? existingEl : document.createElement('div');
    const existingCache = isReused ? this.nodeRenderCache.get(node.id) : undefined;

    if (!isReused) {
      el.dataset.id = node.id;
      this.nodeContainer.appendChild(el);
      this.nodeElementMap.set(node.id, el);
    }

    const imageSource = node.thumbnail || node.image;
    const updatedCache = this.syncNodeContent(el, node, imageSource, existingCache);
    this.nodeRenderCache.set(node.id, updatedCache);

    this.applyNodeStyles(el, node, selectedNodeIds, currentTheme, mindMap);

    let finalX = x;
    if (direction === 'left' && !isRoot) {
      finalX = x - nodeWidth;
    } else if (isRoot) {
      finalX = x - nodeWidth / 2;
    }

    el.style.left = `${finalX}px`;
    el.style.top = `${y}px`;
    el.style.transform = 'translate(0, -50%)'; // Vertically centered on Y
    el.style.zIndex = '10';
    el.style.cursor = 'default';
    el.style.userSelect = 'none';

    this.syncToggleButtons(node, finalX, y, nodeWidth, direction, layoutMode, activeToggleKeys);
  }

  private syncNodeContent(
    el: HTMLElement,
    node: Node,
    imageSource: string | undefined,
    existingCache: RenderedNodeCache | undefined,
  ): RenderedNodeCache {
    const kind: 'image' | 'text' = imageSource ? 'image' : 'text';
    const needsRebuild = !existingCache || existingCache.kind !== kind;

    if (needsRebuild) {
      if (existingCache) {
        this.clearChildren(el);
      }
      el.style.display = '';
      el.style.alignItems = '';
      el.style.justifyContent = '';
      el.style.maxWidth = '';
      el.style.width = '';
    }

    if (imageSource) {
      return this.syncImageNodeContent(
        el,
        node,
        imageSource,
        needsRebuild ? undefined : existingCache,
      );
    }

    return this.syncTextNodeContent(el, node, needsRebuild ? undefined : existingCache);
  }

  private syncImageNodeContent(
    el: HTMLElement,
    node: Node,
    imageSource: string,
    cache: RenderedNodeCache | undefined,
  ): RenderedNodeCache {
    let img: HTMLImageElement;
    if (!cache || !cache.imgElement) {
      img = document.createElement('img');
      img.style.display = 'block';
      el.appendChild(img);

      const zoomBtn = document.createElement('div');
      zoomBtn.appendChild(this.createZoomIconSvg());
      zoomBtn.style.position = 'absolute';
      zoomBtn.style.bottom = '5px';
      zoomBtn.style.right = '5px';
      zoomBtn.style.backgroundColor = 'var(--vscode-editor-background, rgba(255, 255, 255, 0.9))';
      zoomBtn.style.borderRadius = '50%';
      zoomBtn.style.width = '24px';
      zoomBtn.style.height = '24px';
      zoomBtn.style.display = 'flex';
      zoomBtn.style.justifyContent = 'center';
      zoomBtn.style.alignItems = 'center';
      zoomBtn.style.cursor = 'pointer';
      zoomBtn.title = 'Zoom Image';
      zoomBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.2)';
      el.appendChild(zoomBtn);

      zoomBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent selection
        this.zoomNode(node.id);
      });
    } else {
      img = cache.imgElement;
    }

    if (!cache || cache.imageSource !== imageSource) {
      img.src = imageSource;
    }

    const nextWidth = node.imageSize?.width;
    const nextHeight = node.imageSize?.height;
    if (!cache || cache.imageWidth !== nextWidth || cache.imageHeight !== nextHeight) {
      if (node.imageSize) {
        img.style.maxWidth = '';
        img.style.maxHeight = '';
        if (node.imageSize.width > 150) {
          img.style.width = '150px';
          const ratio = 150 / node.imageSize.width;
          img.style.height = `${Math.round(node.imageSize.height * ratio)}px`;
        } else {
          img.style.width = `${node.imageSize.width}px`;
          img.style.height = `${node.imageSize.height}px`;
        }
      } else {
        img.style.width = '';
        img.style.height = '';
        img.style.maxWidth = '150px';
        img.style.maxHeight = '150px';
      }
    }

    return {
      kind: 'image',
      topic: node.topic,
      icon: node.icon,
      imageSource,
      imageWidth: nextWidth,
      imageHeight: nextHeight,
      effectiveMaxWidth: undefined,
      isRoot: node.isRoot,
      imgElement: img,
    };
  }

  private syncTextNodeContent(
    el: HTMLElement,
    node: Node,
    cache: RenderedNodeCache | undefined,
  ): RenderedNodeCache {
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = node.isRoot ? 'center' : 'flex-start';

    let iconElement = cache?.iconElement;
    let textSpan = cache?.textSpan;

    if (!cache || !textSpan) {
      textSpan = document.createElement('span');
      if (node.icon) {
        iconElement = this.createIconElement(node.icon);
        el.appendChild(iconElement);
      }
      this.populateTextSpan(textSpan, node.topic);
      el.appendChild(textSpan);
    } else {
      if (cache.icon !== node.icon) {
        if (iconElement) {
          this.removeElement(iconElement, el);
          iconElement = undefined;
        }
        if (node.icon) {
          iconElement = this.createIconElement(node.icon);
          if (typeof el.insertBefore === 'function') {
            el.insertBefore(iconElement, textSpan);
          } else {
            el.appendChild(iconElement);
          }
        }
      }
      if (cache.topic !== node.topic) {
        this.populateTextSpan(textSpan, node.topic);
      }
    }

    const effectiveMaxWidth =
      node.presentation.customWidth ?? (this.maxWidth !== -1 ? this.maxWidth : undefined);

    if (!cache || cache.effectiveMaxWidth !== effectiveMaxWidth) {
      if (effectiveMaxWidth !== undefined) {
        textSpan.style.whiteSpace = 'pre-wrap';
        textSpan.style.wordWrap = 'break-word';
        textSpan.style.overflowWrap = 'anywhere';
        textSpan.style.minWidth = '0'; // Allow flex to shrink
        el.style.maxWidth = `${effectiveMaxWidth}px`;
        el.style.width = 'max-content';
      } else {
        textSpan.style.whiteSpace = 'pre';
        textSpan.style.wordWrap = '';
        textSpan.style.overflowWrap = '';
        textSpan.style.minWidth = '';
        el.style.maxWidth = '';
        el.style.width = '';
      }
    }

    return {
      kind: 'text',
      topic: node.topic,
      icon: node.icon,
      imageSource: undefined,
      imageWidth: undefined,
      imageHeight: undefined,
      effectiveMaxWidth,
      isRoot: node.isRoot,
      iconElement,
      textSpan,
    };
  }

  private createZoomIconSvg(): SVGSVGElement {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'var(--vscode-icon-foreground, #333)');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '11');
    circle.setAttribute('cy', '11');
    circle.setAttribute('r', '8');
    svg.appendChild(circle);

    const lines: Array<[string, string, string, string]> = [
      ['21', '21', '16.65', '16.65'],
      ['11', '8', '11', '14'],
      ['8', '11', '14', '11'],
    ];
    for (const [x1, y1, x2, y2] of lines) {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
      svg.appendChild(line);
    }
    return svg;
  }

  private createIconElement(icon: string): Element {
    const svgData = SVG_ICONS[icon];
    if (svgData) {
      const svgIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svgIcon.setAttribute('viewBox', svgData.viewBox);
      svgIcon.setAttribute('width', '20');
      svgIcon.setAttribute('height', '20');
      svgIcon.style.width = '20px';
      svgIcon.style.height = '20px';
      svgIcon.style.marginRight = '8px'; // Increased margin for left alignment feel
      svgIcon.style.flexShrink = '0';

      if (typeof DOMParser !== 'undefined' && typeof document.importNode === 'function') {
        const doc = new DOMParser().parseFromString(
          `<svg xmlns="http://www.w3.org/2000/svg">${svgData.path}</svg>`,
          'image/svg+xml',
        );
        Array.from(doc.documentElement.childNodes).forEach((child) => {
          svgIcon.appendChild(document.importNode(child, true));
        });
      }
      return svgIcon;
    }

    // Fallback for emojis or legacy icons
    const iconSpan = document.createElement('span');
    iconSpan.textContent = icon;
    iconSpan.style.marginRight = '6px';
    iconSpan.style.fontSize = '1.2em';
    return iconSpan;
  }

  private populateTextSpan(textSpan: HTMLSpanElement, topic: string): void {
    this.clearChildren(textSpan);
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = topic.split(urlRegex);

    parts.forEach((part) => {
      if (part.match(urlRegex)) {
        const a = document.createElement('a');
        a.href = part;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = part;
        a.style.color = '#3498DB'; // Link color
        a.style.textDecoration = 'underline';
        a.style.cursor = 'pointer';

        // Stop propagation of click to prevent node selection when clicking link
        a.addEventListener('mousedown', (e) => e.stopPropagation());
        a.addEventListener('click', (e) => e.stopPropagation());

        textSpan.appendChild(a);
      } else {
        textSpan.appendChild(document.createTextNode(part));
      }
    });
  }

  private applyNodeStyles(
    el: HTMLElement,
    node: Node,
    selectedNodeIds: Set<string>,
    currentTheme: ThemeDefinition,
    mindMap: MindMap,
  ): void {
    el.className = 'mindmap-node';
    el.style.position = 'absolute';
    el.style.touchAction = 'none'; // Prevent browser native pan/scroll to allow PointerEvents on mobile
    el.style.padding = node.image ? '5px' : '8px 12px';
    el.style.color = '';
    el.style.border = '';
    el.style.backgroundColor = '';

    if (currentTheme.name === 'custom') {
      el.style.color = node.isRoot
        ? 'var(--mindmap-root-color, var(--vscode-editor-foreground, black))'
        : 'var(--mindmap-child-color, var(--vscode-editor-foreground, black))';
    } else {
      el.style.color = node.isRoot ? 'var(--mindmap-root-color)' : 'var(--mindmap-child-color)';
    }

    const themeColor = this.getThemeColor(node, mindMap);
    el.style.setProperty('--node-color', themeColor);

    if (currentTheme.name === 'colorful') {
      if (node.isRoot) {
        el.style.border = '2px solid var(--vscode-editor-foreground, #333)';
      } else {
        el.style.border = `2px solid ${themeColor}`;
      }
    } else if (currentTheme.name === 'custom') {
      if (node.isRoot) {
        const defaultRootBorder = '2px solid var(--vscode-editor-foreground, #333)';
        el.style.border = `var(--mindmap-root-border, ${defaultRootBorder})`;
      } else {
        el.style.border = 'var(--mindmap-child-border, 1px solid #ccc)';
      }
    } else {
      if (node.isRoot) {
        el.style.border = 'var(--mindmap-root-border)';
      } else {
        el.style.border = 'var(--mindmap-child-border)';
      }
    }

    el.style.borderRadius = '4px';
    if (node.isRoot) {
      el.style.fontSize = '1.2em';
      el.style.fontWeight = 'bold';
      if (currentTheme.name !== 'custom') {
        el.style.border = '2px solid var(--vscode-editor-foreground, #333)';
      }
    } else {
      el.style.fontSize = '';
      el.style.fontWeight = '';
    }

    // Apply or reset custom styles
    if (node.style.color) el.style.color = node.style.color;
    if (node.style.fontSize) el.style.fontSize = node.style.fontSize;
    if (node.style.fontWeight) el.style.fontWeight = node.style.fontWeight;
    el.style.fontStyle = node.style.fontStyle ?? '';
    el.style.textDecoration = node.style.textDecoration ?? '';

    // Background handling
    if (node.style.background) {
      el.style.backgroundColor = node.style.background;
    } else if (currentTheme.name === 'custom') {
      el.style.backgroundColor = node.isRoot
        ? 'var(--mindmap-root-background, var(--vscode-editor-background, white))'
        : 'var(--mindmap-child-background, var(--vscode-editor-background, white))';
    } else if (node.isRoot) {
      el.style.backgroundColor = 'var(--mindmap-root-background)';
    } else {
      const fallbackBg =
        currentTheme.name === 'colorful' ? 'var(--vscode-editor-background, white)' : 'inherit';
      el.style.backgroundColor = `var(--mindmap-child-background, ${fallbackBg})`;
    }

    if (selectedNodeIds.has(node.id)) {
      el.style.outline = '2px solid var(--vscode-focusBorder, #007bff)';
      el.style.boxShadow = '0 0 5px var(--vscode-focusBorder, rgba(0, 123, 255, 0.5))';
      el.dataset.selected = 'true';
    } else {
      el.style.outline = '';
      el.style.boxShadow = '';
      delete el.dataset.selected;
    }
  }

  private syncToggleButtons(
    node: Node,
    finalX: number,
    y: number,
    nodeWidth: number,
    direction: 'left' | 'right',
    layoutMode: LayoutMode,
    activeToggleKeys?: Set<string>,
  ): void {
    if (node.children.length === 0 || !this.options.onToggleFold) return;

    const targets: Array<{ side: 'left' | 'right'; x: number }> = [];
    if (node.isRoot && layoutMode === 'Both') {
      targets.push({ side: 'right', x: finalX + nodeWidth });
      targets.push({ side: 'left', x: finalX });
    } else {
      let isRightSide = direction === 'right';
      if (node.isRoot) {
        isRightSide = layoutMode !== 'Left';
      }
      targets.push({
        side: isRightSide ? 'right' : 'left',
        x: isRightSide ? finalX + nodeWidth : finalX,
      });
    }

    for (const target of targets) {
      const key = `${node.id}:${target.side}`;
      activeToggleKeys?.add(key);

      const existingBtn = this.toggleButtonMap.get(key);
      let toggleBtn: HTMLDivElement;
      if (existingBtn && existingBtn.parentNode === this.nodeContainer) {
        toggleBtn = existingBtn;
      } else {
        toggleBtn = document.createElement('div');
        toggleBtn.className = 'mindmap-toggle-btn';
        toggleBtn.style.position = 'absolute';
        toggleBtn.style.width = '16px';
        toggleBtn.style.height = '16px';
        toggleBtn.style.fontSize = '12px';
        toggleBtn.style.lineHeight = '14px';
        toggleBtn.style.textAlign = 'center';
        toggleBtn.style.borderRadius = '50%';
        toggleBtn.style.border = '1px solid var(--vscode-widget-border, #999)';
        toggleBtn.style.backgroundColor = 'var(--vscode-editor-background, #fff)';
        toggleBtn.style.color = 'var(--vscode-editor-foreground, #000)';
        toggleBtn.style.cursor = 'pointer';
        toggleBtn.style.zIndex = '11';
        toggleBtn.style.userSelect = 'none';
        toggleBtn.style.transform = 'translate(-50%, -50%)';

        toggleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.options.onToggleFold?.(node.id);
        });

        this.nodeContainer.appendChild(toggleBtn);
        this.toggleButtonMap.set(key, toggleBtn);
      }

      const nextText = node.presentation.isFolded ? '+' : '-';
      if (toggleBtn.textContent !== nextText) {
        toggleBtn.textContent = nextText;
      }
      toggleBtn.style.left = `${target.x}px`;
      toggleBtn.style.top = `${y}px`;
    }
  }

  public measureNode(node: Node, mindMap?: MindMap): { width: number; height: number } {
    if (this.measureCache.has(node.id)) {
      return this.measureCache.get(node.id)!;
    }

    const imageSource = node.thumbnail || node.image;
    if (imageSource) {
      if (node.imageSize) {
        if (node.imageSize.width > 150) {
          const ratio = node.imageSize.height / node.imageSize.width;
          const result = { width: 160, height: 150 * ratio + 10 };
          this.measureCache.set(node.id, result);
          return result;
        }
        const result = { width: node.imageSize.width + 10, height: node.imageSize.height + 10 };
        this.measureCache.set(node.id, result);
        return result;
      }
      // Return fixed size for images + padding estimate
      // Max 150x150 + padding 10
      const result = { width: 160, height: 160 };
      this.measureCache.set(node.id, result);
      return result;
    }

    const el = document.createElement('div');
    el.className = 'mindmap-node';
    el.style.visibility = 'hidden';
    el.style.position = 'absolute';

    // Replicate render logic for measurement
    el.style.display = 'flex';
    el.style.alignItems = 'center';

    if (node.icon) {
      const svgData = SVG_ICONS[node.icon];
      if (svgData) {
        // SVG Placeholder for measurement
        const iconPlaceholder = document.createElement('div');
        iconPlaceholder.style.width = '20px';
        iconPlaceholder.style.height = '20px';
        iconPlaceholder.style.marginRight = '8px';
        iconPlaceholder.style.flexShrink = '0';
        el.appendChild(iconPlaceholder);
      } else {
        // Fallback for emojis
        const iconSpan = document.createElement('span');
        iconSpan.textContent = node.icon;
        iconSpan.style.marginRight = '6px';
        iconSpan.style.fontSize = '1.2em';
        el.appendChild(iconSpan);
      }
    }

    const textSpan = document.createElement('span');
    textSpan.textContent = node.topic;
    el.appendChild(textSpan);

    const effectiveMaxWidth =
      node.presentation.customWidth ?? (this.maxWidth !== -1 ? this.maxWidth : undefined);

    if (effectiveMaxWidth !== undefined) {
      textSpan.style.whiteSpace = 'pre-wrap';
      textSpan.style.wordWrap = 'break-word';
      textSpan.style.overflowWrap = 'anywhere';
      textSpan.style.minWidth = '0'; // Allow flex to shrink
      el.style.maxWidth = `${effectiveMaxWidth}px`;
      el.style.width = 'max-content';
    } else {
      textSpan.style.whiteSpace = 'pre';
    }
    el.style.padding = '8px 12px';

    const mTheme = ThemeRegistry.getInstance().getCurrentTheme();
    const mThemeColor = mindMap ? this.getThemeColor(node, mindMap) : '#ccc';
    el.style.setProperty('--node-color', mThemeColor);

    if (mTheme.name === 'colorful') {
      if (node.isRoot) {
        el.style.border = '2px solid var(--vscode-editor-foreground, #333)';
      } else {
        el.style.border = `2px solid ${mThemeColor}`;
      }
    } else if (mTheme.name === 'custom') {
      if (node.isRoot) {
        el.style.border = 'var(--mindmap-root-border, 2px solid #333)';
      } else {
        el.style.border = 'var(--mindmap-child-border, 1px solid #ccc)';
      }
    } else {
      if (node.isRoot) {
        el.style.border = 'var(--mindmap-root-border)';
      } else {
        el.style.border = 'var(--mindmap-child-border)';
      }
    }

    if (node.isRoot) {
      el.style.fontSize = '1.2em';
      el.style.fontWeight = 'bold';
      if (mTheme.name !== 'custom') {
        el.style.border = '2px solid var(--vscode-editor-foreground, #333)';
      }
    }

    // Apply custom styles to measurement element
    if (node.style.color) el.style.color = node.style.color;
    if (node.style.fontSize) el.style.fontSize = node.style.fontSize;
    if (node.style.fontWeight) el.style.fontWeight = node.style.fontWeight;
    if (node.style.fontStyle) el.style.fontStyle = node.style.fontStyle;
    if (node.style.textDecoration) el.style.textDecoration = node.style.textDecoration;
    if (node.style.background) el.style.backgroundColor = node.style.background;

    this.nodeContainer.appendChild(el);
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    this.nodeContainer.removeChild(el);

    const result = { width: width || 100, height: height || 40 };
    this.measureCache.set(node.id, result);
    return result;
  }

  private syncConnections(connections: ConnectionLayout[], mindMap: MindMap): void {
    const activeConnectionIds = new Set<string>();
    const currentTheme = ThemeRegistry.getInstance().getCurrentTheme();

    for (const conn of connections) {
      activeConnectionIds.add(conn.toNodeId);
      const targetNode = mindMap.findNode(conn.toNodeId);
      const color = targetNode ? this.getThemeColor(targetNode, mindMap) : '#ccc';
      this.upsertConnection(
        conn.toNodeId,
        conn.fromX,
        conn.fromY,
        conn.toX,
        conn.toY,
        color,
        mindMap.theme,
        currentTheme,
      );
    }

    for (const [toNodeId, path] of this.connectionElementMap.entries()) {
      if (!activeConnectionIds.has(toNodeId)) {
        this.removeElement(path, this.svg);
        this.connectionElementMap.delete(toNodeId);
      }
    }
  }

  private clearChildren(el: Element): void {
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      el.textContent = '';
    }
  }

  private removeElement(el: Element, fallbackParent?: Element): void {
    if (typeof el.remove === 'function') {
      el.remove();
    } else if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
      el.parentNode.removeChild(el);
    } else if (fallbackParent && typeof fallbackParent.removeChild === 'function') {
      fallbackParent.removeChild(el);
    }
  }

  private upsertConnection(
    toNodeId: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string = '#ccc',
    theme: string = 'default',
    currentTheme: ThemeDefinition = ThemeRegistry.getInstance().getCurrentTheme(),
  ): void {
    const existingPath = this.connectionElementMap.get(toNodeId);
    let path: SVGPathElement;
    if (existingPath && existingPath.parentNode === this.svg) {
      path = existingPath;
    } else {
      path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-width', '2');
      this.svg.appendChild(path);
      this.connectionElementMap.set(toNodeId, path);
    }

    // Bezier curve
    const c1x = x1 + (x2 - x1) / 2;
    const c2x = x1 + (x2 - x1) / 2;
    const d = `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
    if (typeof path.getAttribute !== 'function' || path.getAttribute('d') !== d) {
      path.setAttribute('d', d);
    }

    if (theme === 'custom') {
      // Clear explicit stroke attribute so CSS variable override applies cleanly
      if (typeof path.removeAttribute === 'function') {
        path.removeAttribute('stroke');
      }
      path.style.stroke = `var(--mindmap-connection-color, ${color})`;
    } else if (currentTheme.name === 'colorful' || theme === 'colorful') {
      path.setAttribute('stroke', color);
      path.style.stroke = color;
    } else {
      path.style.stroke = 'var(--mindmap-connection-color)';
      // Set attribute as fallback for some SVG renderers
      const fallbackColor = currentTheme.styles?.connection?.color || color;
      path.setAttribute('stroke', fallbackColor);
    }
  }

  public zoomNode(nodeId: string): void {
    const node = this.mindMap?.findNode(nodeId);
    if (node) {
      const imageSource = node.thumbnail || node.image;
      if (imageSource) {
        let displayData = imageSource;
        if (node.imageRef && this.options.getImage) {
          const fullData = this.options.getImage(node.imageRef);
          if (fullData) displayData = fullData;
        }
        this.showImageModal(displayData);
      }
    }
  }

  private showImageModal(imageData: string): void {
    if (this.options.onImageZoom) {
      this.options.onImageZoom(true);
    }
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100vw';
    modal.style.height = '100vh';
    modal.style.backgroundColor = 'rgba(0,0,0,0.8)';
    modal.style.zIndex = '1000';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.cursor = 'zoom-out';

    const img = document.createElement('img');
    img.src = imageData;
    img.style.maxWidth = '90%';
    img.style.maxHeight = '90%';
    img.style.boxShadow = '0 0 20px rgba(0,0,0,0.5)';

    modal.appendChild(img);
    document.body.appendChild(modal);

    // Forward declaration for closure
    // eslint-disable-next-line prefer-const
    let handleKeydown: (e: KeyboardEvent) => void;

    const closeModal = () => {
      if (document.body.contains(modal)) {
        document.body.removeChild(modal);
      }
      if (handleKeydown) {
        document.removeEventListener('keydown', handleKeydown, true);
      }
      if (this.options.onImageZoom) {
        this.options.onImageZoom(false);
      }
      this.container.focus();
    };

    handleKeydown = (e: KeyboardEvent) => {
      e.stopPropagation();
      e.preventDefault();
      closeModal();
    };

    document.addEventListener('keydown', handleKeydown, true);

    modal.addEventListener('click', () => {
      closeModal();
    });
  }

  /**
   * Get the cached DOM element for a given node ID.
   */
  getNodeElement(nodeId: string): HTMLElement | undefined {
    return this.nodeElementMap.get(nodeId);
  }

  /**
   * Update selection styles without full DOM rebuild.
   * Only modifies outline and boxShadow on existing DOM elements.
   */
  updateSelection(selectedNodeIds: Set<string>): void {
    // Clear previous selection styles
    for (const prevId of this.previousSelectedIds) {
      if (!selectedNodeIds.has(prevId)) {
        const el = this.nodeElementMap.get(prevId);
        if (el) {
          el.style.outline = '';
          el.style.boxShadow = '';
          delete el.dataset.selected;
        }
      }
    }

    // Apply new selection styles
    for (const id of selectedNodeIds) {
      const el = this.nodeElementMap.get(id);
      if (el) {
        el.style.outline = '2px solid var(--vscode-focusBorder, #007bff)';
        el.style.boxShadow = '0 0 5px var(--vscode-focusBorder, rgba(0, 123, 255, 0.5))';
        el.dataset.selected = 'true';
      }
    }

    this.previousSelectedIds = new Set(selectedNodeIds);
  }
}
