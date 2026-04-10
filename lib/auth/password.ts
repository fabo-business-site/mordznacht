import bcrypt from 'bcryptjs'

const ROUNDS = 12

/**
 * Hashes ein Klartext-Passwort mit bcrypt.
 * Nur in Node-Runtime verwenden (nicht im Edge-Runtime wegen bcryptjs).
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS)
}

/**
 * Prüft ein Klartext-Passwort gegen einen bcrypt-Hash.
 */
export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  if (!hash) return false
  return bcrypt.compare(plain, hash)
}
