-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PlanSource" AS ENUM ('AI', 'MANUAL');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'PARTIAL', 'DONE', 'SKIPPED');

-- CreateTable
CREATE TABLE "Plan" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'DRAFT',
    "source" "PlanSource" NOT NULL DEFAULT 'MANUAL',
    "rationale" TEXT,
    "generatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activatedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanWeek" (
    "id" SERIAL NOT NULL,
    "planId" INTEGER NOT NULL,
    "weekNo" INTEGER NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "focus" TEXT,

    CONSTRAINT "PlanWeek_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeekTarget" (
    "id" SERIAL NOT NULL,
    "planWeekId" INTEGER NOT NULL,
    "metricId" INTEGER,
    "title" TEXT NOT NULL,
    "targetCount" INTEGER NOT NULL,
    "unit" TEXT,

    CONSTRAINT "WeekTarget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "weekTargetId" INTEGER,
    "metricId" INTEGER,
    "date" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "targetCount" INTEGER,
    "doneCount" INTEGER,
    "completedAt" TIMESTAMPTZ(3),
    "note" TEXT,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Plan_goalId_version_key" ON "Plan"("goalId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "PlanWeek_planId_weekNo_key" ON "PlanWeek"("planId", "weekNo");

-- CreateIndex
CREATE INDEX "WeekTarget_planWeekId_idx" ON "WeekTarget"("planWeekId");

-- CreateIndex
CREATE INDEX "Task_goalId_date_status_idx" ON "Task"("goalId", "date", "status");

-- AddForeignKey
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanWeek" ADD CONSTRAINT "PlanWeek_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeekTarget" ADD CONSTRAINT "WeekTarget_planWeekId_fkey" FOREIGN KEY ("planWeekId") REFERENCES "PlanWeek"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeekTarget" ADD CONSTRAINT "WeekTarget_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "Metric"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_weekTargetId_fkey" FOREIGN KEY ("weekTargetId") REFERENCES "WeekTarget"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "Metric"("id") ON DELETE SET NULL ON UPDATE CASCADE;
