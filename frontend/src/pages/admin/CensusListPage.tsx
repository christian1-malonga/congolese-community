import React, { useEffect, useState } from 'react';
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
import { Download } from 'lucide-react';
import { HiSearch } from 'react-icons/hi'; // Import HiSearch
import { useNavigate } from 'react-router-dom'; // Import useNavigate

interface CensusData {
  id: number;
  nom: string;
  post_nom: string;
  prenom: string;
  date_de_naissance: string;
  lieu_de_naissance: string;
  province_de_residence: string;
  departement: string;
  semestre: string;
  degre: string;
  statut: string;
  student_number: string;
  autre_statut: string;
  numero_de_passeport: string;
  date_expiration_passeport: string;
  maladies: string;
  autre_maladie: string;
  nom_du_pere: string;
  nom_de_la_mere: string;
  numero_de_telephone_du_pere: string;
  numero_de_telephone_de_la_mere: string;
  phone_number: string; // New field
  submitted_at: string;
}

const CensusListPage: React.FC = () => {
  const [submissions, setSubmissions] = useState<CensusData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(''); // New state for search term
  const { toast } = useToast();
  const navigate = useNavigate(); // Initialize useNavigate

  useEffect(() => {
    fetchSubmissions();
  }, [searchTerm]); // Add searchTerm to dependency array

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const response = await api.get<CensusData[]>(`/api/censusdata/?search=${searchTerm}`); // Include search term
      setSubmissions(response.data);
    } catch (err) {
      setError('Failed to fetch census data.');
      toast({
        title: 'Error',
        description: 'Failed to fetch census data.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      // Call the backend's export_excel action
      const response = await api.get('/api/censusdata/export/', {
        responseType: 'blob', // Important for handling file download
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'census_data.xlsx'); // Change file extension
      document.body.appendChild(link);
      link.click(); // Use .click() to trigger download
      link.remove();

      toast({
        title: 'Success',
        description: 'Census data exported successfully to Excel.',
      });
    } catch (err) {
      console.error('Error exporting census data to Excel:', err);
      setError('Failed to export census data to Excel.');
      toast({
        title: 'Error',
        description: 'Failed to export census data to Excel.',
        variant: 'destructive',
      });
    }
  };

  const handleRowClick = (id: number) => {
    navigate(`/admin/census/${id}`); // Navigate to detail page
  };

  if (loading) return <div>Loading census data...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <CardTitle>Census Submissions</CardTitle>
          <div className="relative w-full md:w-auto">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4"
            />
          </div>
          <Button onClick={handleExportExcel} disabled={submissions.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Export to Excel
          </Button>
        </div>
        <CardDescription>View and manage census data submitted by users.</CardDescription>
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <p>No census submissions found.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Post-nom</TableHead>
                  <TableHead>Prénom</TableHead>
                  <TableHead>Submitted At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((submission) => (
                  <TableRow key={submission.id} onClick={() => handleRowClick(submission.id)} className="cursor-pointer hover:bg-gray-100">
                    <TableCell className="font-medium">{submission.nom}</TableCell>
                    <TableCell>{submission.post_nom}</TableCell>
                    <TableCell>{submission.prenom}</TableCell>
                    <TableCell>{new Date(submission.submitted_at).toLocaleDateString()}</TableCell>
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

export default CensusListPage;

