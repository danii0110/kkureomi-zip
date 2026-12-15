/**
 * Prisma 클라이언트는 여기서만 만든다.
 *
 * 화면이나 API 라우트에서 PrismaClient 를 직접 생성하지 않는다.
 * 나중에 다중 사용자로 가면 소유자 필터를 넣을 곳이 이 디렉터리 하나로 끝나야 한다.
 * (User 테이블을 지금 안 만드는 대신 선택한 대비책)
 *
 * 개발 중 핫 리로드가 모듈을 다시 평가하면 인스턴스가 계속 쌓여 커넥션이 바닥난다.
 * 그래서 globalThis 에 한 번만 붙여둔다.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const createClient = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL 이 없습니다. .env 를 확인하세요.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
};

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
