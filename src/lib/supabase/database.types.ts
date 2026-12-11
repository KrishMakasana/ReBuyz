/**
 * Runtime schema is managed in the connected Supabase project.
 * The generated project schema changed substantially from the original demo
 * scaffold; keep this compatibility type broad until the full generated schema
 * is committed. Server actions validate inputs and Supabase RLS enforces access.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = any;
