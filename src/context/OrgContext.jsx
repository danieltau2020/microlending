import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from './AuthContext.jsx';

const OrgContext = createContext(null);

export function OrgProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id; // depend on the stable id, not the object reference
  const [org, setOrg] = useState(null);
  const [membership, setMembership] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setOrg(null); setMembership(null); setSettings(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        // 1. Read via SECURITY DEFINER function (bypasses RLS, no recursion)
        const { data, error } = await supabase.rpc('get_my_org');
        if (error) throw error;

        if (!cancelled && data?.org) {
          setOrg(data.org);
          setMembership(data.membership);
          setSettings(data.settings);
          setLoading(false);
          return;
        }

        // 2. No org yet → create one (idempotent), then re-read
        const businessName = user.user_metadata?.business_name || user.email;
        const { error: createErr } = await supabase.rpc('setup_new_org', {
          p_user_id: userId,
          p_org_name: businessName,
        });
        if (createErr) throw createErr;

        const { data: again, error: againErr } = await supabase.rpc('get_my_org');
        if (againErr) throw againErr;

        if (!cancelled) {
          setOrg(again?.org ?? null);
          setMembership(again?.membership ?? null);
          setSettings(again?.settings ?? null);
          setLoading(false);
        }
      } catch (err) {
        console.error('[OrgContext] load failed:', err);
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const refresh = async () => {
    const { data } = await supabase.rpc('get_my_org');
    if (data?.org) {
      setOrg(data.org);
      setMembership(data.membership);
      setSettings(data.settings);
    }
  };

  return (
    <OrgContext.Provider value={{ org, membership, settings, setSettings, loading, refresh }}>
      {children}
    </OrgContext.Provider>
  );
}

export const useOrg = () => useContext(OrgContext);