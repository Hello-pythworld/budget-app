import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 시드 데이터 생성 중...')

  // 기본 카테고리 (시스템)
  const categories = [
    // 지출 카테고리
    { name: '식비', icon: '🍽️', color: '#FF6B6B', type: 'EXPENSE', isSystem: true },
    { name: '교통', icon: '🚌', color: '#4ECDC4', type: 'EXPENSE', isSystem: true },
    { name: '쇼핑', icon: '🛍️', color: '#FFE66D', type: 'EXPENSE', isSystem: true },
    { name: '의료', icon: '💊', color: '#95E1D3', type: 'EXPENSE', isSystem: true },
    { name: '문화', icon: '🎬', color: '#A8E6CF', type: 'EXPENSE', isSystem: true },
    { name: '기타지출', icon: '📤', color: '#C7CEEA', type: 'EXPENSE', isSystem: true },
    
    // 수입 카테고리
    { name: '급여', icon: '💰', color: '#FFB347', type: 'INCOME', isSystem: true },
    { name: '기타수입', icon: '📥', color: '#B19CD9', type: 'INCOME', isSystem: true },
  ]

  for (const cat of categories) {
    const existingCategory = await prisma.category.findFirst({
      where: { name: cat.name }
    })

    if (!existingCategory) {
      await prisma.category.create({
        data: cat
      })
      console.log(`✅ 카테고리 생성: ${cat.name} ${cat.icon}`)
    } else {
      console.log(`⏭️ 이미 존재함: ${cat.name}`)
    }
  }

  console.log('✨ 시드 데이터 생성 완료!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('❌ 에러 발생:', e)
    await prisma.$disconnect()
    process.exit(1)
  })
