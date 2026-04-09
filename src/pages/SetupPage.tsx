import { useMemo, useState } from "react";
import { ClipboardCopy, Database, KeyRound, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAppData } from "@/hooks/useAppData";
import { isSupabaseConfigured } from "@/lib/supabase";

const envExample = `VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`;

const sqlSummary = `Schema includes:
- profiles
- motorcycles
- service_components
- service_logs
- service_log_components
- odometer_records
- fuel_logs

It also includes:
- trigger to create profiles from auth.users
- trigger to auto-seed default service components
- indexes for user/date lookups
- Row Level Security per user
- expanded service templates for bensin matic, bensin manual, and listrik`;

export const SetupPage = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { motorcycles } = useAppData();

  const statusText = useMemo(
    () =>
      isSupabaseConfigured
        ? "Supabase environment variables detected."
        : "Supabase environment variables are not set. The app is using local demo mode.",
    [],
  );

  const copyText = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 1500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Setup"
        description="Use this page to wire the motor service app to Supabase safely, without guessing table names or auth behavior."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-brand-100 p-3 text-brand-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-stone-950">Connection status</p>
              <p className="text-sm text-stone-600">{statusText}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-accent-100 p-3 text-accent-700">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-stone-950">Anonymous auth</p>
              <p className="text-sm text-stone-600">The app is prepared to bootstrap anonymous riders first.</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-stone-950">RLS ready</p>
              <p className="text-sm text-stone-600">Each user only reads and writes their own motorcycles and logs.</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
        <Card>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-950">Environment variables</h2>
              <p className="mt-1 text-sm text-stone-600">Add these locally in `.env` and again in Vercel project settings.</p>
            </div>
            <Button variant="secondary" onClick={() => void copyText(envExample, "env")}>
              <ClipboardCopy className="mr-2 h-4 w-4" />
              {copiedKey === "env" ? "Copied" : "Copy"}
            </Button>
          </div>
          <pre className="mt-4 overflow-auto rounded-3xl bg-stone-950 p-4 text-sm text-stone-100">
            <code>{envExample}</code>
          </pre>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-950">Schema checklist</h2>
              <p className="mt-1 text-sm text-stone-600">Run the SQL from `supabase/schema.sql` in the Supabase SQL editor.</p>
            </div>
            <Button variant="secondary" onClick={() => void copyText(sqlSummary, "sql")}>
              <ClipboardCopy className="mr-2 h-4 w-4" />
              {copiedKey === "sql" ? "Copied" : "Copy"}
            </Button>
          </div>
          <pre className="mt-4 overflow-auto rounded-3xl bg-stone-950 p-4 text-sm text-stone-100">
            <code>{sqlSummary}</code>
          </pre>
        </Card>
      </div>

      {motorcycles.length === 0 ? (
        <EmptyState
          title="No motorcycles yet"
          description="After applying the schema and env vars, create your first motorcycle to seed default service components automatically."
        />
      ) : null}

      <Card>
        <h2 className="text-lg font-semibold text-stone-950">Safe recovery order</h2>
        <div className="mt-4 space-y-3 text-sm text-stone-600">
          <p>1. Apply `supabase/schema.sql` to the correct Supabase project.</p>
          <p>Optional: apply `supabase/migrations/20260410_add_fuel_logs_and_expand_service_templates.sql` to upgrade an existing database safely.</p>
          <p>2. Enable anonymous sign-in in Supabase Auth.</p>
          <p>3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.</p>
          <p>4. Run `npm run dev` locally and confirm the motorcycle list, dashboard, service log, fuel log, and odometer pages load.</p>
          <p>5. Deploy to Vercel using the same env vars once local verification is stable.</p>
        </div>
      </Card>
    </div>
  );
};
