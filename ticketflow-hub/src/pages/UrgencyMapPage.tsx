import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";
import { fetchTickets } from "@/lib/api";
import FireLeafletMap, { type TicketMapPoint } from "@/components/FireLeafletMap";

function toMapPoint(t: {
  id?: string;
  client_guid?: string;
  lat?: number;
  lon?: number;
  lng?: number;
  priority?: number;
  sentiment?: string;
  tonality?: string;
  type?: string;
  ticket_type?: string;
  summary?: string;
  house?: string;
  building?: string;
  assigned_office?: string;
}): TicketMapPoint | null {
  const lng = t.lon ?? t.lng;
  const lat = t.lat;
  if (lat == null || lng == null) return null;
  return {
    id: t.client_guid ?? t.id ?? "",
    longitude: lng,
    latitude: lat,
    priority: t.priority ?? 1,
    sentiment: t.sentiment ?? t.tonality,
    type: t.type ?? t.ticket_type,
    summary: t.summary,
    house: t.house ?? t.building,
    office: t.assigned_office,
  };
}

export default function UrgencyMapPage() {
  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: () => fetchTickets(0, 500),
  });

  const ticketData: TicketMapPoint[] = tickets
    .map(toMapPoint)
    .filter((p): p is TicketMapPoint => p != null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Карта срочности</h1>
        <p className="text-sm text-muted-foreground">
          Высота столбца — приоритет обращения, цвет — тональность (красный: негативный, зелёный: позитивный)
        </p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <MapPin className="h-4 w-4 text-primary" />
            Urgency Pillar Map
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-[500px] items-center justify-center text-muted-foreground">
              Загрузка обращений…
            </div>
          ) : ticketData.length === 0 ? (
            <div className="flex h-[500px] items-center justify-center rounded-lg border border-border bg-muted/30 text-muted-foreground">
              Нет обращений с координатами. Импортируйте CSV обращений — гео подставится по городу.
            </div>
          ) : (
            <FireLeafletMap ticketData={ticketData} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
