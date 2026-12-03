/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

interface Window {
  APP_CONFIG?: { apiUrl?: string; tmovSalida?: string; tmovIngreso?: string }
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
