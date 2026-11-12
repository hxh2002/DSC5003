import { ref } from 'vue';
import { supabase } from '@/lib/supabase.js';

const categories = ref([]);
const districts = ref([]);
const tags = ref([]);
let loaded = false;
let promise = null;

async function load() {
  if (loaded) return;
  if (promise) return promise;
  if (!supabase) {
    loaded = true;
    return;
  }
  promise = (async () => {
    try {
      const [c, d, t] = await Promise.all([
        supabase.from('categories').select('*').order('sort'),
        supabase.from('districts').select('*').order('sort'),
        supabase.from('tags').select('*').order('sort')
      ]);
      categories.value = c.data || [];
      districts.value = d.data || [];
      tags.value = t.data || [];
    } finally {
      loaded = true;
      promise = null;
    }
  })();
  return promise;
}

export function useTaxonomy() {
  return { categories, districts, tags, load };
}
