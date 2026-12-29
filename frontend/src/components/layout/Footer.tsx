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
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-5 lg:gap-12">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
                <img src={neuCaLogo} alt={t('footer.logo_alt')} className="h-14 object-contain bg-white rounded-full p-1" />
              <div>
                <p className="font-heading font-bold">{t('footer.brand_community_name')}</p>
                <p className="text-sm text-primary-foreground/70" translate="no">NEU</p>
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
                  className="h-11 w-11 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-congo-blue transition-colors duration-300"
                >
                  <social.icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.quick_links')}</h4>
            <ul>
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="flex min-h-10 items-center text-sm text-primary-foreground/80 transition-colors duration-200 hover:text-congo-yellow"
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
            <ul>
              {resourceLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="flex min-h-10 items-center text-sm text-primary-foreground/80 transition-colors duration-200 hover:text-congo-yellow"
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
            <ul>
              {moreLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="flex min-h-10 items-center text-sm text-primary-foreground/80 transition-colors duration-200 hover:text-congo-yellow"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="max-lg:col-span-2">
            <h4 className="font-heading font-bold text-lg mb-4">{t('footer.contact_title')}</h4>
            <ul>
              {contactLinks.map((item, index) => (
                <li key={index} className="flex min-h-10 items-center gap-3">
                  <item.icon className="h-5 w-5 flex-shrink-0 text-congo-yellow" />
                  {item.type === 'address' ? (
                    <span className="text-primary-foreground/70 text-sm">
                      {item.name}
                    </span>
                  ) : (
                    <a
                      href={item.href}
                      className="inline-flex min-h-10 min-w-0 items-center break-all text-sm text-primary-foreground/80 transition-colors hover:text-congo-yellow"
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
            <p className="text-primary-foreground/70 text-sm text-center md:text-left">
              {t('footer.copyright', { year: new Date().getFullYear() })}
            </p>
            <div className="flex gap-6 text-sm">
              <Link to="/confidentialite" className="inline-flex min-h-11 items-center text-primary-foreground/80 transition-colors hover:text-congo-yellow">
                {t('footer.privacy_policy')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};