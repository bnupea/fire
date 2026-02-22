import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Copy, Flame, Ticket as TicketIcon } from "lucide-react";
import type { Ticket } from "@/types/fire";
import { fetchTickets } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function tonalityColor(t?: string) {
  if (t === "Негативный") return "bg-destructive/15 text-destructive border-destructive/20";
  if (t === "Позитивный") return "bg-success/15 text-success border-success/20";
  return "bg-muted text-muted-foreground border-border";
}

function priorityColor(p?: number) {
  if (!p) return "bg-muted text-muted-foreground";
  if (p >= 7) return "bg-destructive/15 text-destructive";
  if (p >= 4) return "bg-warning/15 text-warning";
  return "bg-success/15 text-success";
}

function TicketRow({ t, onSelect }: { t: Ticket; onSelect?: (t: Ticket) => void }) {
  const { toast } = useToast();
  const tonality = t.tonality || t.sentiment;
  const type = t.type || t.ticket_type;
  const copyDraft = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (t.draft_response) {
      navigator.clipboard.writeText(t.draft_response);
      toast({ title: "Черновик скопирован", description: "Вставьте в ответ клиенту" });
    }
  };

  const previewContent = (
    <div className="max-w-sm space-y-2 rounded-lg border border-border bg-popover p-3 text-sm">
      <p className="font-medium text-foreground">{type}</p>
      <p className="text-muted-foreground text-xs">{t.recommendation || t.summary || "—"}</p>
      {t.draft_response && (
        <Button size="sm" variant="outline" className="w-full" onClick={copyDraft}>
          <Copy className="mr-1 h-3 w-3" /> Скопировать черновик
        </Button>
      )}
    </div>
  );

  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <TableRow
          className="border-border cursor-pointer hover:bg-muted/50"
          onClick={() => onSelect?.(t)}
        >
            <TableCell className="font-mono text-xs text-foreground">
              {(t.client_guid || t.id || "").slice(0, 8)}…
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="border-primary/30 text-primary">{t.segment}</Badge>
            </TableCell>
            <TableCell className="text-sm text-foreground">{type || "—"}</TableCell>
            <TableCell>
              <Badge variant="outline" className={tonalityColor(tonality)}>{tonality || "—"}</Badge>
            </TableCell>
            <TableCell>
              <Badge className={priorityColor(t.priority)}>{t.priority ?? "—"}</Badge>
            </TableCell>
            <TableCell className="font-mono text-xs text-foreground">{t.language ?? "—"}</TableCell>
            <TableCell className="text-sm text-foreground">
              <span className="flex items-center gap-1">
                {t.is_urgent && <Flame className="h-3 w-3 text-destructive animate-pulse" />}
                {t.assigned_manager_name ?? "—"}
              </span>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">{t.assigned_office ?? "—"}</TableCell>
            {t.time_to_breach_minutes != null && (
              <TableCell className="text-xs font-mono">
                {t.time_to_breach_minutes} мин
              </TableCell>
            )}
          </TableRow>
        </HoverCardTrigger>
        <HoverCardContent side="left" className="p-0 w-auto">
          {previewContent}
        </HoverCardContent>
      </HoverCard>
  );
}

export default function TicketsPage() {
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: () => fetchTickets(),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Обращения</h1>
        <p className="text-sm text-muted-foreground">
          Список обращений с AI-анализом и SLA. Клик по строке — отчёт (summary, recommendation).
        </p>
      </div>

      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Обращение {(selectedTicket?.client_guid || selectedTicket?.id || "").slice(0, 12)}…
            </DialogTitle>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-medium text-muted-foreground mb-1">Описание</p>
                <p className="text-foreground whitespace-pre-wrap">{selectedTicket.description}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground mb-1">Summary (ИИ)</p>
                <p className="text-foreground">{selectedTicket.summary ?? "—"}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground mb-1">Recommendation (ИИ)</p>
                <p className="text-foreground">{selectedTicket.recommendation ?? "—"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{selectedTicket.type || selectedTicket.ticket_type || "—"}</Badge>
                <Badge variant="outline">{selectedTicket.tonality || selectedTicket.sentiment || "—"}</Badge>
                <Badge variant="outline">Приоритет {selectedTicket.priority ?? "—"}</Badge>
                {selectedTicket.assigned_manager_name && (
                  <Badge variant="secondary">{selectedTicket.assigned_manager_name}</Badge>
                )}
                {selectedTicket.assigned_office && (
                  <Badge variant="secondary">{selectedTicket.assigned_office}</Badge>
                )}
              </div>
              {selectedTicket.draft_response && (
                <div>
                  <p className="font-medium text-muted-foreground mb-1">Черновик ответа</p>
                  <p className="text-foreground whitespace-pre-wrap border rounded-md p-3 bg-muted/30">
                    {selectedTicket.draft_response}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedTicket.draft_response!);
                      toast({ title: "Черновик скопирован" });
                    }}
                  >
                    <Copy className="mr-1 h-3 w-3" /> Скопировать
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <TicketIcon className="h-4 w-4 text-primary" />
            Все обращения
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">GUID</TableHead>
                  <TableHead className="text-muted-foreground">Сегмент</TableHead>
                  <TableHead className="text-muted-foreground">Тип</TableHead>
                  <TableHead className="text-muted-foreground">Тональность</TableHead>
                  <TableHead className="text-muted-foreground">Приоритет</TableHead>
                  <TableHead className="text-muted-foreground">Язык</TableHead>
                  <TableHead className="text-muted-foreground">Менеджер</TableHead>
                  <TableHead className="text-muted-foreground">Офис</TableHead>
                  <TableHead className="text-muted-foreground">SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      Загрузка…
                    </TableCell>
                  </TableRow>
                ) : tickets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      Нет обращений. Импортируйте CSV или обработайте вручную.
                    </TableCell>
                  </TableRow>
                ) : (
                  (tickets as Ticket[]).map((t) => (
                    <TicketRow
                      key={t.id || t.client_guid || String(Math.random())}
                      t={t}
                      onSelect={setSelectedTicket}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
