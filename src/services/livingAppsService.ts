// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { Kategorien, Quellen, Exzerpte, SchnelleQuellenerfassung } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  // Extrahiere die letzten 24 Hex-Zeichen mit Regex
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

export class LivingAppsService {
  // --- KATEGORIEN ---
  static async getKategorien(): Promise<Kategorien[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KATEGORIEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getKategorienEntry(id: string): Promise<Kategorien | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KATEGORIEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createKategorienEntry(fields: Kategorien['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KATEGORIEN}/records`, { fields });
  }
  static async updateKategorienEntry(id: string, fields: Partial<Kategorien['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KATEGORIEN}/records/${id}`, { fields });
  }
  static async deleteKategorienEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KATEGORIEN}/records/${id}`);
  }

  // --- QUELLEN ---
  static async getQuellen(): Promise<Quellen[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.QUELLEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getQuellenEntry(id: string): Promise<Quellen | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.QUELLEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createQuellenEntry(fields: Quellen['fields']) {
    return callApi('POST', `/apps/${APP_IDS.QUELLEN}/records`, { fields });
  }
  static async updateQuellenEntry(id: string, fields: Partial<Quellen['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.QUELLEN}/records/${id}`, { fields });
  }
  static async deleteQuellenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.QUELLEN}/records/${id}`);
  }

  // --- EXZERPTE ---
  static async getExzerpte(): Promise<Exzerpte[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.EXZERPTE}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getExzerpteEntry(id: string): Promise<Exzerpte | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.EXZERPTE}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createExzerpteEntry(fields: Exzerpte['fields']) {
    return callApi('POST', `/apps/${APP_IDS.EXZERPTE}/records`, { fields });
  }
  static async updateExzerpteEntry(id: string, fields: Partial<Exzerpte['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.EXZERPTE}/records/${id}`, { fields });
  }
  static async deleteExzerpteEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.EXZERPTE}/records/${id}`);
  }

  // --- SCHNELLE_QUELLENERFASSUNG ---
  static async getSchnelleQuellenerfassung(): Promise<SchnelleQuellenerfassung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.SCHNELLE_QUELLENERFASSUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getSchnelleQuellenerfassungEntry(id: string): Promise<SchnelleQuellenerfassung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.SCHNELLE_QUELLENERFASSUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createSchnelleQuellenerfassungEntry(fields: SchnelleQuellenerfassung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.SCHNELLE_QUELLENERFASSUNG}/records`, { fields });
  }
  static async updateSchnelleQuellenerfassungEntry(id: string, fields: Partial<SchnelleQuellenerfassung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.SCHNELLE_QUELLENERFASSUNG}/records/${id}`, { fields });
  }
  static async deleteSchnelleQuellenerfassungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.SCHNELLE_QUELLENERFASSUNG}/records/${id}`);
  }

}