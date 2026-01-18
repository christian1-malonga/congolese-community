// frontend/src/contexts/AuthContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { getAuthToken, setAuthToken, default as api } from '../api/api'; // Import api and token functions

// Define the User and AuthContextType interfaces
interface User {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  // Add other user properties as needed
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (token: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadUser = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          // In a real application, you would verify the token with your backend
          // and fetch user details. For now, we'll just set isAuthenticated
          // and a dummy user based on the presence of a token.
          // Or, you can make a call to a user info endpoint if available.
          const response = await api.get('/api/users/me/', {
            headers: {
              Authorization: `Token ${token}`,
            },
          });
          setUser(response.data);
          setIsAuthenticated(true);
        } catch (error) {
          console.error('Failed to load user or token invalid', error);
          setAuthToken(null); // Clear invalid token
          setIsAuthenticated(false);
          setUser(null);
        }
      }
      setLoading(false);
    };
    loadUser();
  }, []);

  const login = async (token: string) => {
    setAuthToken(token);
    try {
      const response = await api.get('/api/users/me/', {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      setUser(response.data);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Login failed, could not fetch user data', error);
      setAuthToken(null);
      setIsAuthenticated(false);
      setUser(null);
      throw error; // Re-throw to allow components to handle login errors
    }
  };

  const logout = () => {
    setAuthToken(null);
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, user, login, logout, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
