import { Link } from 'react-router-dom';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { HiMail, HiLocationMarker, HiPhone } from 'react-icons/hi';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';
import { useTranslation } from 'react-i18next';



export const Footer = () => {
  const { t } = useTranslation();

  const quickLinks = [
    { name: t('footer.home'), path: '/' },
    { name: t('footer.about'), path: '/about' },
    { name: t('footer.committee'), path: '/committee' },
    { name: t('footer.contact'), path: '/contact' },
    { name: t('footer.census'), path: '/census' },
    { name: 'Guide du nouvel arrivant', path: '/guide' },
    { name: 'Numéros d’urgence', path: '/urgences' },
    { name: 'Calendrier universitaire', path: '/calendrier' },
    { name: 'Soutenir la NEUCA', path: '/soutenir' },
  ];

  const resourceLinks = [
    { name: t('footer.events'), path: '/events' },
    { name: t('footer.news'), path: '/news' },
    { name: t('footer.documents'), path: '/documents' },
    { name: t('footer.faculties'), path: '/faculties' },
  ];

  const moreLinks = [
    { name: t('footer.opportunities'), path: '/opportunities' },
    { name: t('footer.partners'), path: '/partners' },
    { name: 'Témoignages', path: '/temoignages' },
    { name: t('footer.alumni'), path: '/alumni' },
    { name: t('footer.gallery'), path: '/gallery' },
    { name: t('footer.marketplace'), path: '/marketplace' },
    { name: t('footer.services'), path: '/services' },
    { name: t('footer.rdc_heart'), path: '/rdc' },
    { name: t('footer.rdc_timeline'), path: '/rdc-timeline' },
    { name: t('footer.faq'), path: '/faq' },
  ];

  const contactLinks = [
    { name: t('footer.university_name'), icon: HiLocationMarker, type: 'address' },
    { name: 'neucongoleseassociation@gmail.com', icon: HiMail, type: 'email', href: 'mailto:neucongoleseassociation@gmail.com' },
    { name: '+90 533 862 8497', icon: HiPhone, type: 'phone', href: 'tel:+905338628497' },
  ];

  const socialLinks = [
    { icon: FaInstagram, href: 'https://www.instagram.com/neucongoleseassociation1', label: 'Instagram' },
    { icon: FaWhatsapp, href: 'https://wa.me/905338628497', label: 'WhatsApp' },
  ];

  return (
    <footer className="bg-primary text-primary-foreground">
      {/* Congo Stripe Top */}
      <div className="congo-stripe" />
      
      <div className="section-container py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
                <img src={neuCaLogo} alt={t('footer.logo_alt')} className="h-14 object-contain bg-white rounded-full p-1" />
              <div>
                <p className="font-heading font-bold">{t('footer.brand_community_name')}</p>
                <p className="text-sm text-primary-foreground/70">{'NEU'}</p>
              </div>
            </div>
            <p className="text-primary-foreground/80 text-sm leading-relaxed mb-6">
              {t('footer.brand_tagline')}
            </p>
            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-congo-blue transition-colors duration-300"
                >
                  <social.icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.quick_links')}</h4>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-primary-foreground/70 hover:text-congo-yellow transition-colors duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.resources')}</h4>
            <ul className="space-y-2">
              {resourceLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-primary-foreground/70 hover:text-congo-yellow transition-colors duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* More Links */}
          <div>
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.more_links')}</h4>
            <ul className="space-y-2">
              {moreLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-primary-foreground/70 hover:text-congo-yellow transition-colors duration-200 text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.contact_title')}</h4>
            <ul className="space-y-3">
              {contactLinks.map((item, index) => (
                <li key={index} className="flex items-start gap-3">
                  <item.icon className="w-5 h-5 text-congo-yellow mt-0.5 flex-shrink-0" />
                  {item.type === 'address' ? (
                    <span className="text-primary-foreground/70 text-sm">
                      {item.name}
                    </span>
                  ) : (
                    <a
                      href={item.href}
                      className="text-primary-foreground/70 hover:text-congo-yellow transition-colors text-sm"
                    >
                      {item.name}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>



        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-primary-foreground/10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-primary-foreground/60 text-sm text-center md:text-left">
              {t('footer.copyright', { year: new Date().getFullYear() })}
            </p>
            <div className="flex gap-6 text-sm">
              <Link to="/confidentialite" className="text-primary-foreground/60 hover:text-congo-yellow transition-colors">
                {t('footer.privacy_policy')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};