"use client";

export interface EncryptedLoginEnvelope {
  key: string;
  iv: string;
  ciphertext: string;
  nonce: string;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Encrypts login credentials client-side using hybrid RSA-OAEP-256 + AES-256-GCM
 * so DevTools Network tab never shows plaintext email or password.
 * Returns null if WebCrypto is unavailable (e.g., insecure non-localhost HTTP).
 */
export async function encryptLoginCredentials(
  email: string,
  password: string
): Promise<EncryptedLoginEnvelope | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return null;
  }

  try {
    const challengeRes = await fetch("/api/auth/challenge", { cache: "no-store" });
    if (!challengeRes.ok) return null;
    const { publicKeyPem, nonce } = (await challengeRes.json()) as {
      publicKeyPem?: string;
      nonce?: string;
    };
    if (!publicKeyPem || !nonce) return null;

    // 1. Import server RSA-2048 public key
    const rsaPubKey = await window.crypto.subtle.importKey(
      "spki",
      pemToArrayBuffer(publicKeyPem),
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["encrypt"]
    );

    // 2. Generate ephemeral 256-bit AES-GCM key + 12-byte IV
    const aesKey = await window.crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt"]
    );
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // 3. Encrypt payload with AES-256-GCM
    const plaintextBytes = new TextEncoder().encode(
      JSON.stringify({ email, password, nonce, ts: Date.now() })
    );
    const ciphertextBuf = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      aesKey,
      plaintextBytes
    );

    // 4. Encrypt raw AES key with RSA-OAEP-256
    const rawAesKey = await window.crypto.subtle.exportKey("raw", aesKey);
    const encryptedKeyBuf = await window.crypto.subtle.encrypt(
      { name: "RSA-OAEP" },
      rsaPubKey,
      rawAesKey
    );

    return {
      key: arrayBufferToBase64(encryptedKeyBuf),
      iv: arrayBufferToBase64(iv.buffer),
      ciphertext: arrayBufferToBase64(ciphertextBuf),
      nonce,
    };
  } catch {
    return null;
  }
}
