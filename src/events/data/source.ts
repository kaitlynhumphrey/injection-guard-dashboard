import type { DataSource } from './dataSource';
import { demoSource } from './demoSource';
import { supabase } from './supabase';
import { supabaseSource } from './supabaseSource';

/** The data source for this session: Supabase when keys are configured, otherwise demo data. */
export const source: DataSource = supabase ? supabaseSource(supabase) : demoSource;
