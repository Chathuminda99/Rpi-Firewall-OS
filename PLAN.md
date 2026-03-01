# Raspberry Pi OS Software Firewall (Rpi-Firewall-OS)

A robust, modern software firewall solution designed specifically for Raspberry Pi OS (Debian-based), leveraging `nftables` for high-performance packet filtering and a Python-based management interface.

## 1. Project Overview
The goal is to create a lightweight, efficient, and easy-to-manage firewall for the Raspberry Pi 4 Model B. This will go beyond simple port blocking by providing a structured way to manage network security, logging, and monitoring.

## 2. Architecture
- **Engine:** `nftables` (Modern successor to iptables, providing better performance and simpler syntax).
- **Core Logic:** Python 3 with `python-nftables` bindings (if available) or direct subprocess calls for rule generation.
- **Management Interface:**
    - **CLI:** A command-line tool for quick rule changes (`rpi-fw list`, `rpi-fw allow 80`).
    - **API (Optional):** A Flask or FastAPI backend for remote management.
    - **Web UI (Phase 2):** A React/Vanilla JS dashboard for visual traffic monitoring.
- **Persistence:** Systemd service to reload rules on boot from `/etc/nftables.conf`.
- **Integrations:** `fail2ban` for automated brute-force protection.

## 3. Features
### Phase 1: Core Firewall
- **Default Deny Policy:** Block all incoming traffic by default, allow outgoing.
- **Stateful Inspection:** Handle connection tracking (Allow established/related traffic).
- **Service Management:** Easy templates for SSH, HTTP/S, DNS, etc.
- **NAT/Port Forwarding:** Configuration templates for router-like behavior.
- **Logging:** Structured logging to `/var/log/rpi-fw.log`.

### Phase 2: Advanced Protection
- **Geo-Blocking:** Block traffic from specific countries.
- **IP Reputation:** Integration with public blacklists (e.g., Spamhaus).
- **Rate Limiting:** Protect against ICMP floods or port scanning.
- **VPN Support:** Presets for WireGuard/OpenVPN traffic.

### Phase 3: Monitoring & UI
- **Real-time Traffic View:** Dashboard showing active connections.
- **Alerting:** Integration with Telegram/Discord webhooks for critical breaches.
- **Daily Reports:** Summary of blocked attempts and top traffic sources.

## 4. Implementation Plan
1.  **Environment Setup:**
    - Install `nftables`, `python3`, and required libraries.
    - Disable `ufw` or `iptables-persistent` if present.
2.  **Base Rule Set:**
    - Define a secure `nftables` configuration file.
    - Test basic connectivity (local, SSH).
3.  **CLI Tool Development:**
    - Implement basic commands: `start`, `stop`, `status`, `allow`, `deny`.
4.  **Logging & Monitoring:**
    - Configure `nftables` logging.
    - Create a log parser to extract meaningful data.
5.  **Persistence Layer:**
    - Create a systemd service to manage the firewall state.

## 5. Technology Stack
- **OS:** Raspberry Pi OS (64-bit recommended)
- **Language:** Python 3.10+
- **Firewall Core:** nftables
- **Tools:** git, systemd, bash
