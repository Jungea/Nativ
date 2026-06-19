import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, Level } from '../types';

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function getUser() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
    }
  }

  async function fetchUserProfile(userId: string) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    setUser(data);
    setLoading(false);
  }

  async function updateLevel(level: Level) {
    if (!user) return;
    const { data } = await supabase
      .from('users')
      .update({ current_level: level })
      .eq('id', user.id)
      .select()
      .single();
    if (data) setUser(data);
  }

  async function signInWithEmail(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  }

  async function signUpWithEmail(email: string, password: string, username: string) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error };

    if (data.user) {
      await supabase.from('users').insert({
        id: data.user.id,
        email,
        username,
        current_level: 1,
      });
    }
    return { data, error: null };
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  return { user, loading, updateLevel, signInWithEmail, signUpWithEmail, signOut };
}
