const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export class GmailAuthExpiredError extends Error {
  constructor(message = 'Your Gmail session expired. Please sign in with Google again.') {
    super(message);
    this.name = 'GmailAuthExpiredError';
  }
}

export class GmailApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GmailApiError';
    this.status = status;
  }
}

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailMessagePart {
  partId?: string;
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: {
    attachmentId?: string;
    size?: number;
    data?: string;
  };
  parts?: GmailMessagePart[];
}

export interface GmailRawMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  historyId?: string;
  internalDate?: string;
  sizeEstimate?: number;
  payload?: GmailMessagePart;
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

export interface GmailLabel {
  id: string;
  name: string;
  type: 'system' | 'user';
  messagesTotal?: number;
  messagesUnread?: number;
  threadsTotal?: number;
  threadsUnread?: number;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  labelIds: string[];
  isUnread: boolean;
  isStarred: boolean;
  subject: string;
  from: string;
  to: string;
  date: string;
  internalDateMs: number;
  snippet: string;
  messageIdHeader: string;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  cc: string;
  replyTo: string;
  bodyText: string;
  attachmentNames: string[];
}

export interface GmailDraftSummary {
  draftId: string;
  message: GmailMessageSummary;
  bodyText: string;
}

export interface ComposeEmailInput {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeBase64UrlUtf8(encoded: string): string {
  if (!encoded) return '';
  let normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }
  const bytes = base64ToBytes(normalized);
  return new TextDecoder('utf-8').decode(bytes);
}

export function encodeRfc2047Subject(subject: string): string {
  const clean = sanitizeHeaderValue(subject);
  if (!clean) return '';
  // Use RFC 2047 UTF-8 Base64 encoding whenever non-ASCII characters (e.g. ₹) appear.
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const b64 = bytesToBase64(new TextEncoder().encode(clean));
  return `=?UTF-8?B?${b64}?=`;
}

export function buildRfc2822Message(input: ComposeEmailInput): string {
  const lines: string[] = [
    `To: ${sanitizeHeaderValue(input.to)}`,
  ];
  if (input.cc && sanitizeHeaderValue(input.cc)) {
    lines.push(`Cc: ${sanitizeHeaderValue(input.cc)}`);
  }
  lines.push(`Subject: ${encodeRfc2047Subject(input.subject)}`);
  if (input.inReplyTo && sanitizeHeaderValue(input.inReplyTo)) {
    lines.push(`In-Reply-To: ${sanitizeHeaderValue(input.inReplyTo)}`);
  }
  if (input.references && sanitizeHeaderValue(input.references)) {
    lines.push(`References: ${sanitizeHeaderValue(input.references)}`);
  }
  lines.push('MIME-Version: 1.0');
  lines.push('Content-Type: text/plain; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: 8bit');
  lines.push('');
  const normalizedBody = input.body.replace(/\r?\n/g, '\r\n');
  lines.push(normalizedBody);
  return lines.join('\r\n');
}

