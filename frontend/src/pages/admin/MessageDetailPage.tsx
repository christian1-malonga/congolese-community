import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/api/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, MailCheck, Send } from 'lucide-react'; // Import Send icon
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea'; // Import Textarea

interface Message {
  id: number;
  sender_name: string;
  sender_email: string;
  subject: string;
  message_body: string;
  is_read: boolean;
  sent_at: string;
}

const MessageDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState(''); // New state for reply text
  const [isReplying, setIsReplying] = useState(false); // State for reply button loading

  useEffect(() => {
    if (id) {
      fetchMessage(id);
    }
  }, [id, toast]); // Added toast to dependency array

  const fetchMessage = async (messageId: string) => {
    try {
      const response = await api.get(`/api/messages/${messageId}/`); // Added /api/ prefix
      setMessage(response.data);
      // Mark as read when viewed
      if (!response.data.is_read) {
        await api.patch(`/api/messages/${messageId}/`, { is_read: true }); // Added /api/ prefix
        setMessage((prev) => (prev ? { ...prev, is_read: true } : null));
        toast({
          title: 'Success',
          description: 'Message marked as read.',
        });
      }
    } catch (err) {
      setError('Failed to fetch message details.');
      toast({
        title: 'Error',
        description: 'Failed to fetch message details.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async () => {
    if (message && !message.is_read) {
      try {
        await api.patch(`/api/messages/${message.id}/`, { is_read: true }); // Added /api/ prefix
        setMessage((prev) => (prev ? { ...prev, is_read: true } : null));
        toast({
          title: 'Success',
          description: 'Message marked as read.',
        });
      } catch (err) {
        setError('Failed to mark message as read.');
        toast({
          title: 'Error',
          description: 'Failed to mark message as read.',
          variant: 'destructive',
        });
      }
    }
  };

  const handleSendReply = async () => {
    if (!id || !replyText.trim()) {
      toast({
        title: 'Error',
        description: 'Reply text cannot be empty.',
        variant: 'destructive',
      });
      return;
    }
    setIsReplying(true);
    try {
      await api.post(`/api/messages/${id}/reply_message/`, { reply_text: replyText });
      toast({
        title: 'Success',
        description: 'Reply sent successfully.',
      });
      setReplyText(''); // Clear reply text on success
      // Optionally, mark message as read after replying
      if (message && !message.is_read) {
        await handleMarkAsRead(); // Mark as read if not already
      }
    } catch (err: any) {
      console.error('Error sending reply:', err);
      toast({
        title: 'Error',
        description: `Failed to send reply: ${err.response?.data?.detail || err.message}`,
        variant: 'destructive',
      });
    } finally {
      setIsReplying(false);
    }
  };

  if (loading) return <div>Loading message...</div>;
  if (error) return <div className="text-red-500">{error}</div>;
  if (!message) return <div className="text-red-500">Message not found.</div>;

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/admin/messages')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle>{message.subject}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {!message.is_read && (
              <Button onClick={handleMarkAsRead} size="sm" variant="outline">
                <MailCheck className="mr-2 h-4 w-4" /> Mark as Read
              </Button>
            )}
            <Badge variant={message.is_read ? "secondary" : "default"}>
              {message.is_read ? 'Read' : 'Unread'}
            </Badge>
          </div>
        </div>
        <CardDescription>
          From: {message.sender_name} (<a href={`mailto:${message.sender_email}`} className="text-blue-600 hover:underline">{message.sender_email}</a>) | Received: {new Date(message.sent_at).toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="prose max-w-none mb-6"> {/* Added mb-6 for spacing */}
          <p>{message.message_body}</p>
        </div>

        {/* Reply Section */}
        <div className="mt-6 border-t pt-6">
          <h3 className="text-lg font-bold mb-3">Send Reply</h3>
          <Textarea
            placeholder="Type your reply here..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={5}
            className="mb-3"
            disabled={isReplying}
          />
          <Button onClick={handleSendReply} disabled={isReplying}>
            {isReplying ? 'Sending...' : (
                <>
                    <Send className="mr-2 h-4 w-4" /> Send Reply
                </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default MessageDetailPage;
