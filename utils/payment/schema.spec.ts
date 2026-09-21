import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOPUP_SOURCE,
  extractEventType,
  isCompletedEvent,
  isTestEvent,
  topupSourceEnum,
  webhookEventSchema,
} from './schema';

describe('topupSourceEnum', () => {
  it('accepts the two documented sources', () => {
    expect(topupSourceEnum.safeParse('topup').success).toBe(true);
    expect(topupSourceEnum.safeParse('bonus').success).toBe(true);
  });

  it('rejects undocumented sources', () => {
    expect(topupSourceEnum.safeParse('refund').success).toBe(false);
    expect(topupSourceEnum.safeParse('').success).toBe(false);
  });

  it('exposes a default the enum accepts', () => {
    expect(topupSourceEnum.safeParse(DEFAULT_TOPUP_SOURCE).success).toBe(true);
  });
});

describe('extractEventType', () => {
  it('reads event_type from the root', () => {
    expect(extractEventType({ event_type: 'payment.completed' })).toBe('payment.completed');
  });

  it('falls back to type, event, and nested event_type', () => {
    expect(extractEventType({ type: 'payment.completed' })).toBe('payment.completed');
    expect(extractEventType({ event: 'payment.completed' })).toBe('payment.completed');
    expect(extractEventType({ data: { event_type: 'payment.completed' } })).toBe('payment.completed');
  });

  it('ignores empty candidates', () => {
    expect(extractEventType({ event_type: '', type: 'payment.failed' })).toBe('payment.failed');
  });

  it('returns null for non-objects and missing event', () => {
    expect(extractEventType(null)).toBeNull();
    expect(extractEventType('payment.completed')).toBeNull();
    expect(extractEventType(['payment.completed'])).toBeNull();
    expect(extractEventType({ data: { order_id: 'x' } })).toBeNull();
  });
});

describe('isTestEvent', () => {
  it('accepts test event aliases case-insensitively', () => {
    expect(isTestEvent('payment.test')).toBe(true);
    expect(isTestEvent('TEST')).toBe(true);
    expect(isTestEvent('ping')).toBe(true);
  });

  it('rejects non-test events and empty values', () => {
    expect(isTestEvent('payment.completed')).toBe(false);
    expect(isTestEvent(null)).toBe(false);
    expect(isTestEvent(undefined)).toBe(false);
  });
});

describe('isCompletedEvent', () => {
  it('accepts the documented completed event and status', () => {
    expect(isCompletedEvent('payment.completed', 'completed')).toBe(true);
    expect(isCompletedEvent('PAYMENT.COMPLETED', 'Completed')).toBe(true);
  });

  it('rejects undocumented event aliases even with a completed status', () => {
    expect(isCompletedEvent('payment.paid', 'completed')).toBe(false);
    expect(isCompletedEvent('payment.success', 'completed')).toBe(false);
  });

  it('rejects undocumented statuses on the completed event', () => {
    expect(isCompletedEvent('payment.completed', 'settlement')).toBe(false);
    expect(isCompletedEvent('payment.completed', 'capture')).toBe(false);
    expect(isCompletedEvent('payment.completed', 'done')).toBe(false);
  });

  it('rejects completed status on non-completed events', () => {
    expect(isCompletedEvent('payment.failed', 'completed')).toBe(false);
    expect(isCompletedEvent('payment.expired', 'completed')).toBe(false);
    expect(isCompletedEvent('payment.unknown', 'completed')).toBe(false);
  });

  it('rejects completed events with a non-completed status', () => {
    expect(isCompletedEvent('payment.completed', 'pending')).toBe(false);
    expect(isCompletedEvent('payment.completed', 'failed')).toBe(false);
  });
});

describe('webhookEventSchema', () => {
  it('parses the documented SumoPod payload', () => {
    const parsed = webhookEventSchema.parse({
      event_type: 'payment.completed',
      data: {
        payment_id: 'pay-uuid-1',
        order_id: 'BIDIQ-FRESHGRAD-11111111-123',
        amount: 25000,
        status: 'completed',
      },
    });

    expect(parsed.event_type).toBe('payment.completed');
    expect(parsed.data.amount).toBe(25000);
  });

  it('canonicalizes aliased field names and string amounts', () => {
    const parsed = webhookEventSchema.parse({
      type: 'payment.completed',
      data: {
        id: 'pay-uuid-1',
        orderId: 'BIDIQ-FRESHGRAD-11111111-123',
        gross_amount: '25000',
        payment_status: 'completed',
        method: 'qris',
        paidAt: '2026-06-18T12:00:00Z',
      },
    });

    expect(parsed.event_type).toBe('payment.completed');
    expect(parsed.data).toMatchObject({
      payment_id: 'pay-uuid-1',
      order_id: 'BIDIQ-FRESHGRAD-11111111-123',
      amount: 25000,
      status: 'completed',
      payment_method: 'qris',
      completed_at: '2026-06-18T12:00:00Z',
    });
  });

  it('accepts a flat payload without a data envelope', () => {
    const parsed = webhookEventSchema.parse({
      event_type: 'payment.completed',
      order_id: 'BIDIQ-FRESHGRAD-11111111-123',
      amount: 25000,
      status: 'completed',
    });

    expect(parsed.data.order_id).toBe('BIDIQ-FRESHGRAD-11111111-123');
    expect(parsed.data.amount).toBe(25000);
  });

  it('defaults an unknown event type instead of failing', () => {
    const parsed = webhookEventSchema.parse({
      data: { order_id: 'BIDIQ-FRESHGRAD-11111111-123', status: 'completed' },
    });

    expect(parsed.event_type).toBe('payment.unknown');
  });

  it('rejects payloads without an order id', () => {
    expect(
      webhookEventSchema.safeParse({ event_type: 'payment.completed', data: { status: 'completed' } }).success
    ).toBe(false);
  });

  it('rejects payloads without a status', () => {
    expect(
      webhookEventSchema.safeParse({ event_type: 'payment.completed', data: { order_id: 'BIDIQ-1' } }).success
    ).toBe(false);
  });
});
