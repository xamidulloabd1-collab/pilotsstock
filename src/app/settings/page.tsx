"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { useAppStore } from "@/store/app";
import { demoService } from "@/lib/services/demo";
import { stockLedgerService } from "@/lib/services/ledger";

export default function SettingsPage() {
  const { language, setLanguage, theme, setTheme, onboardingDone, setOnboardingDone } = useAppStore();
  const [reconcileResult, setReconcileResult] = useState<string>("");

  useEffect(() => {
    (async () => {
      const r = await stockLedgerService.reconcile();
      setReconcileResult(r.ok ? "✓ Ledger and balances are consistent" : `Issues: ${r.issues.join("; ")}`);
    })();
  }, []);

  const resetDemo = async () => {
    if (!confirm("Reset all data and re-seed demo?")) return;
    await demoService.seed();
    alert("Demo data regenerated");
    window.location.reload();
  };

  const clearAll = async () => {
    if (!confirm("Delete ALL data? This cannot be undone.")) return;
    await demoService.reset();
    setOnboardingDone(false);
    window.location.href = "/";
  };

  return (
    <AppShell>
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-2xl font-bold">Settings</h1>

        <Card>
          <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Language</label>
              <Select value={language} onChange={(e) => setLanguage(e.target.value as any)} className="w-40">
                <option value="uz">O'zbek</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Theme</label>
              <Select value={theme} onChange={(e) => setTheme(e.target.value as any)} className="w-40">
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Consistency Check</CardTitle></CardHeader>
          <CardBody>
            <p className="text-sm">{reconcileResult || "Checking..."}</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Demo Data</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            <p className="text-sm text-graphite-500">All demo records are labeled and safe to reset.</p>
            <div className="flex gap-2">
              <Button onClick={resetDemo}>Regenerate Demo Data</Button>
              <Button variant="danger" onClick={clearAll}>Delete All Data</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
