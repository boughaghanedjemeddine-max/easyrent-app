// Domain Event Bus — lightweight pub/sub for in-app domain events

export type DomainEventType =
  | 'RentalCreated'
  | 'RentalClosed'
  | 'PaymentReceived'
  | 'VehicleMaintenanceDue'
  | 'InsuranceExpiringSoon'
  | 'RentalOverdue'
  | 'ReservationConfirmed'
  | 'LicenseExpiringSoon';

export interface DomainEvent {
  type: DomainEventType;
  payload: Record<string, unknown>;
  timestamp: Date;
  id: string;
}

type Listener = (event: DomainEvent) => void;

class EventBus {
  private listeners: Map<DomainEventType, Set<Listener>> = new Map();

  on(type: DomainEventType, listener: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
    return () => this.listeners.get(type)?.delete(listener);
  }

  emit(type: DomainEventType, payload: Record<string, unknown> = {}) {
    const event: DomainEvent = {
      type,
      payload,
      timestamp: new Date(),
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this.listeners.get(type)?.forEach((fn) => fn(event));
    return event;
  }

  off(type: DomainEventType, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }
}

export const eventBus = new EventBus();
