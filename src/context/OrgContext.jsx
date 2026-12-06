import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from './AuthContext.jsx';

const OrgContext = createContext(null);

export function OrgProvider({ children }) {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [membership, setMembership] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setOrg(null); setMembership(null); setSettings(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      // 1. Find membership — take the FIRST one (owner preferred), never assume single
      const { data: mems, error: memErr } = await supabase
        .from('organization_members')
        .select('org_id, role, organizations!inner(*)')
        .eq('user_id', user.id)
        .order('role', { ascending: true }) // 'admin' < 'owner' < 'staff' alphabetically; owner/admin first
        .limit(1);

      if (memErr) { console.error('Membership query error:', memErr); setLoading(false); return; }

      const mem = mems && mems.length ? mems[0] : null;

      if (mem) {
        if (cancelled) return;
        setMembership({ org_id: mem.org_id, role: mem.role });
        setOrg(mem.organizations);
        const { data: s } = await supabase.from('settings').select('*').eq('org_id', mem.org_id).maybeSingle();
        if (!cancelled) setSettings(s);
        if (!cancelled) setLoading(false);
        return;
      }

      // 2. No membership at all → create org ONCE
      const businessName = user.user_metadata?.business_name || user.email;
      const { data: newOrgId, error } = await supabase.rpc('setup_new_org', {
        p_user_id: user.id,
        p_org_name: businessName
      });

      if (error) { console.error('setup_new_org failed:', error); if (!cancelled) setLoading(false); return; }

      // 3. Re-read the freshly created membership
      const { data: newMems } = await supabase
        .from('organization_members')
        .select('org_id, role, organizations!inner(*)')
        .eq('user_id', user.id)
        .limit(1);

      if (!cancelled && newMems && newMems.length) {
        const nm = newMems[0];
        setMembership({ org_id: nm.org_id, role: nm.role });
        setOrg(nm.organizations);
        const { data: s } = await supabase.from('settings').select('*').eq('org_id', nm.org_id).maybeSingle();
        setSettings(s);
      }
      if (!cancelled) setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [user]);

  const refresh = async () => {
    if (!membership) return;
    const { data: o } = await supabase.from('organizations').select('*').eq('id', membership.org_id).single();
    setOrg(o);
    const { data: s } = await supabase.from('settings').select('*').eq('org_id', membership.org_id).maybeSingle();
    setSettings(s);
  };

  return (
    <OrgContext.Provider value={{ org, membership, settings, setSettings, loading, refresh }}>
      {children}
    </OrgContext.Provider>
  );
}

export const useOrg = () => useContext(OrgContext);