export function extractHeader(
  headers: GmailHeader[] | undefined,
  headerName: string
): string {
  if (!headers || headers.length === 0) return '';
  const target = headerName.toLowerCase();
  const found = headers.find((h) => h.name.toLowerCase() === target);
  return found?.value ?? '';
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\s*(br|\/p|\/div|\/li|\/tr|\/h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function collectPartsByMime(
  part: GmailMessagePart | undefined,
  mimeType: string,
  results: string[]
): void {
  if (!part) return;
  if (part.mimeType?.toLowerCase() === mimeType && part.body?.data) {
    results.push(decodeBase64UrlUtf8(part.body.data));
  }
  if (part.parts) {
    for (const child of part.parts) {
      collectPartsByMime(child, mimeType, results);
    }
  }
}

function collectAttachmentNames(
  part: GmailMessagePart | undefined,
  names: string[]
): void {
  if (!part) return;
  if (part.filename && part.filename.trim().length > 0) {
    names.push(part.filename.trim());
  }
  if (part.parts) {
    for (const child of part.parts) {
      collectAttachmentNames(child, names);
    }
  }
}

export function extractPlainTextBody(
  payload: GmailMessagePart | undefined,
  fallbackSnippet = ''
): string {
  if (!payload) return fallbackSnippet;

  const plainParts: string[] = [];
  collectPartsByMime(payload, 'text/plain', plainParts);
  if (plainParts.length > 0) {
    return plainParts.join('\n\n').trim();
  }

  const htmlParts: string[] = [];
  collectPartsByMime(payload, 'text/html', htmlParts);
  if (htmlParts.length > 0) {
    return stripHtmlToText(htmlParts.join('\n\n'));
  }

  if (payload.body?.data) {
    const raw = decodeBase64UrlUtf8(payload.body.data);
    return payload.mimeType?.includes('html') ? stripHtmlToText(raw) : raw.trim();
  }

  return fallbackSnippet;
}

export function parseGmailMessageSummary(raw: GmailRawMessage): GmailMessageSummary {
  const headers = raw.payload?.headers;
  const labelIds = raw.labelIds || [];
  const internalDateMs = raw.internalDate ? Number(raw.internalDate) || 0 : 0;

  return {
    id: raw.id,
    threadId: raw.threadId,
    labelIds,
    isUnread: labelIds.includes('UNREAD'),
    isStarred: labelIds.includes('STARRED'),
    subject: extractHeader(headers, 'Subject') || '(No Subject)',
    from: extractHeader(headers, 'From') || '(Unknown Sender)',
    to: extractHeader(headers, 'To') || '',
    date: extractHeader(headers, 'Date') || (internalDateMs ? new Date(internalDateMs).toUTCString() : ''),
    internalDateMs,
    snippet: stripHtmlToText(raw.snippet || ''),
    messageIdHeader: extractHeader(headers, 'Message-ID'),
  };
}

export function parseGmailMessageDetail(raw: GmailRawMessage): GmailMessageDetail {
  const summary = parseGmailMessageSummary(raw);
  const headers = raw.payload?.headers;
  const attachmentNames: string[] = [];
  collectAttachmentNames(raw.payload, attachmentNames);

  return {
    ...summary,
    cc: extractHeader(headers, 'Cc'),
    replyTo: extractHeader(headers, 'Reply-To'),
    bodyText: extractPlainTextBody(raw.payload, summary.snippet),
    attachmentNames,
  };
}

async function gmailRequest<T>(
  accessToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${GMAIL_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new GmailAuthExpiredError();
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const errMessage =
      json?.error?.message || `Gmail request failed with HTTP ${res.status}`;
    throw new GmailApiError(errMessage, res.status);
  }

  return json as T;
}

export async function fetchGmailProfile(accessToken: string): Promise<GmailProfile> {
  return gmailRequest<GmailProfile>(accessToken, '/profile');
}

export async function listGmailLabels(accessToken: string): Promise<GmailLabel[]> {
  const data = await gmailRequest<{ labels?: GmailLabel[] }>(accessToken, '/labels');
  const labels = data.labels || [];
  const systemOrder = ['INBOX', 'STARRED', 'SENT', 'DRAFT', 'SPAM', 'TRASH'];
  return [...labels].sort((a, b) => {
    const idxA = systemOrder.indexOf(a.id);
    const idxB = systemOrder.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export async function getGmailMessage(
  accessToken: string,
  messageId: string
): Promise<GmailMessageDetail> {
  const raw = await gmailRequest<GmailRawMessage>(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}?format=full`
  );
  return parseGmailMessageDetail(raw);
}

export async function listGmailMessages(
  accessToken: string,
  options: {
    labelId?: string;
    q?: string;
    maxResults?: number;
    pageToken?: string;
  } = {}
): Promise<{
  messages: GmailMessageSummary[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}> {
  const params = new URLSearchParams();
  params.set('maxResults', String(options.maxResults ?? 20));
  if (options.labelId && options.labelId !== 'ALL') {
    params.set('labelIds', options.labelId);
  }
  if (options.q?.trim()) {
    params.set('q', options.q.trim());
  }
  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const listData = await gmailRequest<{
    messages?: Array<{ id: string; threadId: string }>;
    nextPageToken?: string;
    resultSizeEstimate?: number;
  }>(accessToken, `/messages?${params.toString()}`);

  const refs = listData.messages || [];
  if (refs.length === 0) {
    return {
      messages: [],
      nextPageToken: listData.nextPageToken,
      resultSizeEstimate: listData.resultSizeEstimate || 0,
    };
  }

  const hydrated = await Promise.all(
    refs.map((ref) =>
      gmailRequest<GmailRawMessage>(
        accessToken,
        `/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date&metadataHeaders=Message-ID`
      ).then(parseGmailMessageSummary)
    )
  );

  return {
    messages: hydrated,
    nextPageToken: listData.nextPageToken,
    resultSizeEstimate: listData.resultSizeEstimate || hydrated.length,
  };
}

export async function listGmailDrafts(
  accessToken: string,
  maxResults = 15
): Promise<GmailDraftSummary[]> {
  const listData = await gmailRequest<{
    drafts?: Array<{ id: string; message: { id: string; threadId: string } }>;
  }>(accessToken, `/drafts?maxResults=${maxResults}`);

  const refs = listData.drafts || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (ref) => {
      const res = await gmailRequest<{ id: string; message: GmailRawMessage }>(
        accessToken,
        `/drafts/${encodeURIComponent(ref.id)}?format=full`
      );
      const parsed = parseGmailMessageDetail(res.message);
      return {
        draftId: res.id,
        message: parsed,
        bodyText: parsed.bodyText,
      };
    })
  );

  return details;
}

export async function createGmailDraft(
  accessToken: string,
  input: ComposeEmailInput
): Promise<{ id: string; message: { id: string; threadId: string } }> {
  const raw = encodeBase64UrlUtf8(buildRfc2822Message(input));
  return gmailRequest(accessToken, '/drafts', {
    method: 'POST',
    body: JSON.stringify({
      message: {
        raw,
        ...(input.threadId ? { threadId: input.threadId } : {}),
      },
    }),
  });
}

export async function sendGmailMessage(
  accessToken: string,
  input: ComposeEmailInput
): Promise<{ id: string; threadId: string; labelIds?: string[] }> {
  const raw = encodeBase64UrlUtf8(buildRfc2822Message(input));
  return gmailRequest(accessToken, '/messages/send', {
    method: 'POST',
    body: JSON.stringify({
      raw,
      ...(input.threadId ? { threadId: input.threadId } : {}),
    }),
  });
}

export async function modifyGmailMessageLabels(
  accessToken: string,
  messageId: string,
  changes: { addLabelIds?: string[]; removeLabelIds?: string[] }
): Promise<GmailRawMessage> {
  return gmailRequest(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}/modify`,
    {
      method: 'POST',
      body: JSON.stringify({
        addLabelIds: changes.addLabelIds || [],
        removeLabelIds: changes.removeLabelIds || [],
      }),
    }
  );
}

export async function trashGmailMessage(
  accessToken: string,
  messageId: string
): Promise<GmailRawMessage> {
  return gmailRequest(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}/trash`,
    { method: 'POST' }
  );
}

export async function deleteGmailMessage(
  accessToken: string,
  messageId: string
): Promise<void> {
  return gmailRequest(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}`,
    { method: 'DELETE' }
  );
}

export function extractEmailAddressFromHeader(headerValue: string): string {
  const match = headerValue.match(/<([^>]+)>/);
  if (match?.[1]) return match[1].trim();
  const bare = headerValue.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return bare ? bare[0].trim() : headerValue.trim();
}
