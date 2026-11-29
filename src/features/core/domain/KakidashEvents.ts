import { MindMapData } from './MindMapData';
import { NotificationType } from '../../../shared/kernel/NotificationHandler';

export type KakidashCommandArgs = {
  name: string;
  args?: unknown;
};

/**
 * Payload emitted with the `notification` event when user-facing messages are triggered.
 */
export type KakidashNotificationPayload = {
  /** Localized notification text. */
  message: string;
  /** Severity level of the notification. */
  type: NotificationType;
};

export type KakidashEventMap = {
  'node:select': string | null; // Node ID or null
  'selection:change': string[];
  'node:add': { id: string; topic: string };
  'node:remove': string; // Node ID
  'node:update': { id: string; topic: string };
  'node:move': { nodeId: string; newParentId: string; position?: string };
  'model:load': MindMapData;
  'model:change': void; // Generic change event
  command: KakidashCommandArgs; // Command Execution Event
  notification: KakidashNotificationPayload; // User-facing notification event
};

/**
 * Event bus interface for emitting and subscribing to Kakidash domain events.
 */
export interface IMindMapEventBus {
  /**
   * Emits an event with the specified payload.
   * @param event Event name.
   * @param payload Event payload.
   */
  emit<K extends keyof KakidashEventMap>(event: K, payload: KakidashEventMap[K]): void;
  /**
   * Subscribes to an event.
   * @param event Event name.
   * @param handler Listener callback.
   */
  on<K extends keyof KakidashEventMap>(
    event: K,
    handler: (payload: KakidashEventMap[K]) => void,
  ): void;
  /**
   * Unsubscribes from an event.
   * @param event Event name.
   * @param handler Listener callback.
   */
  off<K extends keyof KakidashEventMap>(
    event: K,
    handler: (payload: KakidashEventMap[K]) => void,
  ): void;
}
