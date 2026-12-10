import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/gmail.compose'];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

// In-memory token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter autorização de envio do Gmail.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export function parseEmailTemplate(rawEmailText: string): {
  subject: string;
  body: string;
} {
  const lines = rawEmailText.replace(/\r\n/g, '\n').split('\n');
  const firstLine = lines[0] ?? '';
  if (/^subject:\s*/i.test(firstLine)) {
    const subject = firstLine.replace(/^subject:\s*/i, '').trim();
    const rest = lines.slice(1).join('\n').replace(/^\n+/, '');
    return { subject, body: rest };
  }
  return {
    subject: 'Seasonal Job Application (H-2A / H-2B)',
    body: rawEmailText.trim(),
  };
}

function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeader(value: string): string {
  return `=?UTF-8?B?${encodeUtf8ToBase64(value)}?=`;
}

function foldBase64(base64: string): string {
  return base64.replace(/(.{76})/g, '$1\r\n');
}

export interface GmailPayload {
  to: string;
  subject: string;
  body: string;
  attachment?: {
    filename: string;
    base64: string;
    mimeType: string;
  };
}

function buildRawMimeMessage(payload: GmailPayload): string {
  const headers: string[] = ['MIME-Version: 1.0'];
  if (payload.to.trim()) {
    headers.push(`To: ${payload.to.trim()}`);
  }
  headers.push(`Subject: ${encodeMimeHeader(payload.subject.trim() || 'Seasonal Job Application')}`);

  let mimeMessage = '';

  if (payload.attachment && payload.attachment.base64) {
    const boundary = `rota_h2_boundary_${Date.now()}`;
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    const bodyBase64 = foldBase64(encodeUtf8ToBase64(payload.body));
    const fileBase64 = foldBase64(payload.attachment.base64);

    mimeMessage = [
      headers.join('\r\n'),
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      bodyBase64,
      '',
      `--${boundary}`,
      `Content-Type: ${payload.attachment.mimeType}; name="${payload.attachment.filename}"`,
      `Content-Disposition: attachment; filename="${payload.attachment.filename}"`,
      'Content-Transfer-Encoding: base64',
      '',
      fileBase64,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    headers.push('Content-Type: text/plain; charset="UTF-8"');
    headers.push('Content-Transfer-Encoding: base64');
    const bodyBase64 = foldBase64(encodeUtf8ToBase64(payload.body));
    mimeMessage = `${headers.join('\r\n')}\r\n\r\n${bodyBase64}`;
  }

  return toBase64Url(encodeUtf8ToBase64(mimeMessage));
}

export class GmailAuthExpiredError extends Error {
  constructor() {
    super('Sua sessão com o Gmail expirou. Conecte sua conta Google novamente.');
    this.name = 'GmailAuthExpiredError';
  }
}

export async function sendGmailMessage(
  payload: GmailPayload
): Promise<{ id: string; threadId?: string }> {
  const token = getAccessToken();
  if (!token) {
    throw new GmailAuthExpiredError();
  }

  const raw = buildRawMimeMessage(payload);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (res.status === 401 || res.status === 403) {
    clearAccessToken();
    throw new GmailAuthExpiredError();
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg =
      errBody?.error?.message || `Erro ao enviar e-mail pelo Gmail (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  return res.json();
}

export async function createGmailDraft(
  payload: GmailPayload
): Promise<{ id: string; message?: { id: string } }> {
  const token = getAccessToken();
  if (!token) {
    throw new GmailAuthExpiredError();
  }

  const raw = buildRawMimeMessage(payload);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: { raw },
    }),
  });

  if (res.status === 401 || res.status === 403) {
    clearAccessToken();
    throw new GmailAuthExpiredError();
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg =
      errBody?.error?.message || `Erro ao criar rascunho no Gmail (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  return res.json();
}
