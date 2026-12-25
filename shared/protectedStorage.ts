import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { fromByteArray, toByteArray } from 'base64-js';

export const PROTECTED_STORAGE_VERSION = 1;

interface ProtectedStorageEnvelope {
  protectedStorage: true;
  version: typeof PROTECTED_STORAGE_VERSION;
  algorithm: 'xchacha20-poly1305';
  nonce: string;
  ciphertext: string;
}

const sharedTextEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export const utf8ToBytes = (value: string): Uint8Array => {
  if (sharedTextEncoder) {
    return sharedTextEncoder.encode(value);
  }
  const bytes: number[] = [];
  for (let index = 0; index < value.length; index += 1) {
    let codePoint = value.charCodeAt(index);
    if (codePoint >= 0xd800 && codePoint <= 0xdbff) {
      const low = value.charCodeAt(index + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        codePoint = 0x10000 + ((codePoint - 0xd800) << 10) + (low - 0xdc00);
        index += 1;
      } else {
        codePoint = 0xfffd;
      }
    } else if (codePoint >= 0xdc00 && codePoint <= 0xdfff) {
      codePoint = 0xfffd;
    }

    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    }
  }
  return Uint8Array.from(bytes);
};

let cachedTextDecoderCtor: unknown = undefined;
let cachedTextDecoder: TextDecoder | null = null;

const getFatalUtf8TextDecoder = (): TextDecoder | null => {
  const ctor = typeof TextDecoder === 'function' ? TextDecoder : null;
  if (ctor === cachedTextDecoderCtor) {
    return cachedTextDecoder;
  }
  cachedTextDecoderCtor = ctor;
  cachedTextDecoder = null;
  if (!ctor) return null;
  try {
    const decoder = new ctor('utf-8', { fatal: true, ignoreBOM: true });
    // Verify leading BOM preservation, ASCII, multi-byte CJK, and 4-byte emoji surrogate pairs.
    const probe = decoder.decode(Uint8Array.from([
      0xef, 0xbb, 0xbf,
      0x61,
      0xe6, 0xb1, 0xa0,
      0xf0, 0x9f, 0xa6, 0x90,
    ]));
    if (probe !== '\uFEFFa池🦐') return null;

    // Verify fatal mode actually throws on invalid, overlong, and truncated UTF-8 sequences.
    const invalidSamples = [
      Uint8Array.from([0xff]),
      Uint8Array.from([0xc0, 0xaf]),
      Uint8Array.from([0xe2, 0x82]),
    ];
    for (const sample of invalidSamples) {
      let rejected = false;
      try {
        decoder.decode(sample);
      } catch {
        rejected = true;
      }
      if (!rejected) return null;
    }

    cachedTextDecoder = decoder;
    return decoder;
  } catch {
    return null;
  }
};

const bytesToUtf8Fallback = (bytes: Uint8Array): string => {
  let value = '';
  for (let index = 0; index < bytes.length;) {
    // Farm snapshots are mostly JSON keys, numbers and dates. Decode ASCII in
    // bounded runs without allocating a separate string for each byte.
    if (bytes[index] < 0x80) {
      const start = index;
      const end = Math.min(start + 2048, bytes.length);
      while (index < end && bytes[index] < 0x80) index++;
      value += Reflect.apply(String.fromCharCode, null, bytes.subarray(start, index));
      continue;
    }
    const first = bytes[index];
    let codePoint: number;
    let continuationCount: number;

    if (first >= 0xc2 && first <= 0xdf) {
      codePoint = first & 0x1f;
      continuationCount = 1;
    } else if (first >= 0xe0 && first <= 0xef) {
      codePoint = first & 0x0f;
      continuationCount = 2;
    } else if (first >= 0xf0 && first <= 0xf4) {
      codePoint = first & 0x07;
      continuationCount = 3;
    } else {
      throw new Error('Invalid UTF-8 cache value');
    }

    if (index + continuationCount >= bytes.length) throw new Error('Invalid UTF-8 cache value');
    for (let offset = 1; offset <= continuationCount; offset += 1) {
      const next = bytes[index + offset];
      if ((next & 0xc0) !== 0x80) throw new Error('Invalid UTF-8 cache value');
      codePoint = (codePoint << 6) | (next & 0x3f);
    }

    if ((continuationCount === 1 && codePoint < 0x80)
      || (continuationCount === 2 && codePoint < 0x800)
      || (continuationCount === 3 && codePoint < 0x10000)
      || codePoint > 0x10ffff
      || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
      throw new Error('Invalid UTF-8 cache value');
    }

    value += codePoint <= 0xffff
      ? String.fromCharCode(codePoint)
      : String.fromCharCode(
        0xd800 + ((codePoint - 0x10000) >> 10),
        0xdc00 + ((codePoint - 0x10000) & 0x3ff),
      );
    index += continuationCount + 1;
  }
  return value;
};

export const bytesToUtf8 = (bytes: Uint8Array): string => {
  if (bytes.length === 0) return '';
  const decoder = getFatalUtf8TextDecoder();
  if (decoder) {
    try {
      return decoder.decode(bytes);
    } catch {
      throw new Error('Invalid UTF-8 cache value');
    }
  }
  return bytesToUtf8Fallback(bytes);
};

const parseMarkedEnvelope = (raw: string): Partial<ProtectedStorageEnvelope> | null => {
  try {
    const parsed = JSON.parse(raw);
    return parsed?.protectedStorage === true ? parsed : null;
  } catch {
    return null;
  }
};

export const isProtectedStorageEnvelope = (raw: string): boolean => parseMarkedEnvelope(raw) !== null;

export const encryptStorageValue = (
  value: string,
  key: Uint8Array,
  nonce: Uint8Array,
  storageKey: string,
): string => {
  const cipher = xchacha20poly1305(key, nonce, utf8ToBytes(storageKey));
  const envelope: ProtectedStorageEnvelope = {
    protectedStorage: true,
    version: PROTECTED_STORAGE_VERSION,
    algorithm: 'xchacha20-poly1305',
    nonce: fromByteArray(nonce),
    ciphertext: fromByteArray(cipher.encrypt(utf8ToBytes(value))),
  };
  return JSON.stringify(envelope);
};

export const decryptStorageValueIfProtected = (
  raw: string,
  key: Uint8Array,
  storageKey: string,
): string | null => {
  const envelope = parseMarkedEnvelope(raw);
  if (!envelope) return null;
  if (envelope.version !== PROTECTED_STORAGE_VERSION || envelope.algorithm !== 'xchacha20-poly1305'
    || typeof envelope.nonce !== 'string' || typeof envelope.ciphertext !== 'string') {
    throw new Error('Invalid protected storage envelope');
  }
  const nonce = toByteArray(envelope.nonce);
  const ciphertext = toByteArray(envelope.ciphertext);
  const cipher = xchacha20poly1305(key, nonce, utf8ToBytes(storageKey));
  return bytesToUtf8(cipher.decrypt(ciphertext));
};

export const decryptStorageValue = (raw: string, key: Uint8Array, storageKey: string): string => {
  const value = decryptStorageValueIfProtected(raw, key, storageKey);
  if (value === null) throw new Error('Invalid protected storage envelope');
  return value;
};
