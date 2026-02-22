export interface Ticket {
  id?: string;
  client_guid?: string;
  gender?: string;
  birth_date?: string;
  segment: "Mass" | "VIP" | "Priority";
  description: string;
  attachments?: string;
  country?: string;
  region?: string;
  city?: string;
  street?: string;
  house?: string;
  building?: string;
  address_display?: string;
  // AI analysis
  type?: TicketType;
  ticket_type?: TicketType;
  tonality?: Tonality;
  sentiment?: Tonality;
  priority?: number;
  language?: "KZ" | "ENG" | "RU";
  summary?: string;
  recommendation?: string;
  draft_response?: string;
  lat?: number;
  lon?: number;
  lng?: number;
  // SLA Safety Net
  sla_deadline?: string;
  time_to_breach_minutes?: number;
  is_urgent?: boolean;
  // Assignment
  assigned_manager_id?: number | string;
  assigned_manager_name?: string;
  assigned_office?: string;
  status?: "pending" | "processing" | "distributed";
}

export type TicketType =
  | "Жалоба"
  | "Смена данных"
  | "Консультация"
  | "Претензия"
  | "Неработоспособность приложения"
  | "Мошеннические действия"
  | "Спам";

export type Tonality = "Позитивный" | "Нейтральный" | "Негативный";

export interface Manager {
  id?: string;
  full_name: string;
  position: "Спец" | "Ведущий спец" | "Глав спец";
  skills: string[];
  business_unit: string;
  current_load: number;
}

export interface BusinessUnit {
  id?: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface TicketCreate {
  client_guid: string;
  gender: string;
  birth_date: string;
  segment: string;
  description: string;
  attachments?: string;
  country?: string;
  region?: string;
  city?: string;
  street?: string;
  house?: string;
}

export interface ImportResult {
  imported: number;
  errors: number;
  message: string;
}

export interface ProcessResult {
  ticket: Ticket;
  assigned_manager: Manager;
  office: BusinessUnit;
}
