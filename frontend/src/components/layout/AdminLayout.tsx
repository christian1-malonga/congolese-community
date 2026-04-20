import React from 'react';
import { Outlet } from 'react-router-dom';
import { Footer } from './Footer'; // Import the Footer component

const AdminLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen w-full flex-col">
        {/* Header for Admin Panel */}
        <header className="bg-primary text-primary-foreground py-16 text-center"> {/* Hero style header */}
        <div className="section-container">
          <h1 className="text-4xl lg:text-5xl font-heading font-bold mb-2">Admin Panel</h1>
          <p className="text-lg">Welcome to your Admin page.</p>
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
