/**
 * « Ajouter une personne » : chercher un compte existant (téléphone ou nom, liste admin des comptes) ou en créer un
 * (flux « Nouveau compte » de Comptes & rôles), puis choisir le rôle (ou en créer un sur mesure sans quitter la
 * fenêtre : il est présélectionné une fois créé), le périmètre et la date de fin.
 */
import React, { useEffect, useState } from "react";
import { Plus, Search, UserPlus } from "lucide-react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import { equipeApi } from "@/services/api/endpoints/equipe";
import type { AdminUserDTO } from "@/services/api/contract/domains/admin";
import { delegationGrantSchema, type TeamResourceDTO, type TeamRoleDTO } from "@/services/api/contract/domains/equipe";
import { Button, Dialog, Input, Notice, Select } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { ROLE_LABELS } from "../../../types";
import { DelegationFields, scopeOf, type DelegationDraft } from "./DelegationFields";
import { endOfDay } from "./labels";
import { RoleEditorDialog, type RoleEditorMode } from "./RoleEditorDialog";

interface AddMemberDialogProps {
  open: boolean;
  /** Compte tout juste créé (présélectionné). */
  initialUser: AdminUserDTO | null;
  roles: TeamRoleDTO[];
  /** Catalogue des ressources, pour créer un rôle sur mesure. */
  resources: TeamResourceDTO[];
  /** Recharge la liste des rôles après une création. */
  onRoleCreated: () => Promise<void>;
  onClose: () => void;
  onCreateAccount: () => void;
  onGranted: (message: string) => void;
}

const EMPTY: DelegationDraft = { scopeType: "ALL", region: "", endDay: "" };
/** Constante : un nouvel objet à chaque rendu remettrait le formulaire du rôle à zéro. */
const CREATE_ROLE: RoleEditorMode = { kind: "create" };

export const AddMemberDialog: React.FC<AddMemberDialogProps> = (props) => {
  const { open, initialUser, roles, resources, onRoleCreated, onClose, onCreateAccount, onGranted } = props;
  const [creatingRole, setCreatingRole] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<AdminUserDTO[]>([]);
  const [user, setUser] = useState<AdminUserDTO | null>(null);
  const [roleId, setRoleId] = useState("");
  const [draft, setDraft] = useState<DelegationDraft>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUser(initialUser);
    setQ("");
    setFound([]);
    setRoleId("");
    setDraft(EMPTY);
    setErrors({});
    setError("");
  }, [open, initialUser]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminApi.listUsers({ q: q.trim() });
    setFound(res.ok && res.data ? res.data.users.filter((u) => !u.anonymizedAt).slice(0, 6) : []);
    if (!res.ok) setError(res.error || "Recherche impossible.");
  };

  const role = roles.find((r) => r.id === roleId);
  const grant = async () => {
    setError("");
    const body = { userId: user?.id ?? "", roleId, scope: scopeOf(draft), endsAt: endOfDay(draft.endDay) };
    const checked = validate(delegationGrantSchema, body);
    if (!checked.ok) return setErrors(checked.errors);
    setBusy(true);
    const res = await equipeApi.grant(body);
    setBusy(false);
    if (!res.ok) {
      setErrors(fieldErrorsOf(res) ?? {});
      return setError(res.error || "Rôle non attribué.");
    }
    onGranted(`${user?.fullName} a reçu le rôle « ${role?.name} ».`);
    onClose();
  };

  return (
    <>
      <Dialog
        open={open && !creatingRole}
        onClose={onClose}
        size="lg"
        title="Ajouter une personne à l'équipe"
        description="La personne garde son compte et son espace ; elle verra en plus l'espace « Équipe »."
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Annuler
            </Button>
            <Button onClick={grant} loading={busy} disabled={!user || !roleId}>
              Attribuer le rôle
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {error && <Notice tone="error">{error}</Notice>}
          <section aria-labelledby="team-add-who" className="space-y-3">
            <h3 id="team-add-who" className="text-[14px] font-semibold text-navy-900">
              1. La personne
            </h3>
            {user ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-300 bg-gold-50 p-3">
                <span className="text-[14px] text-navy-900">
                  <strong>{user.fullName}</strong> · {user.phone} · {ROLE_LABELS[user.role] ?? user.role}
                </span>
                <Button size="sm" variant="ghost" onClick={() => setUser(null)}>
                  Changer
                </Button>
              </div>
            ) : (
              <>
                <form onSubmit={search} className="flex flex-wrap items-end gap-2">
                  <Input
                    className="min-w-[14rem] flex-1"
                    label="Téléphone ou nom"
                    placeholder="77 123 45 67"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                  <Button type="submit" variant="outline" icon={<Search className="h-4 w-4" />}>
                    Chercher
                  </Button>
                  <Button variant="soft" icon={<UserPlus className="h-4 w-4" />} onClick={onCreateAccount}>
                    Créer un compte
                  </Button>
                </form>
                {found.length > 0 && (
                  <ul
                    className="divide-y divide-ink-100 rounded-2xl border border-ink-100"
                    aria-label="Comptes trouvés"
                  >
                    {found.map((u) => (
                      <li key={u.id} className="flex items-center justify-between gap-2 px-3 py-2 text-[13.5px]">
                        <span>
                          <strong className="text-navy-900">{u.fullName}</strong> · {u.phone} ·{" "}
                          {ROLE_LABELS[u.role] ?? u.role}
                        </span>
                        {u.role === "ADMIN" ? (
                          <span className="text-[12px] text-ink-500">Administrateur : a déjà tous les droits</span>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => setUser(u)}>
                            Choisir
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
          <section aria-labelledby="team-add-role" className="space-y-3">
            <h3 id="team-add-role" className="text-[14px] font-semibold text-navy-900">
              2. Le rôle
            </h3>
            <Select
              name="roleId"
              label="Rôle d'équipe"
              required
              placeholder="Choisir un rôle…"
              value={roleId}
              error={errors.roleId}
              options={roles.filter((r) => r.status === "ACTIF").map((r) => ({ value: r.id, label: r.name }))}
              onChange={(e) => {
                setRoleId(e.target.value);
                setDraft(EMPTY);
              }}
            />
            <Button size="sm" variant="ghost" icon={<Plus className="h-4 w-4" />} onClick={() => setCreatingRole(true)}>
              Créer un rôle personnalisé
            </Button>
            <DelegationFields draft={draft} onChange={setDraft} permissions={role?.permissions ?? []} errors={errors} />
          </section>
        </div>
      </Dialog>
      <RoleEditorDialog
        mode={open && creatingRole ? CREATE_ROLE : null}
        resources={resources}
        onClose={() => setCreatingRole(false)}
        onSaved={async (_message, created) => {
          await onRoleCreated();
          if (created) {
            setRoleId(created.id);
            setDraft(EMPTY);
          }
        }}
      />
    </>
  );
};
