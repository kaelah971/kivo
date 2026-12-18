/**
 * Native WebAuthn helpers for Kivo (ES256 / secp256r1 passkeys).
 * Face ID / Touch ID / Windows Hello are all surfaced through the platform
 * authenticator; no secrets or seed phrases ever touch Kivo storage.
 */

export interface StoredPasskey {
  credentialId: string;
  createdAt: string;
}

export function webAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.credentials
  );
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(length);
  const view = new Uint8Array(buf);
  crypto.getRandomValues(view);
  return view as Uint8Array<ArrayBuffer>;
}

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const buf = new ArrayBuffer(binary.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) view[i] = binary.charCodeAt(i);
  return view as Uint8Array<ArrayBuffer>;
}

export async function createPasskey(displayName = 'Kivo Owner'): Promise<StoredPasskey> {
  if (!webAuthnSupported()) {
    throw new Error('Passkeys are not supported in this browser.');
  }
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: {
        name: 'Kivo',
        id: window.location.hostname,
      },
      user: {
        id: randomBytes(16),
        name: 'owner@kivo.app',
        displayName,
      },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('Passkey creation was cancelled.');
  }

  return {
    credentialId: toBase64Url(credential.rawId),
    createdAt: new Date().toISOString(),
  };
}

export async function verifyPasskey(credentialId: string): Promise<boolean> {
  if (!webAuthnSupported()) {
    throw new Error('Passkeys are not supported in this browser.');
  }
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32),
      allowCredentials: [
        {
          type: 'public-key',
          id: fromBase64Url(credentialId),
          transports: ['internal'],
        },
      ],
      userVerification: 'preferred',
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  return !!assertion;
}

/** Map WebAuthn DOMExceptions to short human copy. */
export function describePasskeyError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
        return 'Passkey prompt was cancelled or timed out. Try again, or use the Demo Passkey.';
      case 'InvalidStateError':
        return 'A passkey already exists on this device. Try unlocking again, or use the Demo Passkey.';
      case 'SecurityError':
        return 'Passkeys need a secure origin (HTTPS or localhost). Use the Demo Passkey here.';
      case 'NotSupportedError':
        return 'This device has no platform authenticator. Use the Demo Passkey to continue.';
      case 'AbortError':
        return 'Passkey prompt was dismissed. Try again, or use the Demo Passkey.';
      default:
        return `${error.message || 'Passkey request failed.'} Use the Demo Passkey if this keeps happening.`;
    }
  }
  if (error instanceof Error) return error.message;
  return 'Passkey request failed. Use the Demo Passkey to continue.';
}
