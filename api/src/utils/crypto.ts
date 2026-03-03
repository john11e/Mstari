import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'crypto'

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'mstari_default_key_change_in_prod'
const ALGORITHM = 'aes-256-cbc'
const KEY_BUFFER = Buffer.alloc(32, ENCRYPTION_KEY)

export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const hash = createHash('sha256').update(pin + salt).digest('hex')
  return `${salt}:${hash}`
}

export async function verifyPin(input: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':')
  const inputHash = createHash('sha256').update(input + salt).digest('hex')
  return inputHash === hash
}

export async function hashText(text: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const hash = createHash('sha256').update(text + salt).digest('hex')
  return `${salt}:${hash}`
}

export function encryptNationalId(nationalId: string): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, KEY_BUFFER, iv)
  const encrypted = Buffer.concat([cipher.update(nationalId, 'utf8'), cipher.final()])
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`
}

export function decryptNationalId(encrypted: string): string {
  const [ivHex, encHex] = encrypted.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const decipher = createDecipheriv(ALGORITHM, KEY_BUFFER, iv)
  const decrypted = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()])
  return decrypted.toString('utf8')
}
