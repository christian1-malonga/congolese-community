import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/api/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Heart, MessageCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface GalleryImage {
  id: number;
  title: string;
  description: string;
  image: string;
  likes_count: number;
  uploaded_at: string;
}

interface Comment {
  id: number;
  image: number; // ID of the gallery image
  user?: number; // ID of the user if authenticated
  author_name: string;
  author_email: string;
  text: string;
  created_at: string;
}

const GalleryImageDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [image, setImage] = useState<GalleryImage | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState({ author_name: '', author_email: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchImageAndComments(id);
    }
  }, [id]);

  const fetchImageAndComments = async (imageId: string) => {
    try {
      setLoading(true);
      // Fetch image details
      const imageResponse = await api.get(`/gallery/${imageId}/`);
      setImage(imageResponse.data);

      // Fetch comments for this image
      const commentsResponse = await api.get(`/comments/?image=${imageId}`);
      setComments(commentsResponse.data);

    } catch (err) {
      setError('Failed to fetch image or comments.');
      toast({
        title: 'Error',
        description: 'Failed to fetch image or comments.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (image) {
      try {
        const response = await api.post(`/gallery/${image.id}/like/`);
        setImage((prev) => (prev ? { ...prev, likes_count: response.data.likes_count } : null));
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
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newComment.text.trim()) {
      toast({
        title: 'Warning',
        description: 'Please enter a comment.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const response = await api.post('/comments/', {
        image: id,
        author_name: newComment.author_name,
        author_email: newComment.author_email,
        text: newComment.text,
      });
      setComments((prev) => [...prev, response.data]);
      setNewComment({ author_name: '', author_email: '', text: '' }); // Clear form
      toast({
        title: 'Success',
        description: 'Comment submitted successfully.',
      });
    } catch (err: any) {
        const errorMessage = err.response?.data ? JSON.stringify(err.response.data) : 'An unexpected error occurred.';
        setError(`Failed to submit comment: ${errorMessage}`);
        toast({
            title: 'Error',
            description: `Failed to submit comment: ${errorMessage}`,
            variant: 'destructive',
        });
    }
  };

  if (loading) return <div>Loading image details...</div>;
  if (error) return <div className="text-red-500">{error}</div>;
  if (!image) return <div className="text-red-500">Image not found.</div>;

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/admin/gallery')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle>{image.title}</CardTitle>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={handleLike}>
              <Heart className="mr-1 h-4 w-4" fill="red" color="red" /> {image.likes_count} Likes
            </Button>
            <Button variant="ghost" size="sm">
              <MessageCircle className="mr-1 h-4 w-4" /> {comments.length} Comments
            </Button>
          </div>
        </div>
        <CardDescription>
          {image.description} | Uploaded: {new Date(image.uploaded_at).toLocaleDateString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <img src={image.image} alt={image.title} className="w-full object-cover rounded-lg mb-4" />

        <div className="comments-section mt-8">
          <h4 className="text-lg font-semibold mb-4">Comments ({comments.length})</h4>
          <div className="space-y-4 mb-6">
            {comments.length === 0 ? (
              <p className="text-muted-foreground">No comments yet. Be the first to comment!</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="border-b pb-2">
                  <p className="text-sm">
                    <strong>{comment.author_name || (comment.user ? `User ${comment.user}` : 'Anonymous')}</strong>
                    <span className="text-muted-foreground ml-2 text-xs">
                        {new Date(comment.created_at).toLocaleString()}
                    </span>
                  </p>
                  <p className="text-base">{comment.text}</p>
                </div>
              ))
            )}
          </div>

          <div className="new-comment-form">
            <h5 className="text-md font-semibold mb-2">Add a Comment</h5>
            <form onSubmit={handleCommentSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="author_name">Your Name</Label>
                  <Input
                    id="author_name"
                    value={newComment.author_name}
                    onChange={(e) => setNewComment({ ...newComment, author_name: e.target.value })}
                    placeholder="Your Name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="author_email">Your Email (Optional)</Label>
                  <Input
                    id="author_email"
                    type="email"
                    value={newComment.author_email}
                    onChange={(e) => setNewComment({ ...newComment, author_email: e.target.value })}
                    placeholder="your.email@example.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="comment_text">Comment</Label>
                <Textarea
                  id="comment_text"
                  value={newComment.text}
                  onChange={(e) => setNewComment({ ...newComment, text: e.target.value })}
                  placeholder="Type your comment here..."
                  rows={3}
                  required
                />
              </div>
              <Button type="submit">Submit Comment</Button>
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default GalleryImageDetailPage;