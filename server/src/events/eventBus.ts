type AppEventPayload = Record<string, unknown>;
type AppEventHandler<TPayload extends AppEventPayload = AppEventPayload> = (payload: TPayload) => void | Promise<void>;

class EventBus {
  private readonly handlers = new Map<string, Set<AppEventHandler>>();

  on<TPayload extends AppEventPayload>(eventName: string, handler: AppEventHandler<TPayload>) {
    const handlers = this.handlers.get(eventName) ?? new Set<AppEventHandler>();
    handlers.add(handler as AppEventHandler);
    this.handlers.set(eventName, handlers);

    return () => handlers.delete(handler as AppEventHandler);
  }

  async emit<TPayload extends AppEventPayload>(eventName: string, payload: TPayload) {
    const handlers = this.handlers.get(eventName) ?? new Set<AppEventHandler>();
    await Promise.all([...handlers].map((handler) => handler(payload)));
  }
}

export const eventBus = new EventBus();
