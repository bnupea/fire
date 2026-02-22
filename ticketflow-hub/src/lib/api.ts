const API_BASE = "/api";

export async function importCSV(
  entity: "business-units" | "managers" | "tickets",
  file: File,
  options?: { processNow?: boolean }
): Promise<any> {
  const formData = new FormData();
  formData.append("file", file);
  let url = `${API_BASE}/import/${entity}`;
  if (entity === "tickets" && options?.processNow !== undefined) {
    url += `?process_now=${options.processNow}`;
  }
  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/** Адаптер: frontend TicketCreate -> backend format */
function toBackendTicket(body: any): any {
  return {
    id: body.id || body.client_guid,
    client_guid: body.client_guid,
    description: body.description,
    segment: body.segment || "Mass",
    gender: body.gender,
    birth_date: body.birth_date,
    country: body.country,
    region: body.region,
    city: body.city,
    street: body.street,
    building: body.building || body.house,
    house: body.house,
  };
}

export async function processTicket(body: any): Promise<any> {
  const payload = toBackendTicket(body);
  const res = await fetch(`${API_BASE}/tickets/process`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchTickets(skip = 0, limit = 100): Promise<any[]> {
  const res = await fetch(`${API_BASE}/tickets/?skip=${skip}&limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchTicket(id: string): Promise<any> {
  const res = await fetch(`${API_BASE}/tickets/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchDashboardStats(): Promise<{
  tickets: number;
  managers: number;
  units: number;
  distributed: number;
}> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchMorningBriefing(): Promise<{
  briefing: string;
  stats: Record<string, unknown>;
}> {
  const res = await fetch(`${API_BASE}/briefing/`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchSentiment(region: string): Promise<{
  region: string;
  mood_score: number;
  mood_label: string;
  total: number;
  positive: number;
  neutral: number;
  negative: number;
  top_keywords: string[];
}> {
  const res = await fetch(`${API_BASE}/sentiment/region?region=${encodeURIComponent(region)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchManagers(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/managers/`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchBusinessUnits(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/business-units/`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
