"use client";

import {
  Bell,
  Bot,
  Code2,
  Database,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Mail,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Tag,
  Trophy,
  User,
} from "lucide-react";

export function ScopeIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon?: string | null;
  className?: string;
}) {
  switch (icon) {
    case "user":
      return <User className={className} />;
    case "mail":
      return <Mail className={className} />;
    case "refresh-cw":
      return <RefreshCw className={className} />;
    case "server":
      return <Server className={className} />;
    case "key-round":
      return <KeyRound className={className} />;
    case "tag":
      return <Tag className={className} />;
    case "globe":
      return <Globe className={className} />;
    case "lock":
      return <Lock className={className} />;
    case "bot":
      return <Bot className={className} />;
    case "trophy":
      return <Trophy className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "database":
      return <Database className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "bell":
      return <Bell className={className} />;
    case "layers":
      return <Layers className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}
