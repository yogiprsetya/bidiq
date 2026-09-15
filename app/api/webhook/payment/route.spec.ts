import { beforeEach, describe, expect, it, vi } from 'vitest';

const verifyWebhookRequestMock = vi.fn();

const dbMock = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  transaction: vi.fn(),
};

vi.mock('~/utils/payment/verify', () => ({
  verifyWebhookRequest: (...args: unknown[]) => verifyWebhookRequestMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

const { POST } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';
const TOPUP_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const topupRow = {
  id: TOPUP_ID,
  userId: USER_ID,
  invoiceId: 'BIDIQ-FRESHGRAD-11111111-123',
  amountIdr: 25000,
  credits: 5,
  method: 'qris',
  status: 'pending',
};

const webhookRequest = (payload: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api/webhook/payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });

const completedPayload = {
  event_type: 'payment.completed',
  data: {
    payment_id: 'pay-uuid-1',
    order_id: 'BIDIQ-FRESHGRAD-11111111-123',
    amount: 25000,
    status: 'completed',
    payment_method: 'qris',
    completed_at: '2026-06-18T12:00:00Z',
  },
};

const mockSelectReturning = (rows: unknown[]) => {
  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockResolvedValueOnce(rows),
    }),
  });
};

const mockUpdateReturning = (rows: unknown[]) => {
  dbMock.update.mockReturnValueOnce({
    set: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({
        returning: vi.fn().mockResolvedValueOnce(rows),
      }),
    }),
  });
};

const mockInsertResolving = () => {
  dbMock.insert.mockReturnValueOnce({
    values: vi.fn().mockResolvedValueOnce([]),
  });
};

const mockTransactionPassthrough = () => {
  dbMock.transaction.mockImplementationOnce(async (cb: (tx: typeof dbMock) => Promise<unknown>) => cb(dbMock));
};

describe('POST /api/webhook/payment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyWebhookRequestMock.mockReturnValue(true);
  });

  it('returns 401 when signature invalid', async () => {
    verifyWebhookRequestMock.mockReturnValueOnce(false);

    const response = await POST(webhookRequest(completedPayload));

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    const response = await POST(webhookRequest('not-json{'));

    expect(response.status).toBe(400);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid payload shape', async () => {
    const response = await POST(webhookRequest({ event_type: 'payment.completed', data: {} }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('acks payment.test without touching db', async () => {
    const response = await POST(
      webhookRequest({
        event_type: 'payment.test',
        data: { payment_id: 'x', order_id: 'y', amount: 1, status: 'ok' },
      })
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.webhook.eventType).toBe('payment.test');
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('acks non-completed events without crediting', async () => {
    const response = await POST(
      webhookRequest({
        event_type: 'payment.failed',
        data: { payment_id: 'x', order_id: 'y', amount: 1, status: 'failed' },
      })
    );

    expect(response.status).toBe(200);
    expect(dbMock.select).not.toHaveBeenCalled();
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it('returns 404 when topup missing', async () => {
    mockSelectReturning([]);

    const response = await POST(webhookRequest(completedPayload));

    expect(response.status).toBe(404);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it('marks paid, credits ledger once, returns topup', async () => {
    mockSelectReturning([topupRow]);
    mockTransactionPassthrough();
    mockUpdateReturning([{ ...topupRow, status: 'paid' }]);
    mockInsertResolving();

    const response = await POST(webhookRequest(completedPayload));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.topup.status).toBe('paid');
    expect(dbMock.update).toHaveBeenCalledOnce();
    expect(dbMock.insert).toHaveBeenCalledOnce();

    const ledgerTable = dbMock.insert.mock.calls[0][0];

    expect(ledgerTable).toBeDefined();
  });

  it('is idempotent when topup already paid', async () => {
    mockSelectReturning([{ ...topupRow, status: 'paid' }]);

    const response = await POST(webhookRequest(completedPayload));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.topup.status).toBe('paid');
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 400 when webhook amount does not match topup', async () => {
    mockSelectReturning([topupRow]);

    const response = await POST(
      webhookRequest({
        ...completedPayload,
        data: { ...completedPayload.data, amount: 1000 },
      })
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 400 and skips the db when a completed event omits the amount', async () => {
    const response = await POST(
      webhookRequest({
        event_type: 'payment.completed',
        data: {
          payment_id: 'pay-uuid-1',
          order_id: 'BIDIQ-FRESHGRAD-11111111-123',
          status: 'completed',
        },
      })
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
    expect(dbMock.transaction).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('acks a non-completed event that omits the amount', async () => {
    const response = await POST(
      webhookRequest({
        event_type: 'payment.expired',
        data: { order_id: 'BIDIQ-FRESHGRAD-11111111-123', status: 'expired' },
      })
    );

    expect(response.status).toBe(200);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('skips crediting when a concurrent request already claimed the topup', async () => {
    mockSelectReturning([topupRow]);
    mockTransactionPassthrough();
    mockUpdateReturning([]);

    const response = await POST(webhookRequest(completedPayload));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.topup.status).toBe('paid');
    expect(dbMock.insert).not.toHaveBeenCalled();
  });
});
