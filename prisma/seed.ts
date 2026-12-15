/**
 * 1호 사례인 토익만 넣는다.
 *
 * 여기 들어가는 건 "시험의 정의"일 뿐이고 시험일이나 목표 점수는 비워둔다.
 * 그건 등록 화면에서 사람이 채운다.
 *
 * seed 는 하드코딩이 아니다. 코드는 토익이라는 것을 모르고 Metric 과
 * higherIsBetter 만 안다. 두 번째 목표부터는 화면에서 추가하므로
 * 이 파일을 다시 건드릴 일은 없다.
 *
 * 여러 번 돌려도 같은 결과가 되도록 upsert 를 쓴다.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const toeic = await prisma.goal.upsert({
    where: { name: "TOEIC" },
    update: {},
    create: {
      name: "TOEIC",
      maxValue: 990,
    },
  });

  const metrics = [
    { name: "LC", unit: "점", maxValue: 495, sortOrder: 1 },
    { name: "RC", unit: "점", maxValue: 495, sortOrder: 2 },
  ];

  for (const m of metrics) {
    await prisma.metric.upsert({
      where: { goalId_name: { goalId: toeic.id, name: m.name } },
      update: { unit: m.unit, maxValue: m.maxValue, sortOrder: m.sortOrder },
      create: { goalId: toeic.id, ...m },
    });
  }

  const saved = await prisma.goal.findUniqueOrThrow({
    where: { id: toeic.id },
    include: { metrics: { orderBy: { sortOrder: "asc" } } },
  });

  console.log(`✅ ${saved.name} (만점 ${saved.maxValue})`);
  for (const m of saved.metrics) {
    console.log(
      `   - ${m.name} ${m.maxValue}${m.unit ?? ""} / 높을수록 좋음: ${m.higherIsBetter}`,
    );
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
