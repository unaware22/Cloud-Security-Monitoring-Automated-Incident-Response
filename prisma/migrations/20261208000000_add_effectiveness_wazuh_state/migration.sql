-- Each test run is recorded with Wazuh on (metrics) or off (comparison).
ALTER TABLE "effectiveness_runs" ADD COLUMN "wazuh_state" TEXT NOT NULL DEFAULT 'on';
