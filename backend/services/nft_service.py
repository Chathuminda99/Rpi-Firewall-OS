import subprocess
import json
from typing import List, Dict, Any, Optional
from fastapi import HTTPException

class NftService:
    @staticmethod
    def _run_nft(command: List[str]) -> str:
        """Helper to run nft commands."""
        try:
            result = subprocess.run(["nft"] + command, capture_output=True, text=True, check=True)
            return result.stdout
        except subprocess.CalledProcessError as e:
            if "Operation not permitted" in e.stderr:
                raise HTTPException(status_code=403, detail="Permission denied. Backend must run with root/sudo.")
            raise HTTPException(status_code=500, detail=f"NFT Error: {e.stderr}")
        except FileNotFoundError:
            raise HTTPException(status_code=501, detail="nftables not installed")

    @classmethod
    def get_ruleset_json(cls) -> Dict[str, Any]:
        """Fetch current ruleset in JSON format."""
        try:
            output = cls._run_nft(["-j", "list", "ruleset"])
            return json.loads(output)
        except Exception as e:
            if isinstance(e, HTTPException): raise e
            output = cls._run_nft(["list", "ruleset"])
            return {"raw_ruleset": output}

    @classmethod
    def ensure_base_table(cls):
        """Ensure our base table, chains, and FortiGuard-like sets exist."""
        cls._run_nft(["add", "table", "inet", "rpi_fw"])
        
        # 1. IP Reputation Set (High-performance Botnet/Malware IP blocklist)
        cls._run_nft(["add", "set", "inet", "rpi_fw", "fortiguard_blocklist", "{ type ipv4_addr; flags interval; }"])
        
        # 2. Application Control Set (Ports/Protocols for specific Apps)
        cls._run_nft(["add", "set", "inet", "rpi_fw", "app_control_drop", "{ type inet_proto . inet_service; }"])

        # Base Chains
        cls._run_nft(["add", "chain", "inet", "rpi_fw", "input", "{ type filter hook input priority 0; policy accept; }"])
        cls._run_nft(["add", "chain", "inet", "rpi_fw", "forward", "{ type filter hook forward priority 0; policy drop; }"])
        cls._run_nft(["add", "chain", "inet", "rpi_fw", "output", "{ type filter hook output priority 0; policy accept; }"])

        # FortiGuard Pre-Routing Drop Rules (Block bad IPs before anything else)
        # Flush the chain first to prevent duplicate rules if restarted
        try:
            cls._run_nft(["flush", "chain", "inet", "rpi_fw", "input"])
        except: pass
        
        # Rule: Drop if Source IP is in the Botnet blocklist
        cls._run_nft(["add", "rule", "inet", "rpi_fw", "input", "ip", "saddr", "@fortiguard_blocklist", "log", "prefix", "\"NGFW_BOTNET_DROP: \"", "drop"])
        
        # Rule: Drop if protocol/port matches forbidden applications
        cls._run_nft(["add", "rule", "inet", "rpi_fw", "input", "meta", "l4proto", ".", "th", "dport", "@app_control_drop", "log", "prefix", "\"NGFW_APP_DROP: \"", "drop"])

    @classmethod
    def add_rule(cls, chain: str, protocol: str, port: Optional[int] = None, 
                 action: str = "accept", src_addr: Optional[str] = None, 
                 dst_addr: Optional[str] = None, iif: Optional[str] = None, 
                 oif: Optional[str] = None, zone: str = "Default"):
        cmd = ["add", "rule", "inet", "rpi_fw", chain]
        if iif: cmd += ["iifname", iif]
        if oif: cmd += ["oifname", oif]
        if src_addr: cmd += ["ip", "saddr", src_addr]
        if dst_addr: cmd += ["ip", "daddr", dst_addr]
        if protocol and protocol != "any":
            cmd += [protocol]
            if port: cmd += ["dport", str(port)]
        if action == "drop":
            cmd += ["log", "prefix", "\"NFT_FW: \""]
        cmd.append(action)
        cmd += ["comment", f"\"{zone}\""]
        cls._run_nft(cmd)

    @classmethod
    def delete_rule(cls, chain: str, handle: int):
        cls._run_nft(["delete", "rule", "inet", "rpi_fw", chain, "handle", str(handle)])

    # --- FortiGuard/NGFW Specific Methods ---

    @classmethod
    def add_to_blocklist(cls, ip_or_cidr: str):
        """Add a malicious IP or Subnet to the botnet blocklist."""
        cls._run_nft(["add", "element", "inet", "rpi_fw", "fortiguard_blocklist", f"{{ {ip_or_cidr} }}"])

    @classmethod
    def remove_from_blocklist(cls, ip_or_cidr: str):
        """Remove an IP from the blocklist."""
        cls._run_nft(["delete", "element", "inet", "rpi_fw", "fortiguard_blocklist", f"{{ {ip_or_cidr} }}"])

    @classmethod
    def block_application(cls, protocol: str, port: int):
        """Block a specific application signature (mocked via port/proto)."""
        cls._run_nft(["add", "element", "inet", "rpi_fw", "app_control_drop", f"{{ {protocol} . {port} }}"])
