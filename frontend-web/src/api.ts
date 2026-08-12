export const API_BASE_URL = 'http://localhost:8000';

export interface MenuItem {
  id: number;
  name: string;
  price: number;
  quantity: number; // Stock quantity
}

export interface ActiveOrderItem {
  id: number;
  menu_item_id: number;
  item_name: string;
  price: number;
  quantity: number;
}

export interface TableStatus {
  table_number: number;
  is_occupied: boolean;
  orders: ActiveOrderItem[];
}

export interface BillItem {
  name: string;
  quantity: number;
  price: number;
  total_price: number;
}

export interface BillData {
  table_number: number;
  items: BillItem[];
  subtotal: number;
  tax: number;
  discount: number;
  grand_total: number;
  guests?: number | null;
  amount_per_person?: number | null;
}

export interface HistoryItemDetails {
  id: number;
  item_name: string;
  quantity: number;
  price: number;
}

export interface HistoryRecord {
  id: number;
  table_number: number;
  total_amount: number;
  timestamp: string;
  items: HistoryItemDetails[];
}

// API Functions
export async function getMenu(query = '', minPrice = '', maxPrice = ''): Promise<MenuItem[]> {
  let url = `${API_BASE_URL}/api/menu`;
  if (query || minPrice || maxPrice) {
    url = `${API_BASE_URL}/api/menu/search?`;
    const params: string[] = [];
    if (query) params.push(`query=${encodeURIComponent(query)}`);
    if (minPrice) params.push(`min_price=${minPrice}`);
    if (maxPrice) params.push(`max_price=${maxPrice}`);
    url += params.join('&');
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch menu items');
  return response.json();
}

export async function getTables(): Promise<TableStatus[]> {
  const response = await fetch(`${API_BASE_URL}/api/tables`);
  if (!response.ok) throw new Error('Failed to fetch table layout status');
  return response.json();
}

export async function placeOrder(tableNumber: number, items: { menu_item_id: number; quantity: number }[]): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ table_number: tableNumber, items }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to place order');
  }
  return response.json();
}

export async function getBill(tableNo: number, guests?: number): Promise<BillData> {
  let url = `${API_BASE_URL}/api/bills/${tableNo}`;
  if (guests && guests > 1) {
    url += `?guests=${guests}`;
  }

  const response = await fetch(url);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to fetch bill calculation');
  }
  return response.json();
}

export async function checkout(tableNo: number): Promise<{ message: string; grand_total: number }> {
  const response = await fetch(`${API_BASE_URL}/api/checkout/${tableNo}`, {
    method: 'POST',
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Checkout failed');
  }
  return response.json();
}

export async function getHistory(): Promise<HistoryRecord[]> {
  const response = await fetch(`${API_BASE_URL}/api/history`);
  if (!response.ok) throw new Error('Failed to fetch order history logs');
  return response.json();
}
