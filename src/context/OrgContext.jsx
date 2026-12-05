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
      setLoading(false); 
      return; 
    }

    (async () => {
      // 1. Try to find their existing organization membership
      const { data: mem } = await supabase
        .from('organization_members')
        .select('org_id, role, organizations!inner(*)')
        .eq('user_id', user.id)
        .maybeSingle();

      if (mem) {
        // User already has an org, load it
        setMembership({ org_id: mem.org_id, role: mem.role });
        setOrg(mem.organizations);
        const { data: s } = await supabase.from('settings').select('*').eq('org_id', mem.org_id).maybeSingle();
        setSettings(s);
      } else {
        // 2. AUTO-ONBOARDING: User has no org. Create one for them!
        const businessName = user.user_metadata?.business_name || user.email;
        
        // Call the database function we created in schema.sql
        const { data: newOrgId, error } = await supabase.rpc('setup_new_org', {
          p_user_id: user.id,
          p_org_name: businessName
        });

        if (error) {
          console.error('Failed to create org:', error);
        } else if (newOrgId) {
          // Reload membership now that it's created
          const { data: newMem } = await supabase
            .from('organization_members')
            .select('org_id, role, organizations!inner(*)')
            .eq('user_id', user.id)
            .maybeSingle();

          if (newMem) {
            setMembership({ org_id: newMem.org_id, role: newMem.role });
            setOrg(newMem.organizations);
            const { data: s } = await supabase.from('settings').select('*').eq('org_id', newMem.org_id).maybeSingle();
            setSettings(s);
          }
        }
      }
      setLoading(false);
    })();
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