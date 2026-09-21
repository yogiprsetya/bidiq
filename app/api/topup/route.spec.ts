import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionUserIdMock = vi.fn();
const createSandboxInvoiceMock = vi.fn();

const dbMock = {
  insert: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

vi.mock('~/utils/payment/client', () => ({
  createSandboxInvoice: (...args: unknown[]) => createSandboxInvoiceMock(...args),
}));

const { POST } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const jsonRequest = (body: unknown) =>
  new Request('http://localhost/api/topup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const mockInsertReturning = (row: unknown) => {
  const values = vi.fn().mockReturnValueOnce({
    returning: vi.fn().mockResolvedValueOnce([row]),
  });

  dbMock.insert.mockReturnValueOnce({ values });

  return values;
};

const mockInvoice = (overrides: Record<string, unknown> = {}) => ({
  paymentId: 'pay-uuid-1',
  orderId: 'BIDIQ-FRESHGRAD-11111111-123',
  amount: 25000,
  paymentUrl: 'https://pay.sumopod.com/pay/pay-uuid-1',
  qrPayload: 'https://pay.sumopod.com/pay/pay-uuid-1',
  status: 'pending',
  ...overrides,
});

const validPayload = { packageId: 'freshgrad', method: 'qris' };

describe('POST /api/topup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await POST(jsonRequest(validPayload));

    expect(response.status).toBe(401);
    expect(createSandboxInvoiceMock).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest('not-json{'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('BAD_REQUEST');
    expect(createSandboxInvoiceMock).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('rejects unknown packageId with field errors', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest({ packageId: 'mega', method: 'qris' }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors.packageId).toBeDefined();
    expect(createSandboxInvoiceMock).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('rejects non-qris method with field errors', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest({ packageId: 'freshgrad', method: 'va' }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors.method).toBeDefined();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('rejects empty payload with field errors', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest({}));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors).toBeDefined();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('creates pending topup with SumoPod order id and returns 201', async () => {
    mockSession(USER_ID);
    createSandboxInvoiceMock.mockResolvedValueOnce(mockInvoice());
    mockInsertReturning({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      userId: USER_ID,
      invoiceId: 'BIDIQ-FRESHGRAD-11111111-123',
      amountIdr: 25000,
      credits: 5,
      method: 'qris',
      status: 'pending',
      paymentUrl: 'https://pay.sumopod.com/pay/pay-uuid-1',
      qrPayload: 'https://pay.sumopod.com/pay/pay-uuid-1',
    });

    const response = await POST(jsonRequest(validPayload));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.data.topup.status).toBe('pending');
    expect(body.data.topup.invoiceId).toBe('BIDIQ-FRESHGRAD-11111111-123');
    expect(body.data.topup.paymentUrl).toBe('https://pay.sumopod.com/pay/pay-uuid-1');
    expect(createSandboxInvoiceMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        packageId: 'freshgrad',
        method: 'qris',
        amountIdr: 25000,
        credits: 5,
      })
    );
  });

  it('passes junior package amount and credits', async () => {
    mockSession(USER_ID);
    createSandboxInvoiceMock.mockResolvedValueOnce(mockInvoice({ orderId: 'BIDIQ-JUNIOR-11111111-1' }));
    mockInsertReturning({ id: 'b', userId: USER_ID, invoiceId: 'BIDIQ-JUNIOR-11111111-1', status: 'pending' });

    await POST(jsonRequest({ packageId: 'junior', method: 'qris' }));

    expect(createSandboxInvoiceMock).toHaveBeenCalledWith(
      expect.objectContaining({ packageId: 'junior', method: 'qris', amountIdr: 50000, credits: 12 })
    );
  });

  it('saves topup row with pending status and topup source', async () => {
    mockSession(USER_ID);
    createSandboxInvoiceMock.mockResolvedValueOnce(mockInvoice());
    const values = mockInsertReturning({
      id: 'c',
      userId: USER_ID,
      invoiceId: 'BIDIQ-FRESHGRAD-11111111-123',
      status: 'pending',
    });

    await POST(jsonRequest(validPayload));

    expect(dbMock.insert).toHaveBeenCalledOnce();
    const table = dbMock.insert.mock.calls[0][0];

    expect(table).toBeDefined();
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER_ID, status: 'pending', source: 'topup' })
    );
  });

  it('returns 500 when SumoPod client fails', async () => {
    mockSession(USER_ID);
    createSandboxInvoiceMock.mockRejectedValueOnce(new Error('SumoPod down'));

    const response = await POST(jsonRequest(validPayload));

    expect(response.status).toBe(500);
    expect(dbMock.insert).not.toHaveBeenCalled();
  });
});
