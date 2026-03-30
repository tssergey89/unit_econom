
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function test() {
  console.log("URL:", process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log("Key Length:", process.env.SUPABASE_SERVICE_ROLE_KEY?.length);
  
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  
  const { data, error } = await supabase.from('materials').select('*').limit(5);
  if (error) {
    console.error("Error:", error);
  } else {
    console.log("Success! Data count:", data?.length);
    console.log("Sample:", data?.[0]);
  }
}

test();
