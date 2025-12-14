class ConfigService {
  static get supabaseUrl() {
    return import.meta.env.VITE_SUPABASE_URL;
  }

  static get supabaseAnonKey() {
    return import.meta.env.VITE_SUPABASE_ANON_KEY;
  }

  static get siteUrl() {
    return import.meta.env.VITE_SITE_URL || 'http://localhost:5173';
  }
}

export default ConfigService;
