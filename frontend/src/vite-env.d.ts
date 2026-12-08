/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_CURRENCY?: string;
  readonly VITE_LOW_STOCK_THRESHOLD?: string;
  readonly VITE_NEAR_EXPIRY_DAYS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
