import { NavLink } from '@/components/NavLink'; // Import NavLink
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building, Image, Users, Mail } from 'lucide-react'; // Icons for the cards

interface AdminCardProps {
  to: string;
  icon: React.ElementType;
  title: string;
  description: string;
}

const AdminCard: React.FC<AdminCardProps> = ({ to, icon: Icon, title, description }) => (
  <NavLink
    to={to}
    relative="path" // Added relative="path"
    className="block p-6 bg-card rounded-xl shadow-card card-hover border border-border group" // Combined styling
  >
    <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 bg-primary/10`}>
      <Icon className={`text-primary w-7 h-7`} /> {/* Consistent icon styling */}
    </div>
    <h3 className="text-xl font-heading font-bold text-foreground mb-2 group-hover:text-congo-blue transition-colors">
      {title}
    </h3>
    <p className="text-muted-foreground text-sm">
      {description}
    </p>
  </NavLink>
);

const AdminDashboardPage: React.FC = () => {
  return (
    <div className="section-container py-8">
      <h2 className="text-3xl font-bold text-center mb-8">Quick Access</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <AdminCard
          to="/admin/businesses"
          icon={Building}
          title="Businesses"
          description="Manage business listings"
        />
        <AdminCard
          to="/admin/gallery"
          icon={Image}
          title="Gallery"
          description="Manage images and comments"
        />
        <AdminCard
          to="/admin/census"
          icon={Users}
          title="Census Data"
          description="View and export census submissions"
        />
        <AdminCard
          to="/admin/messages"
          icon={Mail}
          title="Messages"
          description="View contact form messages"
        />
      </div>
    </div>
  );
};

export default AdminDashboardPage;