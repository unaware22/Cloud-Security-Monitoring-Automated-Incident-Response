#!/usr/bin/env python3

import fcntl
import ipaddress
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

BLOCKLIST_FILE = Path(
    "/etc/nginx/conf.d/90-saladinshop-blocklist.conf"
)
ALLOWLIST_FILE = Path(
    "/etc/nginx/saladinshop-allowlist.txt"
)
LOCK_FILE = Path(
    "/run/saladinshop-ip-control.lock"
)
AUDIT_LOG = Path(
    "/var/ossec/logs/saladinshop-active-response.log"
)

NGINX_BIN = "/usr/sbin/nginx"
SYSTEMCTL_BIN = "/usr/bin/systemctl"

PROTECTED_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("224.0.0.0/4"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]


def write_audit(
    action,
    status,
    ip_value=None,
    actor=None,
    alert_id=None,
    detail=None,
):
    record = {
        "event_type": "ip_response_action",
        "action": action,
        "status": status,
        "ip_address": ip_value or "N/A",
        "actor": actor or "N/A",
        "alert_id": alert_id or "N/A",
        "detail": detail or "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    with AUDIT_LOG.open("a", encoding="utf-8") as log_file:
        log_file.write(json.dumps(record) + "\n")


def load_allowlist():
    networks = []

    if not ALLOWLIST_FILE.exists():
        return networks

    for line_number, raw_line in enumerate(
        ALLOWLIST_FILE.read_text(encoding="utf-8").splitlines(),
        start=1,
    ):
        value = raw_line.split("#", 1)[0].strip()

        if not value:
            continue

        try:
            if "/" not in value:
                address = ipaddress.ip_address(value)
                suffix = 32 if address.version == 4 else 128
                value = f"{value}/{suffix}"

            networks.append(
                ipaddress.ip_network(value, strict=False)
            )
        except ValueError as error:
            raise ValueError(
                f"Allowlist baris {line_number} tidak valid: {error}"
            )

    return networks


def validate_ip(ip_value):
    address = ipaddress.ip_address(str(ip_value).strip())

    if not address.is_global:
        raise ValueError(
            "Hanya IP publik yang boleh dikelola"
        )

    for network in PROTECTED_NETWORKS:
        if (
            address.version == network.version
            and address in network
        ):
            raise ValueError(
                f"IP termasuk jaringan terlindungi: {network}"
            )

    for network in load_allowlist():
        if (
            address.version == network.version
            and address in network
        ):
            raise ValueError(
                f"IP terdapat pada allowlist: {network}"
            )

    return address.compressed


def parse_request():
    raw_message = sys.stdin.readline()

    if not raw_message:
        raise ValueError("Input JSON Wazuh tidak ditemukan")

    message = json.loads(raw_message)
    command = str(message.get("command") or "").lower()
    parameters = message.get("parameters") or {}
    extra_args = parameters.get("extra_args") or []
    alert = parameters.get("alert") or {}

    # Perintah manual dari n8n/Wazuh API:
    # ["block|unblock", "IP", "actor", "alert_id"]
    if (
        len(extra_args) >= 2
        and str(extra_args[0]).lower()
        in {"block", "unblock"}
    ):
        action = str(extra_args[0]).lower()
        ip_value = str(extra_args[1])
        actor = (
            str(extra_args[2])
            if len(extra_args) >= 3
            else "n8n:manual"
        )
        alert_id = (
            str(extra_args[3])
            if len(extra_args) >= 4
            else alert.get("id")
        )
        return action, ip_value, actor, alert_id, False

    # Active Response otomatis dari rule 110100
    data = alert.get("data") or {}
    ip_value = data.get("ip_address") or data.get("srcip")
    alert_id = alert.get("id")

    if command == "add":
        return (
            "block",
            ip_value,
            "wazuh:auto",
            alert_id,
            True,
        )

    if command == "delete":
        return (
            "unblock",
            ip_value,
            "wazuh:auto-expire",
            alert_id,
            False,
        )

    raise ValueError(
        f"Command Wazuh tidak dikenal: {command}"
    )

def active_response_should_continue(ip_value):
    control_message = {
        "version": 1,
        "origin": {
            "name": sys.argv[0],
            "module": "active-response",
        },
        "command": "check_keys",
        "parameters": {
            "keys": [ip_value],
        },
    }

    sys.stdout.write(json.dumps(control_message) + "\n")
    sys.stdout.flush()

    raw_response = sys.stdin.readline()

    if not raw_response:
        raise ValueError(
            "Respons check_keys dari Wazuh tidak ditemukan"
        )

    response = json.loads(raw_response)
    response_command = response.get("command")

    if response_command == "continue":
        return True

    if response_command == "abort":
        return False

    raise ValueError(
        f"Respons check_keys tidak dikenal: {response_command}"
    )


def atomic_write(content):
    temporary_file = Path(f"{BLOCKLIST_FILE}.tmp")
    temporary_file.write_text(content, encoding="utf-8")
    os.chmod(temporary_file, 0o644)
    os.replace(temporary_file, BLOCKLIST_FILE)


def validate_and_reload_nginx(old_content):
    test_result = subprocess.run(
        [NGINX_BIN, "-t"],
        capture_output=True,
        text=True,
        check=False,
    )

    if test_result.returncode != 0:
        atomic_write(old_content)
        raise RuntimeError(
            f"nginx -t gagal: {test_result.stderr.strip()}"
        )

    reload_result = subprocess.run(
        [SYSTEMCTL_BIN, "reload", "nginx"],
        capture_output=True,
        text=True,
        check=False,
    )

    if reload_result.returncode != 0:
        atomic_write(old_content)
        subprocess.run(
            [SYSTEMCTL_BIN, "reload", "nginx"],
            capture_output=True,
            text=True,
            check=False,
        )
        raise RuntimeError(
            f"Reload Nginx gagal: "
            f"{reload_result.stderr.strip()}"
        )


def main():
    action = "unknown"
    ip_value = None
    actor = None
    alert_id = None
    requires_key_check = False

    try:
        (
            action,
            ip_value,
            actor,
            alert_id,
            requires_key_check,
        ) = parse_request()

        # A refused IP (private, protected or allowlisted) is a normal outcome,
        # reported as "rejected" so the dashboard closes the pending request.
        try:
            ip_value = validate_ip(ip_value)
        except ValueError as error:
            write_audit(
                action,
                "rejected",
                str(ip_value) if ip_value else "N/A",
                actor,
                alert_id,
                str(error),
            )
            return

        if (
            requires_key_check
            and not active_response_should_continue(ip_value)
        ):
            write_audit(
                action,
                "duplicate_ignored",
                ip_value,
                actor,
                alert_id,
            )
            return

        with LOCK_FILE.open("w", encoding="utf-8") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)

            old_content = (
                BLOCKLIST_FILE.read_text(encoding="utf-8")
                if BLOCKLIST_FILE.exists()
                else ""
            )

            blocked_ips = set()

            for raw_line in old_content.splitlines():
                line = raw_line.strip()

                if line.startswith("deny ") and line.endswith(";"):
                    candidate = line[5:-1].strip()

                    try:
                        blocked_ips.add(
                            ipaddress.ip_address(candidate).compressed
                        )
                    except ValueError:
                        raise ValueError(
                            f"Isi blocklist tidak valid: {line}"
                        )

            if action == "block":
                if ip_value in blocked_ips:
                    write_audit(
                        action,
                        "already_blocked",
                        ip_value,
                        actor,
                        alert_id,
                    )
                    return

                blocked_ips.add(ip_value)
                status = "blocked"

            elif action == "unblock":
                if ip_value not in blocked_ips:
                    write_audit(
                        action,
                        "already_unblocked",
                        ip_value,
                        actor,
                        alert_id,
                    )
                    return

                blocked_ips.remove(ip_value)
                status = "unblocked"

            else:
                raise ValueError(
                    f"Action tidak dikenal: {action}"
                )

            new_content = (
                "# Managed by SALADINSHOP Active Response\n"
                + "".join(
                    f"deny {blocked_ip};\n"
                    for blocked_ip in sorted(blocked_ips)
                )
            )

            atomic_write(new_content)
            validate_and_reload_nginx(old_content)

            write_audit(
                action,
                status,
                ip_value,
                actor,
                alert_id,
            )

    except Exception as error:
        write_audit(
            action,
            "failed",
            str(ip_value) if ip_value else "N/A",
            actor,
            alert_id,
            str(error),
        )
        sys.stderr.write(f"{error}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
