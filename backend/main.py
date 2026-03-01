from fastapi import FastAPI, HTTPException, Body, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from contextlib import asynccontextmanager
from services.nft_service import NftService
from services.log_parser import LogParser
from services.fortiguard_service import FortiGuardService
import os

class RuleSchema(BaseModel):
    chain: str = "input"
    protocol: str = "tcp"
    port: Optional[int] = None
    action: str = "accept"
    src_addr: Optional[str] = None
    dst_addr: Optional[str] = None
    iif: Optional[str] = None
    oif: Optional[str] = None
    zone: Optional[str] = "Default"
    service_name: Optional[str] = None

class AppControlSchema(BaseModel):
    app_name: str
    action: str = "block"

class WebFilterSchema(BaseModel):
    category: str
    action: str = "block"

# Determine if we should use mock data for testing/demo
MOCK_MODE = os.getenv("MOCK_MODE", "false").lower() == "true"

@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MOCK_MODE:
        try:
            NftService.ensure_base_table()
            print("Base nftables table 'rpi_fw' initialized with NGFW sets.")
        except Exception as e:
            print(f"Startup Warning: Could not initialize nftables: {e}. Check if running as root.")
    else:
        print("Running in MOCK_MODE: nftables operations will be skipped.")
    yield

app = FastAPI(title="Rpi-Firewall API (NGFW Edition)", lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message": "Rpi-Firewall-OS API (NGFW Edition) is running",
        "status": "online",
        "mock_mode": MOCK_MODE
    }

@app.get("/rules")
async def get_rules():
    """Fetch current firewall ruleset."""
    if MOCK_MODE:
        return {"nftables": [{"table": {"name": "rpi_fw", "family": "inet", "handle": 1}}]}
    return NftService.get_ruleset_json()

@app.post("/rules")
async def create_rule(rule: RuleSchema):
    """Add a new firewall rule."""
    if MOCK_MODE:
        return {"status": "success", "message": f"(Mock) Rule added: {rule.protocol} port {rule.port} -> {rule.action}"}
    try:
        NftService.add_rule(
            chain=rule.chain, protocol=rule.protocol, port=rule.port, action=rule.action,
            src_addr=rule.src_addr, dst_addr=rule.dst_addr, iif=rule.iif, oif=rule.oif, zone=rule.zone
        )
        return {"status": "success", "message": "Rule added."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/rules/{chain}/{handle}")
async def remove_rule(chain: str, handle: int):
    """Remove a firewall rule by its handle ID."""
    if MOCK_MODE: return {"status": "success", "message": "Mock deleted"}
    try:
        NftService.delete_rule(chain, handle)
        return {"status": "success", "message": f"Rule {handle} deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/logs")
async def get_logs(limit: int = Query(50, le=200)):
    """Fetch recent firewall logs."""
    logs = LogParser.get_latest_logs(limit)
    if not logs and MOCK_MODE:
        return LogParser.get_mock_logs()
    return logs

@app.get("/status")
async def get_status():
    """Check system firewall status."""
    import subprocess
    try:
        result = subprocess.run(["systemctl", "is-active", "nftables"], capture_output=True, text=True)
        return {"active": result.stdout.strip() == "active"}
    except Exception:
        return {"active": False}

# --- FortiGuard NGFW Endpoints ---

@app.post("/ngfw/botnet/sync")
async def sync_botnet_feed():
    """Sync IP Reputation database from Threat Feeds."""
    if MOCK_MODE: return {"status": "success", "message": "Mock Botnet Sync"}
    return FortiGuardService.sync_botnet_ips()

@app.post("/ngfw/app-control")
async def configure_app_control(app_config: AppControlSchema):
    """Block/Allow specific applications."""
    if MOCK_MODE: return {"status": "success", "message": f"Mock App Control: {app_config.app_name}"}
    return FortiGuardService.configure_app_control(app_config.app_name, app_config.action)

@app.post("/ngfw/web-filter")
async def configure_web_filter(web_config: WebFilterSchema):
    """Configure Web URL Category filtering."""
    if MOCK_MODE: return {"status": "success", "message": f"Mock Web Filter: {web_config.category}"}
    return FortiGuardService.update_web_filter(web_config.category, web_config.action)

@app.post("/ngfw/ips/toggle")
async def toggle_ips(enabled: bool = Query(True)):
    """Enable or Disable the Intrusion Prevention System (Suricata)."""
    if MOCK_MODE: return {"status": "success", "message": f"Mock IPS enabled: {enabled}"}
    return FortiGuardService.toggle_ips(enabled)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
