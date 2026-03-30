-- Add start_date and end_date to projects
ALTER TABLE "projects"
    ADD COLUMN "start_date" DATE DEFAULT NULL,
    ADD COLUMN "end_date" DATE DEFAULT NULL;

-- Add constraint: end_date must be after start_date
ALTER TABLE "projects"
    ADD CONSTRAINT "chk_project_dates" CHECK ("end_date" IS NULL OR "start_date" IS NULL OR "end_date" >= "start_date");
