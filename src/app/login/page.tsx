"use client";

import { ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/components/providers";
import { Logo } from "@/components/shell";
import { RoleBadge } from "@/components/status";
import { Card, Skeleton } from "@/components/ui";
import { roleInfo } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import { roles } from "@/lib/types";

export default function LoginPage() {
  const hydrated = useHydrated();
  const team = useStore((s) => s.team);
  const signIn = useStore((s) => s.signIn);
  const router = useRouter();

  // One demo account per role (first team member that has it)
  const accounts = roles.map((role) => ({ role, member: team.find((m) => m.role === role) }));

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="mb-8 text-center">
          <div className="inline-flex">
            <Logo />
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">Sign in to the admin panel</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This is a demo — pick a role to see how permissions change what you can do.
          </p>
        </div>

        <div className="space-y-3">
          {!hydrated
            ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-24" />)
            : accounts.map(({ role, member }) => (
                <Card key={role} className="transition hover:border-brand-400 hover:shadow-md dark:hover:border-brand-500">
                  <button
                    type="button"
                    disabled={!member}
                    onClick={() => {
                      if (!member) return;
                      signIn(member.id);
                      router.push("/dashboard");
                    }}
                    className="group flex w-full items-center gap-4 rounded-xl p-5 text-left disabled:opacity-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{roleInfo[role].label}</span>
                        <RoleBadge role={role} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{roleInfo[role].description}</p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                        <Check className="size-3.5" /> {member ? `Signs in as ${member.name}` : "No team member has this role"}
                      </p>
                    </div>
                    <ArrowRight className="size-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-600" />
                  </button>
                </Card>
              ))}
        </div>
        <p className="mt-8 text-center text-xs text-slate-400">Brindle is a fictional store. No real data or payments.</p>
      </div>
    </main>
  );
}
