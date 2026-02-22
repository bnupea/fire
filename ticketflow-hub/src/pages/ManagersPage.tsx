import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users } from "lucide-react";
import { fetchManagers } from "@/lib/api";
import type { Manager } from "@/types/fire";

export default function ManagersPage() {
  const { data: managers = [], isLoading } = useQuery({
    queryKey: ["managers"],
    queryFn: fetchManagers,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Менеджеры</h1>
        <p className="text-sm text-muted-foreground">Список менеджеров из CSV и их текущая нагрузка</p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Users className="h-4 w-4 text-info" />
            Все менеджеры
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">ФИО</TableHead>
                <TableHead className="text-muted-foreground">Должность</TableHead>
                <TableHead className="text-muted-foreground">Навыки</TableHead>
                <TableHead className="text-muted-foreground">Офис</TableHead>
                <TableHead className="text-muted-foreground">Нагрузка</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Загрузка…
                  </TableCell>
                </TableRow>
              ) : managers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Нет данных. Импортируйте CSV менеджеров в разделе Импорт.
                  </TableCell>
                </TableRow>
              ) : (
                (managers as Manager[]).map((m) => (
                  <TableRow key={m.id ?? m.full_name} className="border-border">
                    <TableCell className="font-medium text-foreground">{m.full_name}</TableCell>
                    <TableCell className="text-sm text-foreground">{m.position}</TableCell>
                    <TableCell className="space-x-1">
                      {(m.skills ?? []).map((s) => (
                        <Badge key={s} variant="outline" className="border-primary/30 text-primary text-xs">{s}</Badge>
                      ))}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{m.business_unit ?? "—"}</TableCell>
                    <TableCell className="font-mono text-foreground">{m.current_load ?? 0}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
