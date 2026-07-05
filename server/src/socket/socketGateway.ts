export type RealtimeEvent = {
  organizationId: string;
  channel: "notifications" | "recognition" | "announcements" | "dashboard";
  event: string;
  payload: Record<string, unknown>;
};

export interface SocketGateway {
  publish(event: RealtimeEvent): void;
}

export class NoopSocketGateway implements SocketGateway {
  publish(_event: RealtimeEvent) {
    // Socket.IO implementation will be registered in the real-time module.
  }
}

export const socketGateway = new NoopSocketGateway();
