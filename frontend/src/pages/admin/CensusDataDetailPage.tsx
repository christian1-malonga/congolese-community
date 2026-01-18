import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '@/api/api';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button'; // Add Button import
import { Download } from 'lucide-react'; // Add Download icon import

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

const CensusDataDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [censusData, setCensusData] = useState<CensusData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const fetchCensusData = async () => {
            try {
                setLoading(true);
                const response = await api.get<CensusData>(`/api/censusdata/${id}/`);
                setCensusData(response.data);
            } catch (err) {
                setError('Failed to fetch census data details.');
                toast({
                    title: 'Error',
                    description: 'Failed to fetch census data details.',
                    variant: 'destructive',
                });
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchCensusData();
        }
    }, [id, toast]);

    const handleExportSingleExcel = async () => {
        if (!id) return;
        try {
            const response = await api.get(`/api/censusdata/${id}/export_single_excel/`, {
                responseType: 'blob', // Important for handling file download
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `census_data_${censusData?.nom}_${censusData?.post_nom}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast({
                title: 'Success',
                description: 'Census data exported successfully to Excel.',
            });
        } catch (err) {
            console.error('Error exporting single census data to Excel:', err);
            toast({
                title: 'Error',
                description: 'Failed to export census data to Excel.',
                variant: 'destructive',
            });
        }
    };

    if (loading) return <div>Loading census data details...</div>;
    if (error) return <div className="text-red-500">{error}</div>;
    if (!censusData) return <div>No census data found.</div>;

    const displayField = (label: string, value: string | number | null | undefined) => {
        if (!value) return null;
        return (
            <div className="mb-2">
                <span className="font-semibold">{label}:</span> {value}
            </div>
        );
    };

    return (
        <div className="container mx-auto p-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Census Details</CardTitle>
                        <CardDescription>Complete information of the census record.</CardDescription>
                    </div>
                    <Button onClick={handleExportSingleExcel} disabled={!censusData}>
                        <Download className="mr-2 h-4 w-4" /> Export to Excel
                    </Button>
                </CardHeader>
                <CardContent>
                    <h3 className="text-lg font-bold mb-4">Personal Information</h3>
                    {displayField('Last Name', censusData.nom)}
                    {displayField('Other Name', censusData.post_nom)}
                    {displayField('First Name', censusData.prenom)}
                    {displayField('Date of Birth', censusData.date_de_naissance)}
                    {displayField('Place of Birth', censusData.lieu_de_naissance)}
                    {displayField('Province of Residence', censusData.province_de_residence)}
                    {displayField('Phone Number', censusData.phone_number)}

                    <h3 className="text-lg font-bold mb-4 mt-6">Academic / Professional Information</h3>
                    {displayField('Department', censusData.departement)}
                    {displayField('Semester', censusData.semestre)}
                    {displayField('Degree', censusData.degre)}
                    {displayField('Status', censusData.statut)}
                    {censusData.student_number && displayField("Student Number", censusData.student_number)}
                    {censusData.autre_statut && displayField('Other Status', censusData.autre_statut)}

                    <h3 className="text-lg font-bold mb-4 mt-6">Documents</h3>
                    {displayField('Passport Number', censusData.numero_de_passeport)}
                    {displayField('Passport Expiration Date', censusData.date_expiration_passeport)}

                    <h3 className="text-lg font-bold mb-4 mt-6">Health</h3>
                    {displayField('Illnesses', censusData.maladies)}
                    {censusData.autre_maladie && displayField('Other Illness', censusData.autre_maladie)}

                    <h3 className="text-lg font-bold mb-4 mt-6">Parents</h3>
                    {displayField('Father\'s Name', censusData.nom_du_pere)}
                    {displayField('Mother\'s Name', censusData.nom_de_la_mere)}
                    {displayField('Father\'s Phone Number', censusData.numero_de_telephone_du_pere)}
                    {displayField('Mother\'s Phone Number', censusData.numero_de_telephone_de_la_mere)}

                    <h3 className="text-lg font-bold mb-4 mt-6">Other Information</h3>
                    {displayField('Submitted On', new Date(censusData.submitted_at).toLocaleString())}
                </CardContent>
            </Card>
        </div>
    );
};

export default CensusDataDetailPage;
