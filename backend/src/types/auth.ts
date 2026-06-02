import { z } from 'zod'

// 회원가입 스키마
export const RegisterSchema = z.object({
  email: z.string().email('유효한 이메일을 입력하세요'),
  password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다'),
  name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
})

export type RegisterInput = z.infer<typeof RegisterSchema>

// 로그인 스키마
export const LoginSchema = z.object({
  email: z.string().email('유효한 이메일을 입력하세요'),
  password: z.string().min(1, '비밀번호를 입력하세요'),
})

export type LoginInput = z.infer<typeof LoginSchema>

// 토큰 갱신 스키마
export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, '리프레시 토큰이 필요합니다'),
})

export type RefreshTokenInput = z.infer<typeof RefreshTokenSchema>
