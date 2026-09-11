import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { buildOrderId, createSandboxInvoice } = await import('./client');

describe('buildOrderId', () => {
  it('builds BIDIQ order id with package and user prefix', () => {
    const orderId = buildOrderId('11111111-1111-4111-8111-111111111111', 'freshgrad');

    expect(orderId).toMatch(/^BIDIQ-FRESHGRAD-11111111-\d+$/);
  });
});

describe('createSandboxInvoice', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('posts to SumoPod sandbox with order_id, amount, currency, QRIS code', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        payment_id: 'pay-uuid-1',
        order_id: 'BIDIQ-FRESHGRAD-11111111-123',
        amount: 25000,
        fee: 475,
        net_amount: 24525,
        payment_link_url: 'https://pay.sumopod.com/pay/pay-uuid-1',
        status: 'pending',
        expires_at: '2026-01-01T12:00:00Z',
      }),
    });

    const result = await createSandboxInvoice({
      userId: '11111111-1111-4111-8111-111111111111',
      packageId: 'freshgrad',
      method: 'qris',
      amountIdr: 25000,
      credits: 5,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toContain('/api/v1/payments');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['X-Api-Key']).toBeDefined();
    const body = JSON.parse(init.body as string);

    expect(body.amount).toBe(25000);
    expect(body.currency).toBe('IDR');
    expect(body.payment_method_type_code).toBe('QRIS');
    expect(body.order_id).toMatch(/^BIDIQ-FRESHGRAD-/);

    expect(result.paymentId).toBe('pay-uuid-1');
    expect(result.paymentUrl).toBe('https://pay.sumopod.com/pay/pay-uuid-1');
    expect(result.qrPayload).toBe('https://pay.sumopod.com/pay/pay-uuid-1');
    expect(result.status).toBe('pending');
  });

  it('throws when SumoPod responds non-ok', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });

    await expect(
      createSandboxInvoice({
        userId: '11111111-1111-4111-8111-111111111111',
        packageId: 'freshgrad',
        method: 'qris',
        amountIdr: 25000,
        credits: 5,
      })
    ).rejects.toThrow(/SumoPod/);

    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
