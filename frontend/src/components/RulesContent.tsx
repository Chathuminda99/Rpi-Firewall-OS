import * as React from "react";
import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const API_BASE_URL = "http://localhost:8000";

export const RulesContent = () => {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  
  const [newRule, setNewRule] = useState({
    chain: "input",
    protocol: "tcp",
    port: "",
    action: "accept",
    src_addr: "",
    dst_addr: "",
    iif: "",
    oif: "",
    zone: "Default",
    service_name: "custom"
  });

  const services = [
    { name: "custom", label: "Custom Port", port: "", proto: "tcp" },
    { name: "ssh", label: "SSH (22)", port: "22", proto: "tcp" },
    { name: "http", label: "HTTP (80)", port: "80", proto: "tcp" },
    { name: "https", label: "HTTPS (443)", port: "443", proto: "tcp" },
    { name: "dns", label: "DNS (53)", port: "53", proto: "udp" },
  ];

  const fetchRules = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/rules`);
      const data = await res.json();
      
      let flatRules: any[] = [];
      if (data.nftables) {
        data.nftables.forEach((item: any) => {
          if (item.rule) {
            const expressions = item.rule.expr || [];
            
            // Extract Protocol & Port
            const matchExpr = expressions.find((e: any) => e.match && (e.match.left?.payload?.protocol === "tcp" || e.match.left?.payload?.protocol === "udp"));
            const protocol = matchExpr?.match?.right || "any";

            const portExpr = expressions.find((e: any) => e.match && (e.match.left?.payload?.field === "dport"));
            const port = portExpr?.match?.right || "any";

            // Extract Addresses
            const saddrExpr = expressions.find((e: any) => e.match && (e.match.left?.payload?.field === "saddr"));
            const saddr = saddrExpr?.match?.right || "Anywhere";

            const daddrExpr = expressions.find((e: any) => e.match && (e.match.left?.payload?.field === "daddr"));
            const daddr = daddrExpr?.match?.right || "Anywhere";

            // Extract Interfaces
            const iifExpr = expressions.find((e: any) => e.match && (e.match.left?.meta?.key === "iifname"));
            const iif = iifExpr?.match?.right || "Any";

            const oifExpr = expressions.find((e: any) => e.match && (e.match.left?.meta?.key === "oifname"));
            const oif = oifExpr?.match?.right || "Any";

            // Extract Action
            let action = "unknown";
            if (expressions.some((e: any) => e.accept !== undefined)) action = "accept";
            else if (expressions.some((e: any) => e.drop !== undefined)) action = "drop";

            flatRules.push({
              handle: item.rule.handle,
              chain: item.rule.chain,
              table: item.rule.table,
              protocol,
              port,
              saddr,
              daddr,
              iif,
              oif,
              action,
              zone: item.rule.comment || "Default"
            });
          }
        });
      }
      setRules(flatRules);
    } catch (error) {
      console.error("Failed to fetch rules:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleServiceChange = (name: string) => {
    const srv = services.find(s => s.name === name);
    if (srv) {
      setNewRule({
        ...newRule,
        service_name: name,
        port: srv.port,
        protocol: srv.proto
      });
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch(`${API_BASE_URL}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newRule,
          port: newRule.port ? parseInt(newRule.port) : null
        })
      });
      if (res.ok) {
        setNewRule({
          chain: "input",
          protocol: "tcp",
          port: "",
          action: "accept",
          src_addr: "",
          dst_addr: "",
          iif: "",
          oif: "",
          zone: "Default",
          service_name: "custom"
        });
        fetchRules();
      }
    } catch (error) {
      console.error("Failed to add rule:", error);
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteRule = async (chain: string, handle: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/rules/${chain}/${handle}`, {
        method: "DELETE"
      });
      if (res.ok) fetchRules();
    } catch (error) {
      console.error("Failed to delete rule:", error);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle>Security Policy Configuration</CardTitle>
          <CardDescription>Create complex firewall rules with zones and interfaces.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddRule} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Zone Name</label>
              <Input placeholder="WAN, LAN, etc." value={newRule.zone} onChange={(e) => setNewRule({...newRule, zone: e.target.value})} />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Chain</label>
              <select className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={newRule.chain} onChange={(e) => setNewRule({...newRule, chain: e.target.value})}>
                <option value="input">Inbound (Input)</option>
                <option value="forward">Forward (NAT)</option>
                <option value="output">Outbound (Output)</option>
              </select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Source Interface</label>
              <Input placeholder="eth0, wlan0..." value={newRule.iif} onChange={(e) => setNewRule({...newRule, iif: e.target.value})} />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Source Address</label>
              <Input placeholder="Anywhere" value={newRule.src_addr} onChange={(e) => setNewRule({...newRule, src_addr: e.target.value})} />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Service / Port</label>
              <div className="flex gap-2">
                <select className="flex h-9 w-2/3 rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={newRule.service_name} onChange={(e) => handleServiceChange(e.target.value)}>
                  {services.map(s => <option key={s.name} value={s.name}>{s.label}</option>)}
                </select>
                <Input placeholder="Port" className="w-1/3" value={newRule.port} onChange={(e) => setNewRule({...newRule, port: e.target.value, service_name: "custom"})} />
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Protocol</label>
              <select className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm" value={newRule.protocol} onChange={(e) => setNewRule({...newRule, protocol: e.target.value})}>
                <option value="tcp">TCP</option>
                <option value="udp">UDP</option>
                <option value="any">Any</option>
              </select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Dest. Address</label>
              <Input placeholder="Anywhere" value={newRule.dst_addr} onChange={(e) => setNewRule({...newRule, dst_addr: e.target.value})} />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Action</label>
              <select className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm font-bold" value={newRule.action} onChange={(e) => setNewRule({...newRule, action: e.target.value})}>
                <option value="accept" className="text-green-600">ACCEPT</option>
                <option value="drop" className="text-red-600">DROP</option>
              </select>
            </div>
            <div className="md:col-span-4 flex justify-end">
              <Button type="submit" disabled={adding} className="w-48 gap-2">
                {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Commit Policy Rule
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Firewall Ruleset Table</CardTitle>
          <CardDescription>Managed policies in the 'rpi_fw' table.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs uppercase">
                  <th className="h-10 px-2 text-left font-medium">Zone</th>
                  <th className="h-10 px-2 text-left font-medium">Chain</th>
                  <th className="h-10 px-2 text-left font-medium">Interface</th>
                  <th className="h-10 px-2 text-left font-medium">Source / Dest</th>
                  <th className="h-10 px-2 text-left font-medium">Service</th>
                  <th className="h-10 px-2 text-left font-medium">Action</th>
                  <th className="h-10 px-2 text-right font-medium">Delete</th>
                </tr>
              </thead>
              <tbody>
                {rules.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="h-24 text-center align-middle">
                      {loading ? "Loading active policies..." : "No policies found."}
                    </td>
                  </tr>
                ) : (
                  rules.map((rule) => (
                    <tr key={rule.handle} className="border-b transition-colors hover:bg-muted/50">
                      <td className="p-2 font-bold text-primary">{rule.zone}</td>
                      <td className="p-2 capitalize">{rule.chain}</td>
                      <td className="p-2 text-xs">
                        {rule.iif !== "Any" && <div>IN: {rule.iif}</div>}
                        {rule.oif !== "Any" && <div>OUT: {rule.oif}</div>}
                        {rule.iif === "Any" && rule.oif === "Any" && "Global"}
                      </td>
                      <td className="p-2 text-xs">
                        <div>SRC: {rule.saddr}</div>
                        <div>DST: {rule.daddr}</div>
                      </td>
                      <td className="p-2 font-mono uppercase text-xs">
                        {rule.protocol} {rule.port !== "any" ? `:${rule.port}` : ""}
                      </td>
                      <td className="p-2">
                        <span className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          rule.action === "accept" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100" : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100"
                        )}>
                          {rule.action}
                        </span>
                      </td>
                      <td className="p-2 text-right">
                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteRule(rule.chain, rule.handle)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};