"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldAlert, Trash2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { RoleBadge } from "@/components/status";
import { Button, Card, Field, Input, PageHeader, Select } from "@/components/ui";
import { can, roleInfo } from "@/lib/permissions";
import { useCurrentUser, useStore } from "@/lib/store";
import { roles, type Role } from "@/lib/types";

export default function TeamPage() {
  const me = useCurrentUser();
  const team = useStore((s) => s.team);
  const { addMember, setMemberRole, removeMember } = useStore();
  const canManage = can(me?.role, "team:manage");
  const adminCount = team.filter((m) => m.role === "admin").length;

  if (!can(me?.role, "team:view")) {
    return (
      <Card className="flex flex-col items-center p-12 text-center">
        <ShieldAlert className="size-10 text-amber-500" />
        <h1 className="mt-4 text-lg font-semibold">You don’t have access to this page</h1>
        <p className="mt-1 text-sm text-slate-500">Team settings are available to admins and managers.</p>
      </Card>
    );
  }

  return (
    <>
      <PageHeader title="Team" description={canManage ? "Invite people and control what they can do." : "Only admins can change roles."} />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {team.map((m) => {
              const isMe = m.id === me?.id;
              const lastAdmin = m.role === "admin" && adminCount === 1;
              return (
                <li key={m.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold dark:bg-slate-800">
                      {m.name.split(" ").map((p) => p[0]).join("")}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">
                        {m.name} {isMe && <span className="text-xs font-normal text-slate-500">(you)</span>}
                      </p>
                      <p className="truncate text-sm text-slate-500">{m.email}</p>
                    </div>
                  </div>
                  {canManage && !isMe ? (
                    <div className="flex items-center gap-2">
                      <Select
                        value={m.role}
                        aria-label={`Role for ${m.name}`}
                        className="w-36"
                        disabled={lastAdmin}
                        onChange={(e) => {
                          setMemberRole(m.id, e.target.value as Role);
                          toast.success(`${m.name} is now ${e.target.value}`);
                        }}
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {roleInfo[r].label}
                          </option>
                        ))}
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${m.name}`}
                        className="hover:text-red-600"
                        disabled={lastAdmin}
                        onClick={() => {
                          removeMember(m.id);
                          toast.success(`${m.name} removed from the team`);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <RoleBadge role={m.role} />
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6">
          {canManage && <InviteForm existing={team.map((m) => m.email)} onInvite={(v) => {
            addMember(v);
            toast.success(`${v.name} added as ${v.role}`);
          }} />}
          <Card className="p-5">
            <h2 className="font-semibold">Roles</h2>
            <dl className="mt-3 space-y-3 text-sm">
              {roles.map((r) => (
                <div key={r}>
                  <dt>
                    <RoleBadge role={r} />
                  </dt>
                  <dd className="mt-1 text-slate-500 dark:text-slate-400">{roleInfo[r].description}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}

function InviteForm({ existing, onInvite }: { existing: string[]; onInvite: (v: { name: string; email: string; role: Role }) => void }) {
  const schema = z.object({
    name: z.string().trim().min(2, "Enter a name"),
    email: z
      .email("Enter a valid email")
      .transform((v) => v.toLowerCase())
      .refine((v) => !existing.includes(v), "This person is already on the team"),
    role: z.enum(roles),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", role: "viewer" } });

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <UserPlus className="size-4" /> Invite member
      </h2>
      <form
        noValidate
        onSubmit={handleSubmit((v) => {
          onInvite(v);
          reset();
        })}
        className="mt-4 space-y-3"
      >
        <Field label="Name" htmlFor="inv-name" error={errors.name?.message}>
          <Input id="inv-name" invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label="Email" htmlFor="inv-email" error={errors.email?.message}>
          <Input id="inv-email" type="email" invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Role" htmlFor="inv-role">
          <Select id="inv-role" {...register("role")}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {roleInfo[r].label}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" className="w-full">
          Send invite
        </Button>
      </form>
    </Card>
  );
}
