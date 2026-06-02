import { Router } from 'express'
import * as authController from '../controllers/authController'
import { authenticateToken } from '../middleware/auth'

const router = Router()

/**
 * @route   POST /auth/register
 * @desc    회원가입
 * @access  Public
 */
router.post('/register', authController.register)

/**
 * @route   POST /auth/login
 * @desc    로그인
 * @access  Public
 */
router.post('/login', authController.login)

/**
 * @route   POST /auth/refresh
 * @desc    액세스 토큰 갱신
 * @access  Public
 */
router.post('/refresh', authController.refresh)

/**
 * @route   POST /auth/logout
 * @desc    로그아웃
 * @access  Private
 */
router.post('/logout', authenticateToken, authController.logout)

export default router
