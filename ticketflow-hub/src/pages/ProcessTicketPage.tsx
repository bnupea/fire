import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { processTicket, fetchTickets } from "@/lib/api";
import { Loader2, CheckCircle2, AlertCircle, AlertTriangle, PlayCircle } from "lucide-react";
import type { Ticket } from "@/types/fire";

export default function ProcessTicketPage() {
  const [selectedId, setSelectedId] = useState<string>("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: allTickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: () => fetchTickets(0, 500),
  });

  const tickets = allTickets.filter((t: Ticket) => !t.assigned_manager_id);
  const selected = tickets.find((t: Ticket) => (t.id || t.client_guid) === selectedId) as Ticket | undefined;

  const handleProcess = async () => {
    if (!selected) return;
    setConfirmOpen(false);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await processTicket({
        client_guid: selected.id || selected.client_guid,
        description: selected.description,
        segment: selected.segment || "Mass",
        country: selected.country,
        region: selected.region,
        city: selected.city,
        street: selected.street,
        house: selected.house || selected.building,
      });
      setResult(res);
    } catch (err: any) {
      setError(err.message || "Ошибка обработки");
    } finally {
      setLoading(false);
    }
  };

  const openConfirm = () => {
    if (selectedId) setConfirmOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Обработка обращения</h1>
        <p className="text-sm text-muted-foreground">
          Выберите обращение из списка, подтвердите действие — результат сохранится
        </p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <PlayCircle className="h-4 w-4 text-primary" />
            Выбор обращения
          </CardTitle>
          <CardDescription>Сначала импортируйте обращения в разделе Импорт CSV</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-foreground">Обращение</Label>
            <Select value={selectedId} onValueChange={(v) => { setSelectedId(v); setResult(null); setError(null); }}>
              <SelectTrigger className="bg-secondary border-border text-foreground">
                <SelectValue placeholder="Выберите обращение..." />
              </SelectTrigger>
              <SelectContent>
                {ticketsLoading ? (
                  <SelectItem value="_loading" disabled>Загрузка...</SelectItem>
                ) : tickets.length === 0 ? (
                  <SelectItem value="_empty" disabled>Нет обращений</SelectItem>
                ) : (
                  (tickets as Ticket[]).map((t) => {
                    const id = t.id || t.client_guid || "";
                    const label = id.slice(0, 8) + "… " + (t.segment || "") + " — " + (t.description?.slice(0, 40) || "").replace(/\n/g, " ") + "…";
                    return (
                      <SelectItem key={id} value={id}>
                        {label}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </div>

          {selected && (
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
              <p className="font-medium text-foreground mb-1">
                {(selected.id || selected.client_guid)?.slice(0, 8)}… · {selected.segment}
              </p>
              <p className="text-muted-foreground line-clamp-3">{selected.description}</p>
              {selected.address_display && (
                <p className="text-muted-foreground mt-1 text-xs">{selected.address_display}</p>
              )}
            </div>
          )}

          <Button
            onClick={openConfirm}
            disabled={!selectedId || loading || tickets.length === 0}
            className="w-full sm:w-auto"
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Обработать выбранное
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Подтверждение</AlertDialogTitle>
            <AlertDialogDescription>
              Запустить AI-анализ и распределение по менеджеру для выбранного обращения? Результат будет сохранён.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleProcess}>Обработать</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(result || error) && (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Результат</CardTitle>
            <CardDescription>AI-анализ и назначение менеджера</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}
            {result && (
              <div className="space-y-3">
                {result.warning ? (
                  <div className="flex items-center gap-2 text-warning">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">Обращение проанализировано, но менеджер не назначен</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="font-medium">Обращение обработано, результат сохранён</span>
                  </div>
                )}
                {result.warning && (
                  <div className="flex items-center gap-2 rounded-md bg-warning/10 p-3 text-sm text-warning">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {result.warning}
                  </div>
                )}
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
                  {result.assigned_manager_name && (
                    <p><span className="text-muted-foreground">Назначен:</span> {result.assigned_manager_name}</p>
                  )}
                  {result.assigned_office && (
                    <p><span className="text-muted-foreground">Офис:</span> {result.assigned_office}</p>
                  )}
                  {!result.assigned_manager_name && !result.warning && (
                    <p className="text-muted-foreground">Менеджер не назначен</p>
                  )}
                  {result.analysis && (
                    <>
                      <p><span className="text-muted-foreground">Тип:</span> {result.analysis.ticket_type}</p>
                      <p><span className="text-muted-foreground">Приоритет:</span> {result.analysis.priority}</p>
                      {result.analysis.summary && (
                        <p className="mt-2 text-muted-foreground">{result.analysis.summary}</p>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
