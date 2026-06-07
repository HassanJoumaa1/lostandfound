// Supabase Configuration
const SUPABASE_URL = "https://nggwhwsjxtvdipcwwfte.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5nZ3dod3NqeHR2ZGlwY3d3ZnRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5ODAxMjMsImV4cCI6MjA5NTU1NjEyM30.zcwNwGMzsPRad4OT45i5nsOnt1vpDiORuNqUCbgKFwo";

// Initialize Supabase client
let supabaseClient = null;
if (typeof supabase !== 'undefined' && supabase.createClient) {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  console.log("Supabase client initialized");
} else if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  console.log("Supabase client initialized from window");
}

// Icon mappings
const ICON_MAP = {
  'Electronics': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M2 20h20"/></svg>',
  'ID & Cards': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 11h4M14 14h3"/></svg>',
  'Clothing': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8 3 4 7l3 3v10h10V10l3-3-4-4-2 2h-4z"/></svg>',
  'Bags & Backpacks': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 8h14v12H5z"/><path d="M9 8V5a3 3 0 0 1 6 0v3M5 14h14"/></svg>',
  'Keys': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8" cy="14" r="4"/><path d="m11 11 9-9M16 6l3 3"/></svg>',
  'Books & Notes': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h7v16H4zM13 4h7v16h-7z"/></svg>',
  'Other': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="7" width="18" height="13" rx="1.5"/></svg>'
};