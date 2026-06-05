import { createSign } from 'crypto';
import { Order, OrderInput } from './types';

const SHEET_NAME = 'Orders';
const HEADERS = [
  'id',
  'createdAt',
  'clientName',
  'phone',
  'item',
  'service',
  'price',
  'paid',
  'dueDate',
  'status',
  'comment'
];

type ServiceAccount = {
  client_email: string;
  private_key: string;
};

type SheetsValueResponse = {
  values?: string[][];
};

type SpreadsheetMeta = {
  sheets?: Array<{ properties?: { title?: string; sheetId?: number } }>;
};

let cachedToken: { token: string; expiresAt: number } | null = null;

function getCredentials(): ServiceAccount {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64;
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 is missing');

  const decoded = Buffer.from(raw, 'base64').toString('utf8');
  const credentials = JSON.parse(decoded) as ServiceAccount;

  if (!credentials.client_email || !credentials.private_key) {
    throw new Error('Service account JSON must include client_email and private_key');
  }

  return credentials;
}

function getSheetId() {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!sheetId) throw new Error('GOOGLE_SHEET_ID is missing');
  return sheetId;
}

function base64Url(input: string | Buffer) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 60 > now) return cachedToken.token;

  const credentials = getCredentials();
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };

  const unsignedJwt = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(claim))}`;
  const signer = createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  signer.end();
  const signature = signer.sign(credentials.private_key);
  const jwt = `${unsignedJwt}.${base64Url(signature)}`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || data.error || 'Google auth failed');

  cachedToken = { token: data.access_token, expiresAt: now + Number(data.expires_in || 3600) };
  return cachedToken.token;
}

async function googleRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSheetId()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {})
    },
    cache: 'no-store'
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(data.error?.message || 'Google Sheets request failed');
  return data as T;
}

async function getValues(range: string) {
  const encodedRange = encodeURIComponent(range);
  return googleRequest<SheetsValueResponse>(`/values/${encodedRange}`);
}

async function updateValues(range: string, values: string[][]) {
  const encodedRange = encodeURIComponent(range);
  return googleRequest(`/values/${encodedRange}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    body: JSON.stringify({ values })
  });
}

async function appendValues(range: string, values: string[][]) {
  const encodedRange = encodeURIComponent(range);
  return googleRequest(`/values/${encodedRange}:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    body: JSON.stringify({ values })
  });
}

async function batchUpdate(requests: unknown[]) {
  return googleRequest(':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ requests })
  });
}

async function ensureHeaderRow() {
  const meta = await googleRequest<SpreadsheetMeta>('');
  const hasSheet = meta.sheets?.some((s) => s.properties?.title === SHEET_NAME);

  if (!hasSheet) {
    await batchUpdate([{ addSheet: { properties: { title: SHEET_NAME } } }]);
  }

  const header = await getValues(`${SHEET_NAME}!A1:K1`);
  const firstRow = header.values?.[0] || [];
  if (firstRow.join('|') !== HEADERS.join('|')) {
    await updateValues(`${SHEET_NAME}!A1:K1`, [HEADERS]);
  }
}

function rowToOrder(row: string[]): Order {
  const values = [...row, ...Array(HEADERS.length).fill('')];
  return {
    id: values[0] || '',
    createdAt: values[1] || '',
    clientName: values[2] || '',
    phone: values[3] || '',
    item: values[4] || '',
    service: values[5] || '',
    price: values[6] || '',
    paid: values[7] || '',
    dueDate: values[8] || '',
    status: values[9] || 'Новый',
    comment: values[10] || ''
  };
}

function orderToRow(order: Order): string[] {
  return [
    order.id,
    order.createdAt,
    order.clientName,
    order.phone,
    order.item,
    order.service,
    order.price,
    order.paid,
    order.dueDate,
    order.status,
    order.comment
  ];
}

export async function listOrders(): Promise<Order[]> {
  await ensureHeaderRow();
  const response = await getValues(`${SHEET_NAME}!A2:K`);
  return (response.values || []).map(rowToOrder).filter((order) => order.id).reverse();
}

export async function createOrder(input: OrderInput): Promise<Order> {
  await ensureHeaderRow();
  const order: Order = {
    id: `ORD-${Date.now()}`,
    createdAt: new Date().toISOString(),
    clientName: input.clientName || '',
    phone: input.phone || '',
    item: input.item || '',
    service: input.service || '',
    price: input.price || '',
    paid: input.paid || '',
    dueDate: input.dueDate || '',
    status: input.status || 'Новый',
    comment: input.comment || ''
  };

  await appendValues(`${SHEET_NAME}!A:K`, [orderToRow(order)]);
  return order;
}

async function findRowNumber(id: string): Promise<number | null> {
  await ensureHeaderRow();
  const response = await getValues(`${SHEET_NAME}!A2:A`);
  const values = response.values || [];
  const index = values.findIndex((row) => row[0] === id);
  return index === -1 ? null : index + 2;
}

export async function updateOrderStatus(id: string, status: string) {
  const rowNumber = await findRowNumber(id);
  if (!rowNumber) throw new Error('Order not found');
  await updateValues(`${SHEET_NAME}!J${rowNumber}:J${rowNumber}`, [[status]]);
}

export async function deleteOrder(id: string) {
  const rowNumber = await findRowNumber(id);
  if (!rowNumber) throw new Error('Order not found');

  const meta = await googleRequest<SpreadsheetMeta>('');
  const sheet = meta.sheets?.find((s) => s.properties?.title === SHEET_NAME);
  const sheetId = sheet?.properties?.sheetId;
  if (sheetId === undefined || sheetId === null) throw new Error('Sheet not found');

  await batchUpdate([
    {
      deleteDimension: {
        range: {
          sheetId,
          dimension: 'ROWS',
          startIndex: rowNumber - 1,
          endIndex: rowNumber
        }
      }
    }
  ]);
}
