/**
 * Urgency Map: Leaflet + OpenStreetMap (бесплатно, работает в Казахстане).
 * Размер круга = приоритет, цвет = тональность.
 */
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const MAP_CENTER: [number, number] = [48.0, 67.0];
const MAP_ZOOM = 5;

export interface TicketMapPoint {
  id: string;
  longitude: number;
  latitude: number;
  priority: number;
  sentiment?: string;
  type?: string;
  summary?: string;
  house?: string;
  office?: string;
}

interface FireLeafletMapProps {
  ticketData: TicketMapPoint[];
}

function sentimentToColor(sentiment?: string): string {
  if (!sentiment) return "#6c757d";
  const s = sentiment.toLowerCase();
  if (s.includes("негатив") || s === "negative") return "#dc3545";
  if (s.includes("позитив") || s === "positive") return "#198754";
  return "#6c757d";
}

function priorityToRadius(priority: number): number {
  return Math.max(6, Math.min(25, priority * 2.5));
}

export default function FireLeafletMap({ ticketData }: FireLeafletMapProps) {
  return (
    <div className="h-[500px] w-full overflow-hidden rounded-lg border border-border">
      <MapContainer
        center={MAP_CENTER}
        zoom={MAP_ZOOM}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {ticketData.map((point) => (
          <CircleMarker
            key={point.id}
            center={[point.latitude, point.longitude]}
            radius={priorityToRadius(point.priority)}
            pathOptions={{
              fillColor: sentimentToColor(point.sentiment),
              fillOpacity: 0.7,
              color: sentimentToColor(point.sentiment),
              weight: 2,
            }}
          >
            <Popup>
              <div className="text-sm space-y-1 min-w-[180px]">
                <p className="font-medium">ID: {point.id.slice(0, 12)}…</p>
                <p>Приоритет: <span className="font-bold">{point.priority}</span></p>
                <p>Тип: {point.type ?? "—"}</p>
                <p>Тональность: {point.sentiment ?? "—"}</p>
                <p>Офис: {point.office ?? "—"}</p>
                {point.summary && (
                  <p className="text-xs text-gray-600 mt-1 border-t pt-1">
                    {point.summary.slice(0, 120)}…
                  </p>
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
