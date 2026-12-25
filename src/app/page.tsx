"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { demoService } from "@/lib/services/demo";
import { useAppStore } from "@/store/app";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  const router = useRouter();
  const { onboardingDone, setOnboardingDone } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    (async () => {
      const h = await demoService.hasData();
      setHasData(h);
      setLoading(false);
    })();
  }, []);

  const generate = async () => {
    setLoading(true);
    await demoService.seed();
    setOnboardingDone(true);
    router.push("/overview");
  };

  const skip = () => {
    setOnboardingDone(true);
    router.push("/overview");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-graphite-500">Loading StockPilot...</div>;

  if (hasData || onboardingDone) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold">StockPilot</h1>
          <p className="text-graphite-500">Know your stock. Control every movement.</p>
          <Button onClick={() => router.push("/overview")}>Open Operations Overview</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 grid-pattern">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-forest-700 text-white text-xl font-bold">SP</div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome to StockPilot</h1>
          <p className="mt-2 text-graphite-500">Industrial Logistics Intelligence — multi-warehouse inventory management.</p>
        </div>
        <Card>
          <CardHeader><CardTitle>Get started</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            <p className="text-sm text-graphite-600 dark:text-graphite-300">
              Choose how to begin. You can reset demo data any time in Settings.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={generate}>Generate Demo Data</Button>
              <Button variant="outline" onClick={skip}>Start Empty</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
