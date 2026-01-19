-- Migration: Add Calibration Plan & Uncertainty Features
-- This migration adds:
-- 1. New enum for calibration plan status
-- 2. New columns to schedule_events for plan tracking
-- 3. New table instrument_parameters (parameter master per instrument)
-- 4. New table calibration_uncertainty_lines (uncertainty data)
-- 5. Summary columns to calibration_logs

-- ============================================================
-- 1. Create new ENUM for calibration plan status
-- ============================================================
CREATE TYPE "public"."calibration_plan_status" AS ENUM('planned', 'completed', 'cancelled');

-- ============================================================
-- 2. Add columns to schedule_events for Plan Kalibrasi
-- ============================================================
ALTER TABLE "schedule_events" 
  ADD COLUMN "status" "calibration_plan_status" DEFAULT 'planned',
  ADD COLUMN "actual_date" date,
  ADD COLUMN "calibration_log_id" uuid,
  ADD COLUMN "cancel_reason" text;

-- Add foreign key constraint for calibration_log_id
ALTER TABLE "schedule_events" 
  ADD CONSTRAINT "schedule_events_calibration_log_id_fk" 
  FOREIGN KEY ("calibration_log_id") REFERENCES "calibration_logs"("id") ON DELETE SET NULL;

-- ============================================================
-- 3. Backfill existing schedule_events
-- Logic:
--   - Events with type='calibration' and date in the past → 'completed'
--   - All other events → 'planned' (default, already applied)
-- ============================================================
UPDATE "schedule_events"
SET "status" = 'completed',
    "actual_date" = "date"
WHERE "type" = 'calibration' 
  AND "date" < CURRENT_DATE;

-- ============================================================
-- 4. Create instrument_parameters table (Parameter Master)
-- ============================================================
CREATE TABLE "instrument_parameters" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "instrument_id" uuid NOT NULL,
  "parameter_name" varchar(100) NOT NULL,
  "default_unit" varchar(30),
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add foreign key constraint
ALTER TABLE "instrument_parameters"
  ADD CONSTRAINT "instrument_parameters_instrument_id_fk"
  FOREIGN KEY ("instrument_id") REFERENCES "instruments"("id") ON DELETE CASCADE;

-- Create index for faster lookups
CREATE INDEX "idx_instrument_parameters_instrument_id" ON "instrument_parameters"("instrument_id");

-- ============================================================
-- 5. Create calibration_uncertainty_lines table
-- ============================================================
CREATE TABLE "calibration_uncertainty_lines" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "calibration_log_id" uuid NOT NULL,
  "instrument_parameter_id" uuid NOT NULL,
  "setpoint_value" numeric(15, 6) NOT NULL,
  "setpoint_unit" varchar(30) NOT NULL,
  "u_value" numeric(15, 6) NOT NULL,
  "u_unit" varchar(30) NOT NULL,
  "k_factor" numeric(5, 2) DEFAULT 2 NOT NULL,
  "confidence" numeric(5, 2) DEFAULT 95 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add foreign key constraints
ALTER TABLE "calibration_uncertainty_lines"
  ADD CONSTRAINT "uncertainty_lines_calibration_log_id_fk"
  FOREIGN KEY ("calibration_log_id") REFERENCES "calibration_logs"("id") ON DELETE CASCADE;

ALTER TABLE "calibration_uncertainty_lines"
  ADD CONSTRAINT "uncertainty_lines_instrument_parameter_id_fk"
  FOREIGN KEY ("instrument_parameter_id") REFERENCES "instrument_parameters"("id") ON DELETE RESTRICT;

-- Create indexes for faster lookups
CREATE INDEX "idx_uncertainty_lines_calibration_log_id" ON "calibration_uncertainty_lines"("calibration_log_id");
CREATE INDEX "idx_uncertainty_lines_parameter_id" ON "calibration_uncertainty_lines"("instrument_parameter_id");

-- ============================================================
-- 6. Add summary columns to calibration_logs
-- ============================================================
ALTER TABLE "calibration_logs"
  ADD COLUMN "u_summary_text" text,
  ADD COLUMN "u_summary_json" jsonb;
