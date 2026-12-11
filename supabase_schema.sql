-- ========================================================
-- StudySync - Supabase SQL Schema
-- Run this script in the Supabase SQL Editor to set up
-- all required tables, columns, indexes, and RLS policies.
-- Safe to re-run (idempotent).
-- ========================================================

-- 1. Subjects Table
CREATE TABLE IF NOT EXISTS subjects (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "name" TEXT NOT NULL,
  "color" TEXT NOT NULL,
  "goalHoursWeek" NUMERIC DEFAULT 6
);

ALTER TABLE subjects ADD COLUMN IF NOT EXISTS "userId" TEXT;

-- 2. Schedule Table
CREATE TABLE IF NOT EXISTS schedule (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "title" TEXT NOT NULL,
  "subjectId" TEXT,
  "dayOfWeek" INTEGER NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT NOT NULL,
  "notes" TEXT
);

ALTER TABLE schedule ADD COLUMN IF NOT EXISTS "userId" TEXT;

-- 3. Tasks & Deadlines Table
CREATE TABLE IF NOT EXISTS tasks (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "title" TEXT NOT NULL,
  "subjectId" TEXT,
  "dueDate" TEXT NOT NULL,
  "priority" TEXT DEFAULT 'medium',
  "type" TEXT DEFAULT 'assignment',
  "completed" BOOLEAN DEFAULT false
);

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS "userId" TEXT;

-- 4. Study Logs Table (Focus Timer History)
CREATE TABLE IF NOT EXISTS study_logs (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "subjectId" TEXT,
  "durationMinutes" INTEGER NOT NULL,
  "timestamp" BIGINT NOT NULL,
  "dateStr" TEXT NOT NULL
);

ALTER TABLE study_logs ADD COLUMN IF NOT EXISTS "userId" TEXT;

-- 5. Indexes for faster per-user queries
CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON subjects ("userId");
CREATE INDEX IF NOT EXISTS idx_schedule_user_id ON schedule ("userId");
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks ("userId");
CREATE INDEX IF NOT EXISTS idx_study_logs_user_id ON study_logs ("userId");

-- 6. Enable Row Level Security (RLS)
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_logs ENABLE ROW LEVEL SECURITY;

-- 7. Access Policies (Re-created cleanly so script can be re-run safely)
DROP POLICY IF EXISTS "Allow all on subjects" ON subjects;
CREATE POLICY "Allow all on subjects" ON subjects FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on schedule" ON schedule;
CREATE POLICY "Allow all on schedule" ON schedule FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on tasks" ON tasks;
CREATE POLICY "Allow all on tasks" ON tasks FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on study_logs" ON study_logs;
CREATE POLICY "Allow all on study_logs" ON study_logs FOR ALL USING (true) WITH CHECK (true);
