import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';

export default function AuthCallback() {
  const nav = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      nav(session ? '/app' : '/signin');
    });
  }, [nav]);
  return null;
}