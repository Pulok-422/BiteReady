/// <reference types="vite/client" />
/// <reference types="google.maps" />

declare const __BITEREADY_RUNTIME_MAPS_KEY__: string;

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_ORS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
