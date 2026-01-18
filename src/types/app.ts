// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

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

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategoriename?: string;
    beschreibung?: string;
  };
}

export interface Exzerpte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    quelle?: string; // applookup -> URL zu 'Quellen' Record
    seitenzahl?: string;
    zitat?: string;
    notizen?: string;
    zusammenfassung?: string;
    kategorien?: string; // applookup -> URL zu 'Kategorien' Record
    exzerpt_datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  QUELLEN: '696cf962c3bb5ae11c5e6b44',
  KATEGORIEN: '696cf967d7f85e73380352ff',
  EXZERPTE: '696cf968e9c8c455a00db759',
} as const;

// Helper Types for creating new records
export type CreateQuellen = Quellen['fields'];
export type CreateKategorien = Kategorien['fields'];
export type CreateExzerpte = Exzerpte['fields'];