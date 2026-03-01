import re
import os
from typing import List, Dict, Any, Optional
from datetime import datetime

class LogParser:
    # Common nftables log prefix we'll use
    LOG_PREFIX = "NFT_FW:"
    
    # Possible log locations on Debian/Raspberry Pi OS
    LOG_FILES = [
        "/var/log/syslog",
        "/var/log/messages",
        "/var/log/kern.log"
    ]

    # Regex to parse nftables log lines
    # Example: Mar  1 12:00:00 rpi-fw kernel: [ 123.456] NFT_FW: IN=eth0 OUT= MAC=... SRC=192.168.1.50 DST=192.168.1.1 LEN=60 ... PROTO=TCP SPT=44332 DPT=80 WINDOW=64240 RES=0x00 SYN URGP=0 
    LOG_PATTERN = re.compile(
        r'(?P<timestamp>\w{3}\s+\d+\s+\d{2}:\d{2}:\d{2})\s+(?P<hostname>\S+)\s+kernel:.*' + 
        LOG_PREFIX + r'.*SRC=(?P<src>\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}).*DST=(?P<dst>\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}).*PROTO=(?P<proto>\w+).*SPT=(?P<spt>\d+).*DPT=(?P<dpt>\d+)'
    )

    @classmethod
    def get_latest_logs(cls, limit: int = 50) -> List[Dict[str, Any]]:
        """Fetch and parse the most recent firewall logs."""
        logs = []
        
        # Try finding an accessible log file
        log_file = None
        for path in cls.LOG_FILES:
            if os.path.exists(path) and os.access(path, os.R_OK):
                log_file = path
                break
        
        if not log_file:
            # If no logs found or accessible, return empty list or mock for demo
            return []

        try:
            # We'll read the last N lines and parse them
            with open(log_file, 'r') as f:
                # Basic 'tail' implementation for small files
                lines = f.readlines()[-500:] # Read last 500 lines to find firewalls logs
                
                for line in reversed(lines):
                    if cls.LOG_PREFIX in line:
                        match = cls.LOG_PATTERN.search(line)
                        if match:
                            data = match.groupdict()
                            logs.append(data)
                        
                        if len(logs) >= limit:
                            break
                            
            return logs
        except Exception as e:
            print(f"Log parsing error: {e}")
            return []

    @classmethod
    def get_mock_logs(cls) -> List[Dict[str, Any]]:
        """Mock logs for testing when real logs aren't available."""
        return [
            {"timestamp": "Mar  1 10:30:15", "src": "192.168.1.105", "dst": "192.168.1.1", "proto": "TCP", "spt": "44332", "dpt": "22"},
            {"timestamp": "Mar  1 10:32:44", "src": "45.33.22.11", "dst": "192.168.1.1", "proto": "UDP", "spt": "53112", "dpt": "5353"},
            {"timestamp": "Mar  1 11:05:01", "src": "185.11.22.33", "dst": "192.168.1.1", "proto": "TCP", "spt": "55667", "dpt": "8080"},
        ]
