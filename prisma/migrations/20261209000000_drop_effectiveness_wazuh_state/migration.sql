-- The Wazuh-off comparison is observed directly, not recorded in the report.
ALTER TABLE "effectiveness_runs" DROP COLUMN IF EXISTS "wazuh_state";
