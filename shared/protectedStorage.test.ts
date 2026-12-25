import assert from 'node:assert/strict';
import test from 'node:test';
import { fromByteArray, toByteArray } from 'base64-js';
import {
  bytesToUtf8,
  decryptStorageValue,
  decryptStorageValueIfProtected,
  encryptStorageValue,
  isProtectedStorageEnvelope,
  utf8ToBytes,
} from './protectedStorage.ts';

const key = Uint8Array.from({ length: 32 }, (_, index) => index + 1);
const nonce = Uint8Array.from({ length: 24 }, (_, index) => index + 31);
const storageKey = 'shrimply:farm-cache:v1:user-a:company-a';

test('encrypts cached values and decrypts them with the matching storage key', () => {
  const plaintext = JSON.stringify({ ponds: [{ id: 'pond-secret', name: '池 🦐' }] });
  const encrypted = encryptStorageValue(plaintext, key, nonce, storageKey);

  assert.equal(isProtectedStorageEnvelope(encrypted), true);
  assert.equal(encrypted.includes('pond-secret'), false);
  assert.equal(decryptStorageValue(encrypted, key, storageKey), plaintext);
});

test('rejects ciphertext tampering', () => {
  const encrypted = encryptStorageValue('private farm data', key, nonce, storageKey);
  const envelope = JSON.parse(encrypted) as { ciphertext: string };
  const ciphertext = toByteArray(envelope.ciphertext);
  ciphertext[0] ^= 1;
  envelope.ciphertext = fromByteArray(ciphertext);

  assert.throws(() => decryptStorageValue(JSON.stringify(envelope), key, storageKey));
});

test('binds encrypted values to their AsyncStorage key', () => {
  const encrypted = encryptStorageValue('private farm data', key, nonce, storageKey);

  assert.throws(() => decryptStorageValue(encrypted, key, `${storageKey}:other`));
});

test('does not mistake legacy plaintext snapshots for encrypted envelopes', () => {
  assert.equal(isProtectedStorageEnvelope(JSON.stringify({ version: 1, data: {} })), false);
  assert.equal(isProtectedStorageEnvelope('{broken'), false);
});


test('restores mixed scripts across long ASCII runs without changing existing cache values', () => {
  const raw = 'a'.repeat(2047) + '池🦐' + 'b'.repeat(8192) + 'ฟาร์ม' + '\uFEFF' + 'c';
  assert.equal(decryptStorageValueIfProtected(encryptStorageValue(raw, key, nonce, storageKey), key, storageKey), raw);
  assert.equal(decryptStorageValueIfProtected(encryptStorageValue('', key, nonce, storageKey), key, storageKey), '');
});

test('only unmarked values can use the legacy plaintext migration', () => {
  assert.equal(decryptStorageValueIfProtected('{"version":1}', key, storageKey), null);
  assert.throws(() => decryptStorageValueIfProtected('{"protectedStorage":true,"version":99}', key, storageKey));
});

const withGlobalTextDecoder = (replacement: unknown, fn: () => void) => {
  const original = globalThis.TextDecoder;
  Object.defineProperty(globalThis, 'TextDecoder', {
    value: replacement,
    configurable: true,
    writable: true,
  });
  try {
    fn();
  } finally {
    Object.defineProperty(globalThis, 'TextDecoder', {
      value: original,
      configurable: true,
      writable: true,
    });
  }
};

