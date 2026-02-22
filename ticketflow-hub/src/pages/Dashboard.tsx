import { useQuery } from "@tanstack/react-query";
import { Flame, Ticket, Users, Building2, TrendingUp, Sun } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchDashboardStats, fetchMorningBriefing } from "@/lib/api";

const statsConfig = [
  { key: "tickets", label: "Обращения", icon: Ticket, accent: "text-primary" },
  { key: "managers", label: "Менеджеры", icon: Users, accent: "text-info" },
  { key: "units", label: "Офисы", icon: Building2, accent: "text-success" },
  { key: "distributed", label: "Распределено", icon: TrendingUp, accent: "text-warning" },
];

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
  });
  const { data: briefing, isLoading: briefingLoading } = useQuery({
    queryKey: ["morning-briefing"],
    queryFn: fetchMorningBriefing,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg fire-gradient">
          <Flame className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Панель управления</h1>
          <p className="text-sm text-muted-foreground">Система распределения обращений F.I.R.E.</p>
        </div>
      </div>

      {briefing?.briefing && (
        <Card className="border-border bg-card/80 backdrop-blur glass-panel">
          <CardHeader className="flex flex-row items-center gap-2 pb-2">
            <Sun className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-medium text-foreground">Утренняя сводка</CardTitle>
          </CardHeader>
          <CardContent>
            {briefingLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : (
              <p className="text-sm text-muted-foreground leading-relaxed">{briefing.briefing}</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsConfig.map(({ key, label, icon: Icon, accent }) => (
          <Card key={key} className="border-border bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className={`h-4 w-4 ${accent}`} />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                <div className="text-3xl font-bold font-mono text-foreground">
                  {stats?.[key as keyof typeof stats] ?? "—"}
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {stats ? "Данные из БД" : "Импортируйте CSV для начала"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">Начало работы</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>1. Перейдите в <span className="text-primary font-medium">Импорт CSV</span> и загрузите файлы офисов, менеджеров и обращений.</p>
          <p>2. Система проанализирует обращения с помощью ИИ (тип, тональность, приоритет, язык, summary).</p>
          <p>3. Обращения будут автоматически распределены по менеджерам с учётом бизнес-правил.</p>
          <p>4. Результаты доступны в разделе <span className="text-primary font-medium">Обращения</span>.</p>
        </CardContent>
      </Card>
    </div>
  );
}
