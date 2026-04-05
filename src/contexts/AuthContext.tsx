import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase, dummyUsers } from "@/lib/dummyData";

interface User {
  id: string;
  email: string;
  user_metadata?: { full_name?: string };
}

interface Session {
  user: User;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  profile: { full_name: string } | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<{ full_name: string } | null>(null);

  const fetchUserData = (userId: string) => {
    const dummyUser = dummyUsers.find(u => u.id === userId);
    if (dummyUser) {
      setIsAdmin(dummyUser.role === "admin");
      setProfile({ full_name: dummyUser.full_name });
    }
  };

  useEffect(() => {
    // Check localStorage for saved session
    const savedSession = localStorage.getItem("pos_session");
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        setSession(parsed);
        setUser(parsed.user);
        fetchUserData(parsed.user.id);
      } catch (e) {
        localStorage.removeItem("pos_session");
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      return { error: new Error(error.message) };
    }
    
    if (data?.session) {
      const session = { user: data.session.user };
      localStorage.setItem("pos_session", JSON.stringify(session));
      setSession(session);
      setUser(data.session.user);
      fetchUserData(data.session.user.id);
    }
    
    return { error: null };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    
    if (error) {
      return { error: new Error(error.message) };
    }
    
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("pos_session");
    setUser(null);
    setSession(null);
    setIsAdmin(false);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, profile, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
