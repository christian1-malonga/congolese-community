import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HiUsers, HiGlobeAlt, HiHeart, HiLightBulb, HiAcademicCap, HiCalendar } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import api from '../api/api'; // Import the API utility
import aboutUsImage from '../../about_picture/photo about.jpeg'; // Import the new about image
// Motion variants used by framer-motion sections
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

export const AboutPage = () => {
  const { t } = useTranslation();
  const [pageContent, setPageContent] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const stats = [
    { icon: HiUsers, value: '200+', label: 'Active members' },
    { icon: HiCalendar, value: '10+', label: 'Events per year' },
    { icon: HiAcademicCap, value: '20+', label: 'Faculties represented' },
    { icon: HiGlobeAlt, value: '7+', label: 'Years of existence' },
  ];

  const values = [
    {
      icon: HiHeart,
      title: 'Solidarity',
      description: 'We support one another and build community.',
    },
    {
      icon: HiLightBulb,
      title: 'Excellence',
      description: 'We pursue academic and personal growth.',
    },
    {
      icon: HiUsers,
      title: 'Unity',
      description: 'We promote unity and inclusiveness among students.',
    },
    {
      icon: HiGlobeAlt,
      title: 'Openness',
      description: 'We welcome collaboration and cultural exchange.',
    },
  ];

  const timeline = [
    { year: '2019', title: 'Foundation Year', description: 'The Congolese Community of Near East University was officially established, marking the beginning of unity, representation, and cultural identity among Congolese students.' },
    { year: '2019–2022', title: 'Period of Instability', description: 'The community experienced organizational challenges and instability, leading to a temporary slowdown in activities and engagement.' },
    { year: '2023', title: 'Revival and Rebuilding', description: 'The community was revitalized under the leadership of Mr. Henock Ngitukukulu, who restored structure, motivation, and continuity.' },
    { year: '2025 – Present', title: 'Growth and Stability', description: 'Since 2025, the community has been led by Mr. Christian Malonga as President, focusing on stability, development, student involvement, and long-term vision.' },
  ];

  useEffect(() => {
    const fetchPageContent = async () => {
      try {
        setLoading(true);
        // Assuming we fetch all pages and then filter by title "About"
        const response = await api.get('/content/pages/');
        const pages = (Array.isArray(response.data) && response.data) || (response.data && Array.isArray(response.data.results) && response.data.results) || [];
        const aboutPage = pages.find((page: any) => page.title === 'About');
        if (aboutPage) {
          setPageContent(aboutPage);
        } else {
          // Fallback to hardcoded content if not found
          setPageContent({
            title: 'About Us',
            content: `<p class="mb-4">Our mission is to cultivate a vibrant, united, and forward-looking community that reflects the strength and diversity of the Democratic Republic of Congo. We strive to offer every Congolese student a welcoming space where connection, culture, and growth come naturally.</p><p class="mb-2"><strong>We are dedicated to:</strong></p><ul class="list-disc ml-6 mb-4"><li>Creating a supportive environment where students feel at home, valued, and connected.</li><li>Celebrating and sharing Congolese culture through meaningful cultural, educational, and social engagements on campus.</li><li>Encouraging academic excellence and personal development by providing guidance, collaboration, and opportunities for leadership.</li><li>Promoting solidarity and well-being, ensuring that each member has someone to rely on emotionally, socially, and when needed, financially.</li><li>Building bridges within Near East University, contributing positively to campus life and fostering intercultural understanding.</li></ul><p><em>As ambassadors of the DRC at Near East University, we commit to unity, dignity, and progress. Together we are shaping a community that inspires, uplifts, and leaves a lasting impact.</em></p>`,
          });
        }
      } catch (err) {
        console.error("Error fetching About page content:", err);
        setError('Failed to load About page.');
        // Fallback to hardcoded content on error
        setPageContent({
            title: 'About Us',
            content: `<p class="mb-4">Our mission is to cultivate a vibrant, united, and forward-looking community that reflects the strength and diversity of the Democratic Republic of Congo. We strive to offer every Congolese student a welcoming space where connection, culture, and growth come naturally.</p><p class="mb-2"><strong>We are dedicated to:</strong></p><ul class="list-disc ml-6 mb-4"><li>Creating a supportive environment where students feel at home, valued, and connected.</li><li>Celebrating and sharing Congolese culture through meaningful cultural, educational, and social engagements on campus.</li><li>Encouraging academic excellence and personal development by providing guidance, collaboration, and opportunities for leadership.</li><li>Promoting solidarity and well-being, ensuring that each member has someone to rely on emotionally, socially, and when needed, financially.</li><li>Building bridges within Near East University, contributing positively to campus life and fostering intercultural understanding.</li></ul><p><em>As ambassadors of the DRC at Near East University, we commit to unity, dignity, and progress. Together we are shaping a community that inspires, uplifts, and leaves a lasting impact.</em></p>`,
          });
      } finally {
        setLoading(false);
      }
    };
    fetchPageContent();
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  // Helper to render content with line breaks (simple markdown/rich text parsing could be added later)
  const renderContent = (text: string) => {
    return text.split('\n').map((paragraph, index) => (
      <p key={index} className="text-muted-foreground mb-6 text-left">
        {paragraph}
      </p>
    ));
  };


  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {pageContent?.title || t('about_page.hero.title_fallback')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Learn about our mission, community, and activities.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="relative">
                <img
                  src={aboutUsImage}
                  alt={'About our community'}
                  className="rounded-2xl shadow-xl w-full"
                />
                <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-congo-green/20 rounded-2xl -z-10" />
                <div className="absolute -top-6 -left-6 w-24 h-24 bg-congo-yellow/20 rounded-2xl -z-10" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
                <span className="text-gradient">{t('Our Mission')}</span>
              </h2>
              {pageContent && <div dangerouslySetInnerHTML={{ __html: pageContent.content }} className="text-muted-foreground text-left" />}
              {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
              <Link to="/contact">
                <Button variant="hero" size="lg">
                  Join us
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section (Hardcoded for now, assuming dynamic stats are complex) */}
      <section className="py-16 lg:py-20 bg-secondary/30">
        <div className="section-container">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="text-center p-6 bg-card rounded-xl shadow-card border border-border"
              >
                <div className="w-14 h-14 rounded-xl bg-congo-green/10 flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-7 h-7 text-congo-green" />
                </div>
                <p className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-1">
                  {stat.value}
                </p>
                <p className="text-muted-foreground text-sm">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Values Section (Hardcoded for now) */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              Our Values
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              What we stand for as a student community.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {values.map((value, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="p-6 bg-card rounded-xl shadow-card border border-border card-hover text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-congo-green/10 flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-8 h-8 text-congo-green" />
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-2">
                  {value.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Timeline Section (Hardcoded for now) */}
      <section className="py-16 lg:py-24 bg-hero">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-primary-foreground mb-4">
              Our History
            </h2>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto">
              Highlights from our journey and milestones.
            </p>
          </motion.div>

          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-4 lg:left-1/2 top-0 bottom-0 w-0.5 bg-primary-foreground/20 lg:-translate-x-1/2" />

            <div className="space-y-8">
              {timeline.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className={`relative flex items-center gap-6 ${
                    index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                  }`}
                >
                  {/* Dot */}
                  <div className="absolute left-4 lg:left-1/2 w-4 h-4 bg-congo-yellow rounded-full border-4 border-primary lg:-translate-x-1/2 z-10" />

                  {/* Content */}
                  <div className={`ml-12 lg:ml-0 lg:w-1/2 ${index % 2 === 0 ? 'lg:pr-12 lg:text-right' : 'lg:pl-12'}`}>
                    <div className="bg-primary-foreground/10 backdrop-blur-sm rounded-xl p-6 inline-block">
                      <span className="text-congo-yellow font-bold text-lg">{item.year}</span>
                      <h3 className="text-xl font-heading font-bold text-primary-foreground mt-1">
                        {item.title}
                      </h3>
                      <p className="text-primary-foreground/70 text-sm mt-2">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Spacer for alternating layout */}
                  <div className="hidden lg:block lg:w-1/2" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
              Be part of our story
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              Join our activities and contribute to the community.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/contact">
                  <Button variant="hero" size="xl">
                  Contact us
                </Button>
              </Link>
              <Link to="/committee">
                <Button variant="congo-outline" size="xl">
                  See committee
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
