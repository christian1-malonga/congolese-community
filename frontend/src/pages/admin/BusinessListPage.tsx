import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Edit } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


interface Business {
  id: number;
  name: string;
  description: string;
  category: string;
  contact_person: string;
  phone: string;
  email: string;
  website: string;
  image?: string; // New field
  created_at: string;
}

const BusinessListPage: React.FC = () => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchBusinesses();
  }, []);

  const fetchBusinesses = async () => {
    try {
      const response = await api.get('/api/businesses/');
      setBusinesses(response.data);
    } catch (err) {
      setError('Failed to fetch businesses.');
      toast({
        title: 'Error',
        description: 'Failed to fetch businesses.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/api/businesses/${id}/`);
      setBusinesses(businesses.filter((business) => business.id !== id));
      toast({
        title: 'Success',
        description: 'Business deleted successfully.',
      });
    } catch (err) {
      setError('Failed to delete business.');
      toast({
        title: 'Error',
        description: 'Failed to delete business.',
        variant: 'destructive',
      });
    }
  };

  if (loading) return <div>Loading businesses...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Businesses</CardTitle>
          <Link to="/admin/businesses/new">
            <Button>Add New Business</Button>
          </Link>
        </div>
        <CardDescription>Manage your list of businesses.</CardDescription>
      </CardHeader>
      <CardContent>
        {businesses.length === 0 ? (
          <p>No businesses found. Add a new business to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead> {/* New TableHead */}
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Contact Person</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Website</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {businesses.map((business) => (
                  <TableRow key={business.id}>
                    <TableCell>
                      {business.image && (
                        <img src={business.image} alt={business.name} className="w-12 h-12 object-cover rounded-full" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{business.name}</TableCell>
                    <TableCell>{business.category}</TableCell>
                    <TableCell>{business.contact_person}</TableCell>
                    <TableCell>{business.email}</TableCell>
                    <TableCell><a href={business.website} target="_blank" rel="noopener noreferrer">{business.website}</a></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Link to={`/admin/businesses/edit/${business.id}`}>
                          <Button variant="outline" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the business and remove its data from our servers.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(business.id)}>Continue</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BusinessListPage;
