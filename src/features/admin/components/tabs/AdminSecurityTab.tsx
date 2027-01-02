import React from "react";
import { ShieldCheck } from "lucide-react";
import { useSession } from "@/shared/shell/session";
import { ConfirmationPinForm } from "@/shared/components/ConfirmationPinForm";
import { Card } from "@/shared/ui";
import { SecurityFirewallPanel } from "../SecurityFirewallPanel";
import { UserSecurityTab } from "@/features/auth";
import { type AdminDashboardProps } from "../../types";

export const AdminSecurityTab: React.FC<AdminDashboardProps> = () => {
  const session = useSession();
  return (
    <div className="space-y-6">
      <UserSecurityTab user={{ fullName: session.user.fullName, phone: session.user.phone }} />
      {session.role === "ADMIN" && !session.readOnly && <ConfirmationPinForm />}
      <Card>
        <div className="mb-3 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-navy-700" />
          <h3 className="font-bold text-navy-900">Sécurité de la plateforme</h3>
        </div>
        <SecurityFirewallPanel />
      </Card>
    </div>
  );
};
