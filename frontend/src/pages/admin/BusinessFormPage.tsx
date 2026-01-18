import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '@/api/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface BusinessFormData {
  name: string;
  description: string;
  category: string;
  contact_person: string;
  phone: string;
  email: string;
  website: string;
  image?: string; // For displaying existing image URL
}

const BusinessFormPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>(); // 'id' will be present for editing
  const navigate = useNavigate();
  const { toast } = useToast();
  const [formData, setFormData] = useState<BusinessFormData>({
    name: '',
    description: '',
    category: '',
    contact_person: '',
    phone: '',
    email: '',
    website: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      // Fetch existing business data if in edit mode
      setLoading(true);
      api.get(`/api/businesses/${id}/`)
        .then(response => {
          setFormData(response.data);
        })
        .catch(err => {
          setError('Failed to fetch business data for editing.');
          toast({
            title: 'Error',
            description: 'Failed to fetch business data.',
            variant: 'destructive',
          });
        })
        .finally(() => setLoading(false));
    }
  }, [id, toast]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [id]: value,
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    } else {
      setImageFile(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const data = new FormData();
    for (const key in formData) {
      if (Object.prototype.hasOwnProperty.call(formData, key)) {
        // Exclude 'image' from formData if it's just the URL string
        if (key === 'image' && typeof formData[key] === 'string') {
            continue;
        }
        data.append(key, (formData as any)[key]);
      }
    }
    if (imageFile) {
      data.append('image', imageFile);
    }

    try {
      if (id) {
        // Update existing business
        await api.patch(`/api/businesses/${id}/`, data, { // Use patch for partial update, especially with file
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        toast({
          title: 'Success',
          description: 'Business updated successfully.',
        });
      } else {
        // Create new business
        await api.post('/api/businesses/', data, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        toast({
          title: 'Success',
          description: 'Business created successfully.',
        });
      }
      navigate('/admin/businesses'); // Redirect back to business list
    } catch (err: any) {
      const errorMessage = err.response?.data ? JSON.stringify(err.response.data) : 'An unexpected error occurred.';
      setError(errorMessage);
      toast({
        title: 'Error',
        description: `Failed to save business: ${errorMessage}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && id && !formData.name) return <div>Loading business data...</div>;
  if (error && id && !formData.name) return <div className="text-red-500">{error}</div>;

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{id ? 'Edit Business' : 'Add New Business'}</CardTitle>
        <CardDescription>
          {id ? `Edit details for business ID: ${id}` : 'Fill in the details for a new business.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Business Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., John Doe's Restaurant"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="A brief description of the business."
              rows={4}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              value={formData.category}
              onChange={handleChange}
              placeholder="e.g., Food Service, Retail, Consulting"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="contact_person">Contact Person</Label>
            <Input
              id="contact_person"
              value={formData.contact_person}
              onChange={handleChange}
              placeholder="e.g., Jane Smith"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g., +1 (123) 456-7890"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g., contact@example.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              value={formData.website}
              onChange={handleChange}
              placeholder="e.g., https://www.example.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="image">Business Image</Label>
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
            {id && formData.image && (
              <div className="mt-2">
                <p className="text-sm text-muted-foreground">Current Image:</p>
                <img src={formData.image} alt="Current Business" className="w-32 h-32 object-cover rounded-md" />
              </div>
            )}
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Saving...' : (id ? 'Update Business' : 'Add Business')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default BusinessFormPage;
