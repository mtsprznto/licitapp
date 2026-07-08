import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 16;
const AUTH_TAG_BYTES = 16;
const SEPARATOR = ':';

/**
 * Encripta/desencripta strings con AES-256-GCM.
 *
 * Formato del ciphertext almacenado: "<iv_b64>:<authTag_b64>:<ciphertext_b64>"
 *
 * Generar ENCRYPTION_KEY:
 *   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 */
@Injectable()
export class EncryptionService {
  private readonly key: Buffer;
  private readonly logger = new Logger(EncryptionService.name);

  constructor(private readonly configService: ConfigService) {
    const rawKey = configService.get<string>('ENCRYPTION_KEY');

    if (!rawKey || rawKey.length !== 64) {
      this.logger.error(
        'ENCRYPTION_KEY debe ser un string hex de 64 caracteres (32 bytes). ' +
          'Generar con: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
      );
      throw new InternalServerErrorException(
        'Configuración de encriptación inválida: ENCRYPTION_KEY mal configurada.',
      );
    }

    this.key = Buffer.from(rawKey, 'hex');
  }

  /**
   * Encripta un string y retorna "<iv>:<authTag>:<ciphertext>" (todo base64).
   * IV es aleatorio por cada encriptación.
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);

    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return [
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64'),
    ].join(SEPARATOR);
  }

  /**
   * Desencripta un string en formato "<iv>:<authTag>:<ciphertext>".
   * Lanza error si el authTag falla (tampering detectado).
   */
  decrypt(encryptedPayload: string): string {
    const parts = encryptedPayload.split(SEPARATOR);

    if (parts.length !== 3) {
      throw new InternalServerErrorException(
        `Formato de dato encriptado inválido: se esperan 3 partes separadas por '${SEPARATOR}'.`,
      );
    }

    const ivB64 = parts[0]!;
    const authTagB64 = parts[1]!;
    const ciphertextB64 = parts[2]!;

    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(authTagB64, 'base64');
    const ciphertext = Buffer.from(ciphertextB64, 'base64');

    if (iv.length !== IV_BYTES) {
      throw new InternalServerErrorException('IV de longitud incorrecta en dato encriptado.');
    }

    if (authTag.length !== AUTH_TAG_BYTES) {
      throw new InternalServerErrorException('AuthTag de longitud incorrecta en dato encriptado.');
    }

    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(authTag);

    try {
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString('utf8');
    } catch {
      throw new InternalServerErrorException(
        'Error al desencriptar: el dato puede haber sido alterado (authTag inválido).',
      );
    }
  }
}
