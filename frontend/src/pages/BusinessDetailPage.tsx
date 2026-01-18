
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { API_BASE_URL } from '@/api/api';
import { Business } from '@/pages/BusinessPage'; // Reuse the Business type
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";

const BusinessDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const [business, setBusiness] = useState<Business | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchBusiness = async () => {
            try {
                const response = await api.get<Business>(`/api/businesses/${id}/`);
                setBusiness(response.data);
            } catch (err) {
                setError('Failed to fetch business details.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchBusiness();
    }, [id]);

    if (loading) {
        return <div className="text-center py-10">Loading...</div>;
    }

    if (error) {
        return <div className="text-center py-10 text-red-500">{error}</div>;
    }

    if (!business) {
        return <div className="text-center py-10">Business not found.</div>;
    }
    
    const allMedia = [
        ...(business.images || []).map(img => ({ type: 'image', url: `${API_BASE_URL}${img.image}` })),
        ...(business.videos || []).map(vid => ({ type: 'video', url: `${API_BASE_URL}${vid.video}` }))
    ];


    return (
        <div className="flex-grow">
            <section className="bg-blue-600 text-white text-center py-6">
                <h1 className="text-4xl font-bold">{business.name}</h1>
            </section>

            <main className="container mx-auto px-4 py-8">
                <div className="bg-white p-6 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-semibold text-gray-800 mb-4">About Us</h2>
                    <div className="prose max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: business.full_description }} />
                </div>

                {allMedia.length > 0 && (
                    <div className="mt-8">
                        <h2 className="text-2xl font-semibold text-gray-800 mb-4 text-center">Gallery</h2>
                        <Carousel
                            opts={{
                                align: "start",
                                loop: true,
                            }}
                            className="w-full max-w-4xl mx-auto"
                        >
                            <CarouselContent>
                                {allMedia.map((media, index) => (
                                    <CarouselItem key={index} className="md:basis-1/2 lg:basis-1/3 flex justify-center">
                                        <div className="p-1">
                                            <Card>
                                                <CardContent className="flex aspect-square items-center justify-center p-0">
                                                    {media.type === 'image' ? (
                                                        <img src={media.url} alt={`Gallery image ${index + 1}`} className="w-full h-full object-cover rounded-md" />
                                                    ) : (
                                                        <video controls src={media.url} className="w-full h-full object-cover rounded-md" />
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </div>
                                    </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious />
                            <CarouselNext />
                        </Carousel>
                    </div>
                )}
            </main>
        </div>
    );
};

export default BusinessDetailPage;
