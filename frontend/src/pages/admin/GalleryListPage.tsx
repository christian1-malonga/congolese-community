import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Share2, Heart } from 'lucide-react';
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

interface GalleryImage {
  id: number;
  title: string;
  description: string;
  image: string; // URL to the image
  likes_count: number; // New field
  uploaded_at: string;
}

const GalleryListPage: React.FC = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchImages();
  }, []);

  const fetchImages = async () => {
    try {
      const response = await api.get('/gallery/');
      setImages(response.data);
    } catch (err) {
      setError('Failed to fetch gallery images.');
      toast({
        title: 'Error',
        description: 'Failed to fetch gallery images.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (id: number) => {
    try {
      const response = await api.post(`/gallery/${id}/like/`);
      setImages(images.map((img) => (img.id === id ? { ...img, likes_count: response.data.likes_count } : img)));
      toast({
        title: 'Success',
        description: 'Image liked successfully.',
      });
    } catch (err) {
      setError('Failed to like image.');
      toast({
        title: 'Error',
        description: 'Failed to like image.',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/gallery/${id}/`);
      setImages(images.filter((image) => image.id !== id));
      toast({
        title: 'Success',
        description: 'Image deleted successfully.',
      });
    } catch (err) {
      setError('Failed to delete image.');
      toast({
        title: 'Error',
        description: 'Failed to delete image.',
        variant: 'destructive',
      });
    }
  };

  if (loading) return <div>Loading gallery images...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Gallery Images</CardTitle>
          <Link to="/admin/gallery/upload">
            <Button>Upload New Image</Button>
          </Link>
        </div>
        <CardDescription>Manage images in your gallery.</CardDescription>
      </CardHeader>
      <CardContent>
        {images.length === 0 ? (
          <p>No images found in the gallery. Upload a new image to get started.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((image) => (
              <Card key={image.id} className="relative group">
                <img
                  src={image.image}
                  alt={image.title}
                  className="w-full h-48 object-cover rounded-t-lg"
                />
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg">{image.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">{image.description}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Button variant="ghost" size="sm" onClick={() => handleLike(image.id)}>
                        <Heart className="mr-1 h-4 w-4" /> {image.likes_count}
                      </Button>
                      <Link to={`/admin/gallery/${image.id}/comments`}>
                          <Button variant="ghost" size="sm">
                              View Comments
                          </Button>
                      </Link>
                      <a href={image.image} download target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="sm">
                              Download
                          </Button>
                      </a>
                    </div>
                    <p className="text-xs text-gray-500">Uploaded: {new Date(image.uploaded_at).toLocaleDateString()}</p>
                  </div>
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
                            This action cannot be undone. This will permanently delete the image and its data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(image.id)}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GalleryListPage;
