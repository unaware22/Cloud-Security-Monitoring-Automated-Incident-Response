CREATE TABLE "wazuh_alerts" (
    "id" TEXT NOT NULL,
    "alert_id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "rule_level" INTEGER,
    "description" TEXT,
    "event_type" TEXT,
    "source_ip" TEXT,
    "request_id" TEXT,
    "agent_name" TEXT,
    "event_at" TIMESTAMP(3),
    "alert_at" TIMESTAMP(3) NOT NULL,
    "telegram_ok" BOOLEAN NOT NULL DEFAULT false,
    "telegram_message_id" TEXT,
    "notified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wazuh_alerts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "wazuh_alerts_alert_id_key" ON "wazuh_alerts"("alert_id");
CREATE INDEX "wazuh_alerts_rule_id_alert_at_idx" ON "wazuh_alerts"("rule_id", "alert_at");
CREATE INDEX "wazuh_alerts_alert_at_idx" ON "wazuh_alerts"("alert_at");

CREATE TABLE "effectiveness_runs" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'V1',
    "scenario" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "variant" TEXT,
    "tester_ip" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    "dashboard_match" BOOLEAN,
    "note" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "effectiveness_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "effectiveness_runs_version_started_at_idx" ON "effectiveness_runs"("version", "started_at");
