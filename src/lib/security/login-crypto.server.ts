import crypto from "crypto";

interface RsaKeyBundle {
  publicKeyPem: string;
  privateKey: crypto.KeyObject;
}

declare global {
  // eslint-disable-next-line no-var
  var __kantinpayLoginRsa: RsaKeyBundle | undefined;
  // eslint-disable-next-line no-var
  var __kantinpayLoginNonces: Map<string, number> | undefined;
}

const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getKeyBundle(): RsaKeyBundle {
  if (!global.__kantinpayLoginRsa) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
    });
    global.__kantinpayLoginRsa = {
      publicKeyPem: publicKey,
      privateKey,
    };
  }
  return global.__kantinpayLoginRsa;
}

function getNonceStore(): Map<string, number> {
  if (!global.__kantinpayLoginNonces) {
    global.__kantinpayLoginNonces = new Map();
  }
  return global.__kantinpayLoginNonces;
}

function pruneExpiredNonces() {
  const store = getNonceStore();
  const now = Date.now();
  for (const [nonce, expiresAt] of store.entries()) {
    if (expiresAt < now) {
      store.delete(nonce);
    }
  }
}

export function issueLoginChallenge(): {
  publicKeyPem: string;
  nonce: string;
  alg: string;
  expiresInMs: number;
} {
  pruneExpiredNonces();
  const { publicKeyPem } = getKeyBundle();
  const nonce = crypto.randomBytes(24).toString("base64url");
  getNonceStore().set(nonce, Date.now() + NONCE_TTL_MS);

  return {
    publicKeyPem,
    nonce,
    alg: "RSA-OAEP-256+AES-256-GCM",
    expiresInMs: NONCE_TTL_MS,
  };
}

export interface EncryptedLoginEnvelope {
  key: string;        // Base64 RSA-OAEP-256 encrypted 32-byte AES key
  iv: string;         // Base64 12-byte GCM IV
  ciphertext: string; // Base64 AES-256-GCM ciphertext + 16-byte authTag
  nonce: string;      // One-time challenge nonce
}

export function decryptLoginPayload(envelope: EncryptedLoginEnvelope): {
  email: string;
  password: string;
} {
  pruneExpiredNonces();
  const nonceStore = getNonceStore();

  if (!envelope?.nonce || !nonceStore.has(envelope.nonce)) {
    throw new Error("Sesi enkripsi login sudah kedaluwarsa. Silakan coba masuk kembali.");
  }

  // Single-use nonce (anti-replay)
  nonceStore.delete(envelope.nonce);

  const { privateKey } = getKeyBundle();

  // 1. Decrypt AES-256 key with RSA-OAEP (SHA-256)
  const encryptedKeyBuf = Buffer.from(envelope.key, "base64");
  const rawAesKey = crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: "sha256",
    },
    encryptedKeyBuf
  );

  // 2. Decrypt AES-256-GCM ciphertext (WebCrypto appends 16-byte auth tag at the end)
  const ivBuf = Buffer.from(envelope.iv, "base64");
  const fullCipherBuf = Buffer.from(envelope.ciphertext, "base64");
  if (fullCipherBuf.length < 17) {
    throw new Error("Payload enkripsi tidak valid.");
  }

  const authTag = fullCipherBuf.subarray(fullCipherBuf.length - 16);
  const cipherData = fullCipherBuf.subarray(0, fullCipherBuf.length - 16);

  const decipher = crypto.createDecipheriv("aes-256-gcm", rawAesKey, ivBuf);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(cipherData),
    decipher.final(),
  ]).toString("utf8");

  const parsed = JSON.parse(decrypted) as {
    email?: string;
    password?: string;
    nonce?: string;
    ts?: number;
  };

  if (parsed.nonce !== envelope.nonce) {
    throw new Error("Validasi integritas enkripsi gagal.");
  }

  if (!parsed.ts || Math.abs(Date.now() - parsed.ts) > NONCE_TTL_MS) {
    throw new Error("Waktu enkripsi login kedaluwarsa. Silakan coba lagi.");
  }

  if (!parsed.email || !parsed.password) {
    throw new Error("Kredensial tidak lengkap.");
  }

  return {
    email: parsed.email,
    password: parsed.password,
  };
}
