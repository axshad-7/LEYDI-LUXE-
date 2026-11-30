const SUPABASE_URL = "https://skbdqzyaqekiuhvdspox.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_zPTVEcu8jepENNPhvROQbg_kyS9gm56";

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
);
