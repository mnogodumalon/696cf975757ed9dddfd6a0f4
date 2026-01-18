// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategoriename?: string;
    beschreibung?: string;
  };
}

export interface Quellen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    autor_vorname?: string;
    autor_nachname?: string;
    titel?: string;
    untertitel?: string;
    erscheinungsjahr?: number;
    verlag?: string;
    isbn?: string;
    publikationstyp?: 'buch' | 'zeitschriftenartikel' | 'sammelband' | 'webseite' | 'dissertation' | 'konferenzbeitrag' | 'sonstiges';
    url?: string;
  };
}

export interface Exzerpte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    quelle?: string; // applookup -> URL zu 'SchnelleQuellenerfassung' Record
    seitenzahl?: string;
    zitat?: string;
    notizen?: string;
    zusammenfassung?: string;
    kategorien?: string; // applookup -> URL zu 'Kategorien' Record
    exzerpt_datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface SchnelleQuellenerfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    quelle_url?: string;
    quick_autor_vorname?: string;
    quick_autor_nachname?: string;
    quick_titel?: string;
    quick_untertitel?: string;
    quick_erscheinungsjahr?: number;
    quick_verlag?: string;
    quick_isbn?: string;
    quick_publikationstyp?: 'buch' | 'zeitschriftenartikel' | 'sammelband' | 'webseite' | 'dissertation' | 'konferenzbeitrag' | 'sonstiges';
    quick_apa_zitation?: string;
  };
}

export const APP_IDS = {
  KATEGORIEN: '696cf967d7f85e73380352ff',
  QUELLEN: '696cf962c3bb5ae11c5e6b44',
  EXZERPTE: '696cf968e9c8c455a00db759',
  SCHNELLE_QUELLENERFASSUNG: '696cfb3f3e4598633b5a8996',
} as const;

// Helper Types for creating new records
export type CreateKategorien = Kategorien['fields'];
export type CreateQuellen = Quellen['fields'];
export type CreateExzerpte = Exzerpte['fields'];
export type CreateSchnelleQuellenerfassung = SchnelleQuellenerfassung['fields'];