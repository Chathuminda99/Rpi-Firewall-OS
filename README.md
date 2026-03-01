# Rpi-Firewall-OS

A modern, performant software firewall for Raspberry Pi 4 Model B, built on `nftables`.

## Features
- **Modern Backend:** Powered by `nftables` for high performance and clean syntax.
- **Easy Management:** Command-line interface for common tasks.
- **Secure Defaults:** Default-deny policy with stateful inspection.
- **Extensible:** Designed for Raspberry Pi OS with integration hooks for `fail2ban`.

## Installation (Planned)
```bash
git clone https://github.com/lasitha/Rpi-Firewall-OS.git
cd Rpi-Firewall-OS
sudo ./install.sh
```

## Quick Start
```bash
sudo rpi-fw start
sudo rpi-fw allow 22  # SSH
sudo rpi-fw status
```

## Project Roadmap
See [PLAN.md](PLAN.md) for a detailed development roadmap.
