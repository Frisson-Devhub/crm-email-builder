/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Comma-separated PropCRM origins allowed to embed and drive this editor, e.g. https://crm.example.com */
  readonly VITE_ALLOWED_PARENT_ORIGINS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
