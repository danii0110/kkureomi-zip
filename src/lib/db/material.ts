/**
 * 교재와 인강. 주 목표를 만들 때 여기서 고른다.
 */
import { prisma } from "./client";

export async function listMaterials(goalId: number) {
  return prisma.material.findMany({
    where: { goalId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
}

export async function addMaterial(goalId: number, name: string) {
  const last = await prisma.material.findFirst({
    where: { goalId },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  return prisma.material.upsert({
    where: { goalId_name: { goalId, name } },
    update: {},
    create: { goalId, name, sortOrder: (last?.sortOrder ?? -1) + 1 },
  });
}

/** 쓰고 있는 주 목표가 있으면 그쪽 materialId 는 null 로 풀린다 (onDelete: SetNull) */
export async function deleteMaterial(goalId: number, id: number) {
  const r = await prisma.material.deleteMany({ where: { id, goalId } });
  return r.count > 0;
}