test('bytesToUtf8 matches fallback byte-for-byte across ASCII, regional scripts, emoji, BOM, empty, and subarrays', () => {
  const samples = [
    '',
    'ASCII pond-123 7.8 29.2',
    'a'.repeat(2047),
    'a'.repeat(2048),
    'a'.repeat(2049),
    'Tambak udang vaname Sidoarjo, panen parsial 1.250 kg', // Indonesian
    'ฟาร์มกุ้งขาว แวนนาไม น้ำเค็ม 22 ppt ค่า pH เช้า 7.8', // Thai
    'Ao nuôi tôm thẻ chân trắng mật độ 120 con/m², độ mặn 18‰', // Vietnamese
    '南美白对虾养殖池塘：溶氧 6.4 mg/L，碱度 130', // Chinese
    '🦐🌊🧪👨‍👩‍👧‍👦🎉', // 4-byte emoji and ZWJ sequences
    '\uFEFFleading-bom-must-stay', // Leading BOM
    'mid\uFEFFbom' + 'x'.repeat(4096) + '🦐池ฟาร์มtôm',
  ];

  for (const sample of samples) {
    const bytes = utf8ToBytes(sample);
    const fast = bytesToUtf8(bytes);
    let fallback = '';
    withGlobalTextDecoder(undefined, () => {
      fallback = bytesToUtf8(bytes);
    });
    assert.equal(fast, sample);
    assert.equal(fallback, sample);
    assert.equal(fast, fallback);
  }

  // Subarray with non-zero byteOffset and trailing bytes.
  const padded = utf8ToBytes('PREFIX:ฟาร์ม🦐池:SUFFIX');
  const inner = padded.subarray(7, padded.length - 7);
  assert.equal(bytesToUtf8(inner), 'ฟาร์ม🦐池');
  withGlobalTextDecoder(undefined, () => {
    assert.equal(bytesToUtf8(inner), 'ฟาร์ม🦐池');
  });
});

test('bytesToUtf8 rejects malformed, truncated, overlong, and surrogate UTF-8 identically with and without TextDecoder', () => {
  const invalidPayloads = [
    Uint8Array.from([0xff]), // invalid lead byte
    Uint8Array.from([0x80]), // stray continuation
    Uint8Array.from([0xc0, 0xaf]), // overlong 2-byte '/'
    Uint8Array.from([0xe0, 0x80, 0xaf]), // overlong 3-byte
    Uint8Array.from([0xf0, 0x80, 0x80, 0xaf]), // overlong 4-byte
    Uint8Array.from([0xed, 0xa0, 0x80]), // UTF-16 high surrogate U+D800
    Uint8Array.from([0xf4, 0x90, 0x80, 0x80]), // above U+10FFFF
    Uint8Array.from([0xe2, 0x82]), // truncated 3-byte sequence
    Uint8Array.from([0xf0, 0x9f, 0xa6]), // truncated 4-byte emoji
    Uint8Array.from([0x61, 0x62, 0xc3]), // ASCII followed by truncated 2-byte
  ];

  for (const payload of invalidPayloads) {
    assert.throws(() => bytesToUtf8(payload), /Invalid UTF-8 cache value/);
    withGlobalTextDecoder(undefined, () => {
      assert.throws(() => bytesToUtf8(payload), /Invalid UTF-8 cache value/);
    });
  }
});

test('bytesToUtf8 falls back cleanly when TextDecoder throws or ignores fatal/ignoreBOM options', () => {
  const sample = '\uFEFFTambak 🦐 ฟาร์ม tôm 池';
  const encoded = utf8ToBytes(sample);
  const invalid = Uint8Array.from([0xff]);

  class ThrowingTextDecoder {
    constructor() {
      throw new Error('fatal not supported');
    }
  }
  withGlobalTextDecoder(ThrowingTextDecoder, () => {
    assert.equal(bytesToUtf8(encoded), sample);
    assert.throws(() => bytesToUtf8(invalid), /Invalid UTF-8 cache value/);
  });

  class NonFatalTextDecoder {
    decode() {
      return '\uFEFFa池🦐';
    }
  }
  withGlobalTextDecoder(NonFatalTextDecoder, () => {
    assert.equal(bytesToUtf8(encoded), sample);
    assert.throws(() => bytesToUtf8(invalid), /Invalid UTF-8 cache value/);
  });

  class BomStrippingTextDecoder {
    decode(bytes: Uint8Array) {
      if (bytes[0] === 0xff || (bytes[0] === 0xc0 && bytes[1] === 0xaf) || (bytes[0] === 0xe2 && bytes.length === 2)) {
        throw new TypeError('invalid');
      }
      return 'a池🦐'; // strips leading U+FEFF
    }
  }
  withGlobalTextDecoder(BomStrippingTextDecoder, () => {
    assert.equal(bytesToUtf8(encoded), sample);
  });
});
