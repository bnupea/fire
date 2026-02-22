import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building2 } from "lucide-react";
import { fetchBusinessUnits } from "@/lib/api";
import type { BusinessUnit } from "@/types/fire";

export default function BusinessUnitsPage() {
  const { data: units = [], isLoading } = useQuery({
    queryKey: ["business-units"],
    queryFn: fetchBusinessUnits,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Офисы</h1>
        <p className="text-sm text-muted-foreground">Business Units — загружаются из CSV (data/business_units.csv или импорт)</p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Building2 className="h-4 w-4 text-success" />
            Все офисы
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Название</TableHead>
                <TableHead className="text-muted-foreground">Адрес</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground py-8">
                    Загрузка…
                  </TableCell>
                </TableRow>
              ) : (units as BusinessUnit[]).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground py-8">
                    Нет данных. Импортируйте CSV офисов в разделе Импорт или перезапустите бэкенд (при пустой БД офисы подгружаются из data/business_units.csv).
                  </TableCell>
                </TableRow>
              ) : (
                (units as BusinessUnit[]).map((u) => (
                  <TableRow key={u.id ?? u.name} className="border-border">
                    <TableCell className="font-medium text-foreground">{u.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.address ?? "—"}</TableCell>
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
