import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

// 비밀번호 해싱
export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS)
}

// 비밀번호 검증
export const verifyPassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword)
}
