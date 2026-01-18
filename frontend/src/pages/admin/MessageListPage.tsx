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
import { Input } from '@/components/ui/input'; // Import Input
import { useToast } from '@/hooks/use-toast';
import { MailCheck, Trash2, Eye } from 'lucide-react';
import { HiSearch } from 'react-icons/hi'; // Import HiSearch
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
import { Badge } from '@/components/ui/badge';


interface Message {
  id: number;
  sender_name: string;
  sender_email: string;
  subject: string;
  message_body: string;
  is_read: boolean;
  sent_at: string;
}

const MessageListPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(''); // New state for search term
  const { toast } = useToast();

  useEffect(() => {
    fetchMessages();
  }, [searchTerm]); // Add searchTerm to dependency array

  const fetchMessages = async () => {
    try {
      const response = await api.get<Message[]>(`/api/messages/?search=${searchTerm}`); // Include search term
      setMessages(response.data);
    } catch (err) {
      setError('Failed to fetch messages.');
      toast({
        title: 'Error',
        description: 'Failed to fetch messages.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.patch(`/messages/${id}/`, { is_read: true });
      setMessages(messages.map((msg) => (msg.id === id ? { ...msg, is_read: true } : msg)));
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
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/messages/${id}/`);
      setMessages(messages.filter((msg) => msg.id !== id));
      toast({
        title: 'Success',
        description: 'Message deleted successfully.',
      });
    } catch (err) {
      setError('Failed to delete message.');
      toast({
        title: 'Error',
        description: 'Failed to delete message.',
        variant: 'destructive',
      });
    }
  };

  if (loading) return <div>Loading messages...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <CardTitle>Contact Messages</CardTitle>
          <div className="relative w-full md:w-auto">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by sender or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4"
            />
          </div>
        </div>
        <CardDescription>View and manage messages from your website visitors.</CardDescription>
      </CardHeader>
      <CardContent>
        {messages.length === 0 ? (
          <p>No contact messages found.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sender Name</TableHead>
                  <TableHead>Sender Email</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Received At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messages.map((message) => (
                  <TableRow key={message.id} className={!message.is_read ? 'bg-blue-50/50' : ''}>
                    <TableCell className="font-medium">{message.sender_name}</TableCell>
                    <TableCell>
                      <a href={`mailto:${message.sender_email}`} className="text-blue-600 hover:underline">
                        {message.sender_email}
                      </a>
                    </TableCell>
                    <TableCell>{message.subject}</TableCell>
                    <TableCell>
                      <Badge variant={message.is_read ? "secondary" : "default"}>
                        {message.is_read ? 'Read' : 'Unread'}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(message.sent_at).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Link to={`/admin/messages/${message.id}`}>
                          <Button variant="outline" size="icon">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        {!message.is_read && (
                          <Button variant="outline" size="icon" onClick={() => handleMarkAsRead(message.id)}>
                            <MailCheck className="h-4 w-4" />
                          </Button>
                        )}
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
                                This action cannot be undone. This will permanently delete the message.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(message.id)}>Continue</AlertDialogAction>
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

export default MessageListPage;
