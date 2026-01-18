import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react'; // Only LogOut needed now
import { setAuthToken } from '@/api/api';
import { useToast } from '@/hooks/use-toast';
import { Footer } from './Footer'; // Import the Footer component

const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogout = () => {
    setAuthToken(null);
    toast({
      title: 'Logged Out',
      description: 'You have been successfully logged out.',
      variant: 'default',
    });
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      {/* Header for Admin Panel */}
      <header className="bg-primary text-primary-foreground py-16 text-center"> {/* Hero style header */}
        <div className="section-container">
          <h1 className="text-4xl lg:text-5xl font-heading font-bold mb-2">Admin Panel</h1>
          <p className="text-lg">Welcome to your Admin page.</p>
          <div className="mt-8">
            <Button onClick={handleLogout} variant="outline" className="text-primary hover:text-primary-foreground hover:bg-transparent border-primary-foreground">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-20"> {/* Adjusted padding */}
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default AdminLayout;
