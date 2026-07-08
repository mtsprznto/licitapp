/**
 * Utilidades de cifrado simétrico para credenciales de usuario.
 *
 * Algoritmo: AES-256-GCM
 *   - Autenticado: el tag GCM detecta manipulación del ciphertext
 *   - IV único por operación (12 bytes aleatorios)
 *   - Key: 32 bytes desde CREDENTIAL_ENCRYPTION_KEY (hex 64 chars)
 *
 * NUNCA exponer la key fuera de este módulo.
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import type { EncryptedBlob } from './entities/user-credential.entity';

const ALGO = 'aes-256-gcm' as const;
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Cifra un string de texto plano.
 * @param plain  Texto a cifrar (JSON.stringify del payload sensible)
 * @param keyHex Clave de 64 chars hex (32 bytes) desde env
 */
export function encrypt(plain: string, keyHex: string): EncryptedBlob {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('CREDENTIAL_ENCRYPTION_KEY debe ser 64 chars hex (32 bytes)');
  }

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    data: encrypted.toString('hex'),
  };
}

/**
 * Descifra un blob cifrado.
 * Lanza si el tag de autenticación no coincide (tampered data).
 */
export function decrypt(blob: EncryptedBlob, keyHex: string): string {
  const key = Buffer.from(keyHex, 'hex');
  const iv = Buffer.from(blob.iv, 'hex');
  const tag = Buffer.from(blob.tag, 'hex');
  const data = Buffer.from(blob.data, 'hex');

  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Genera una clave de cifrado aleatoria válida (64 chars hex).
 * Solo para generar el valor de CREDENTIAL_ENCRYPTION_KEY en .env.
 */
export function generateEncryptionKey(): string {
  return randomBytes(32).toString('hex');
}
