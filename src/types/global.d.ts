declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

interface ImportMetaEnv {
  readonly VITE_APP_VERSION: string;
  readonly VITE_BUILD_DATE: string;
  readonly VITE_ENCRYPTION_ITERATIONS: string;
  readonly VITE_DISABLE_TELEMETRY: string;
  readonly VITE_DISCREET_MODE_DEFAULT: string;
  readonly VITE_ENABLE_TELEMETRY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
