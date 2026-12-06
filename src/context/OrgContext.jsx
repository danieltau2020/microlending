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
      setOrg(null);
      setMembership(null);
      setSettings(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        // Query membership - simple select, no joins
        const { data: mems, error: memErr } = await supabase
          .from('organization_members')
          .select('org_id, role')
          .eq('user_id', user.id)
          .limit(1);

        if (memErr) {
          console.error('Membership query error:', memErr);
          if (!cancelled) setLoading(false);
          return;
        }

        if (mems && mems.length > 0) {
          // Found membership - fetch org details
          const mem = mems[0];
          setMembership({ org_id: mem.org_id, role: mem.role });

          const { data: orgData, error: orgErr } = await supabase
            .from('organizations')
            .select('*')
            .eq('id', mem.org_id)
            .single();

          if (orgErr) {
            console.error('Org query error:', orgErr);
            if (!cancelled) setLoading(false);
            return;
          }

          if (!cancelled) {
            setOrg(orgData);
            
            // Fetch settings
            const { data: s } = await supabase
              .from('settings')
              .select('*')
              .eq('org_id', mem.org_id)
              .maybeSingle();
            
            setSettings(s);
            setLoading(false);
          }
        } else {
          // No membership - create org
          const businessName = user.user_metadata?.business_name || user.email;
          
          const { data: newOrgId, error: createErr } = await supabase.rpc('setup_new_org', {
            p_user_id: user.id,
            p_org_name: businessName
          });

          if (createErr) {
            console.error('Failed to create org:', createErr);
            if (!cancelled) setLoading(false);
            return;
          }

          // Re-query membership
          const { data: newMems } = await supabase
            .from('organization_members')
            .select('org_id, role')
            .eq('user_id', user.id)
            .limit(1);

          if (!cancelled && newMems && newMems.length > 0) {
            const mem = newMems[0];
            setMembership({ org_id: mem.org_id, role: mem.role });

            const { data: orgData } = await supabase
              .from('organizations')
              .select('*')
              .eq('id', mem.org_id)
              .single();

            setOrg(orgData);

            const { data: s } = await supabase
              .from('settings')
              .select('*')
              .eq('org_id', mem.org_id)
              .maybeSingle();

            setSettings(s);
          }
          if (!cancelled) setLoading(false);
        }
      } catch (err) {
        console.error('OrgContext error:', err);
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const refresh = async () => {
    if (!membership) return;
    const { data: o } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', membership.org_id)
      .single();
    setOrg(o);
    
    const { data: s } = await supabase
      .from('settings')
      .select('*')
      .eq('org_id', membership.org_id)
      .maybeSingle();
    setSettings(s);
  };

  return (
    <OrgContext.Provider value={{ org, membership, settings, setSettings, loading, refresh }}>
      {children}
    </OrgContext.Provider>
  );
}

export const useOrg = () => useContext(OrgContext);