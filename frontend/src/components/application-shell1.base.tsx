"use client";

import {
  ArrowRightLeft,
  Ban,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  FileText,
  Globe,
  Globe2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
  Activity,
  Shield,
  Plus,
  Trash2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import * as React from "react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RulesContent } from "./RulesContent";

const API_BASE_URL = "http://localhost:8000";

// Base nav item
type NavItem = {
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  href: string;
  isActive?: boolean;
  id: string; // Unique ID for navigation
  children?: NavItem[];
};

type NavGroup = {
  title: string;
  items: NavItem[];
  defaultOpen?: boolean;
};

type UserData = {
  name: string;
  email: string;
  avatar: string;
};

type SidebarData = {
  logo: {
    src: string;
    alt: string;
    title: string;
    description: string;
  };
  navGroups: NavGroup[];
  footerGroup: NavGroup;
  user?: UserData;
};

const sidebarData: SidebarData = {
  logo: {
    src: "https://lucide.dev/logo.svg",
    alt: "Rpi-Firewall-OS",
    title: "Rpi-Firewall-OS",
    description: "Secure & Fast",
  },
  navGroups: [
    {
      title: "Monitoring",
      defaultOpen: true,
      items: [
        {
          label: "Dashboard",
          icon: LayoutDashboard,
          href: "#",
          id: "dashboard",
        },
        { label: "Real-time Traffic", icon: Globe2, href: "#", id: "traffic" },
        { label: "Connection Logs", icon: ClipboardList, href: "#", id: "logs" },
      ],
    },
    {
      title: "Security Rules",
      defaultOpen: true,
      items: [
        { label: "Inbound Rules", icon: ShieldCheck, href: "#", id: "rules" },
        { label: "Outbound Rules", icon: ShieldAlert, href: "#", id: "outbound" },
        { label: "Port Forwarding", icon: ArrowRightLeft, href: "#", id: "nat" },
      ],
    },
    {
      title: "Advanced",
      defaultOpen: false,
      items: [
        { label: "Geo-Blocking", icon: Globe, href: "#", id: "geo" },
        { label: "Intrusion Detection", icon: Zap, href: "#", id: "ids" },
        { label: "Blacklist (IP)", icon: Ban, href: "#", id: "blacklist" },
      ],
    },
  ],
  footerGroup: {
    title: "Support",
    items: [
      { label: "Documentation", icon: FileText, href: "#", id: "docs" },
      { label: "Help Center", icon: HelpCircle, href: "#", id: "help" },
    ],
  },
  user: {
    name: "Admin",
    email: "admin@rpi-firewall.local",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin",
  },
};

const SidebarLogo = ({ logo }: { logo: SidebarData["logo"] }) => {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg">
          <div className="flex aspect-square size-8 items-center justify-center rounded-sm bg-primary">
            <img
              src={logo.src}
              alt={logo.alt}
              className="size-6 text-primary-foreground invert dark:invert-0"
            />
          </div>
          <div className="flex flex-col gap-0.5 leading-none">
            <span className="font-medium">{logo.title}</span>
            <span className="text-xs text-muted-foreground">
              {logo.description}
            </span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

const NavUser = ({ user }: { user: UserData }) => {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="w-full data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8 rounded-lg">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-lg">
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side="bottom"
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="size-8 rounded-lg">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="mr-2 size-4" />
              Account
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <LogOut className="mr-2 size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

const DashboardContent = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [status, setStatus] = useState<any>({ active: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsRes, statusRes] = await Promise.all([
          fetch(`${API_BASE_URL}/logs`),
          fetch(`${API_BASE_URL}/status`)
        ]);
        const logsData = await logsRes.json();
        const statusData = await statusRes.json();
        setLogs(logsData);
        setStatus(statusData);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <Activity className={cn("size-4", status.active ? "text-green-500" : "text-red-500")} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{status.active ? "Protected" : "Inactive"}</div>
            <p className="text-xs text-muted-foreground">Firewall engine is {status.active ? "active" : "offline"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked Attempts</CardTitle>
            <Ban className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{logs.length}</div>
            <p className="text-xs text-muted-foreground">In the last 50 logs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Rules</CardTitle>
            <Shield className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">Total rules defined</p>
          </CardContent>
        </Card>
      </div>

      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Security Logs</CardTitle>
          <CardDescription>Real-time traffic blocked by firewall policies.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead>
                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground">Time</th>
                  <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground">Source IP</th>
                  <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground">Port</th>
                  <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground">Proto</th>
                  <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground">Action</th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="h-24 text-center align-middle">
                      {loading ? "Loading..." : "No recent activity found."}
                    </td>
                  </tr>
                ) : (
                  logs.map((log, idx) => (
                    <tr key={idx} className="border-b transition-colors hover:bg-muted/50">
                      <td className="p-2 align-middle">{log.timestamp}</td>
                      <td className="p-2 align-middle font-mono">{log.src}</td>
                      <td className="p-2 align-middle">{log.dpt}</td>
                      <td className="p-2 align-middle">{log.proto}</td>
                      <td className="p-2 align-middle">
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100">
                          Blocked
                        </span>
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

export function ApplicationShell1({ className }: { className?: string }) {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <SidebarProvider className={cn(className)}>
      <Sidebar>
        <SidebarHeader><SidebarLogo logo={sidebarData.logo} /></SidebarHeader>
        <SidebarContent>
          {sidebarData.navGroups.map((group) => (
            <SidebarGroup key={group.title}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton 
                        isActive={activeTab === item.id}
                        onClick={() => setActiveTab(item.id)}
                      >
                        <div className="flex items-center gap-2">
                          <item.icon className="size-4" />
                          <span>{item.label}</span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          {sidebarData.user && <NavUser user={sidebarData.user} />}
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="#">Overview</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage className="capitalize">{activeTab}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        
        {activeTab === "dashboard" && <DashboardContent />}
        {activeTab === "rules" && <RulesContent />}
        {activeTab !== "dashboard" && activeTab !== "rules" && (
          <div className="flex flex-1 items-center justify-center p-4">
            <div className="text-center">
              <AlertTriangle className="mx-auto size-12 text-muted-foreground mb-4" />
              <h2 className="text-xl font-bold">Page Under Construction</h2>
              <p className="text-muted-foreground">The '{activeTab}' feature is coming soon.</p>
              <Button className="mt-4" onClick={() => setActiveTab("dashboard")}>Back to Dashboard</Button>
            </div>
          </div>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
