-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'ACHIEVED', 'DROPPED');

-- CreateEnum
CREATE TYPE "CheckpointType" AS ENUM ('MOCK', 'REAL');

-- CreateTable
CREATE TABLE "Goal" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "maxValue" INTEGER,
    "targetDate" DATE,
    "targetValue" INTEGER,
    "targetNote" TEXT,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "scope" TEXT,
    "resources" TEXT,
    "experience" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Metric" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT,
    "maxValue" INTEGER,
    "higherIsBetter" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "Metric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Checkpoint" (
    "id" SERIAL NOT NULL,
    "goalId" INTEGER NOT NULL,
    "type" "CheckpointType" NOT NULL,
    "takenAt" DATE NOT NULL,
    "note" TEXT,

    CONSTRAINT "Checkpoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MetricValue" (
    "id" SERIAL NOT NULL,
    "checkpointId" INTEGER NOT NULL,
    "metricId" INTEGER NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "MetricValue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Goal_name_key" ON "Goal"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Metric_goalId_name_key" ON "Metric"("goalId", "name");

-- CreateIndex
CREATE INDEX "Checkpoint_goalId_takenAt_idx" ON "Checkpoint"("goalId", "takenAt");

-- CreateIndex
CREATE UNIQUE INDEX "MetricValue_checkpointId_metricId_key" ON "MetricValue"("checkpointId", "metricId");

-- AddForeignKey
ALTER TABLE "Metric" ADD CONSTRAINT "Metric_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checkpoint" ADD CONSTRAINT "Checkpoint_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MetricValue" ADD CONSTRAINT "MetricValue_checkpointId_fkey" FOREIGN KEY ("checkpointId") REFERENCES "Checkpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MetricValue" ADD CONSTRAINT "MetricValue_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "Metric"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
