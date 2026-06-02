import multer, { StorageEngine } from 'multer'
import path from 'path'
import fs from 'fs'

// 업로드 디렉토리 설정
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '5242880', 10) // 5MB

// 디렉토리 생성
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

/**
 * Multer 스토리지 설정
 */
const storage: StorageEngine = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR)
  },
  filename: (req, file, cb) => {
    // 타임스탬프_UUID_원본파일명 형식으로 저장
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e9)}`
    const ext = path.extname(file.originalname)
    const name = path.basename(file.originalname, ext)
    cb(null, `${name}_${uniqueSuffix}${ext}`)
  }
})

/**
 * 파일 필터 (이미지만 허용)
 */
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp']
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('JPG, PNG, WebP 형식만 업로드 가능합니다'))
  }
}

/**
 * Multer 설정
 */
export const uploadReceipt = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE
  }
})

/**
 * 파일 삭제 함수
 */
export const deleteReceiptFile = (filename: string): void => {
  try {
    const filepath = path.join(UPLOAD_DIR, filename)
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath)
    }
  } catch (error) {
    console.error('파일 삭제 실패:', error)
  }
}

/**
 * 파일명에서 파일 경로 생성
 */
export const getReceiptUrl = (filename: string): string => {
  return `/uploads/${filename}`
}

/**
 * 파일명 추출 (URL에서)
 */
export const extractFilenameFromUrl = (url: string): string => {
  return url.replace('/uploads/', '')
}
