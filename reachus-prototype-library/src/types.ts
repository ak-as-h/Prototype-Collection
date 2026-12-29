export interface PrototypeItem {
  id: string;
  name: string;
  industry: string;
  productType: string;
  liveUrl: string;
  description: string;
}

export interface PrototypesResponse {
  items: PrototypeItem[];
  total: number;
  updatedAt: string;
  source: "google_sheets_api" | "public_csv";
}
