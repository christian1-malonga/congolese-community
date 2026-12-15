import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiStar, HiUserGroup } from 'react-icons/hi';

interface Person {
  key: string;
  name: string;
  title: string;
  image: string; // Direct path to the image
  description?: string;
}

const presidents: Person[] = [
  {
    key: 'felix_tshisekedi',
    name: 'Félix Tshisekedi',
    title: 'President of the Republic (2019 – present)',
    image: '/figures/fatshi.jpeg',
    description: '<p>Félix Tshisekedi, born in 1963, became President of the Republic on January 24, 2019. He is the son of Étienne Tshisekedi, a historical figure of the Congolese opposition. His accession to the supreme magistracy symbolizes an unprecedented <strong class="font-semibold">democratic alternation</strong> in the DRC.</p><p>From the beginning of his mandate, he focused on the <strong class="font-semibold">fight against corruption</strong>, judicial reform, improving education (notably <strong class="font-semibold">free primary education</strong>), and restoring the authority of the State throughout the territory.</p><p>His power is exercised in a complex context, marked by security challenges in the East of the country, high social expectations, and progressive institutional reforms. He also works to strengthen regional and international diplomatic relations. Félix Tshisekedi embodies today a new stage in Congolese political life, focused on democracy, peace, and sustainable development.</p>',
  },
  {
    key: 'joseph_kabila',
    name: 'Joseph Kabila',
    title: 'President of the Republic (2001 – 2019)',
    image: '/figures/kabila.jpeg',
    description: '<p>Joseph Kabila, born in 1971, succeeded his father to the presidency in January 2001, becoming one of the <strong class="font-semibold">youngest heads of state</strong> in the world at the time. His arrival to power opened a period of delicate political transition.</p><p>He played a central role in the peace negotiations that led to the <strong class="font-semibold">official end of the war</strong> and the reunification of the country. In 2006, he became the <strong class="font-semibold">first President elected by universal suffrage</strong> in the DRC, and was re-elected in 2011.</p><p>His long mandate was marked by efforts to rebuild institutions, infrastructure, and the army, but also by criticisms related to governance, human rights, and the controversial extension of his power beyond constitutional deadlines. In 2019, Joseph Kabila ceded power following general elections, marking the <strong class="font-semibold">first peaceful political alternation</strong> in the country\'s history. His reign remains a major turning point in post-conflict DRC.</p>',
  },
  {
    key: 'laurent_desire_kabila',
    name: 'Laurent-Désiré Kabila',
    title: 'President of the Republic (1997 – 2001)',
    image: '/figures/laurent.jpeg',
    description: '<p>Laurent-Désiré Kabila, born in 1939, became President of the Republic on May 17, 1997, after the <strong class="font-semibold">fall of Mobutu\'s regime</strong>. He ended the name Zaïre and restored the name <strong class="font-semibold">Democratic Republic of Congo</strong>.</p><p>His arrival to power symbolized a break with more than three decades of Mobutu\'s regime. He promised the reconstruction of the State, the restoration of national sovereignty, and the end of corruption. However, his regime quickly faced serious challenges, notably the <strong class="font-semibold">Second Congo War</strong>, involving several African countries.</p><p>Laurent-Désiré Kabila was <strong class="font-semibold">assassinated on January 16, 2001</strong> in Kinshasa, marking the brutal end of his mandate in a context of high political and military tension. His death paved the way for the presidency of his son, Joseph Kabila.</p>',
  },
  {
    key: 'mobutu_sese_seko',
    name: 'Mobutu Sese Seko',
    title: 'President of the Republic of Zaire (1965 – 1997)',
    image: '/figures/mobutu.jpeg',
    description: '<p>Mobutu Sese Seko, born in 1930, came to power on November 24, 1965, following a <strong class="font-semibold">coup d\'état</strong>. He established a strong presidential regime and governed the country for <strong class="font-semibold">32 years</strong>, making him one of the longest-serving African leaders.</p><p>In 1971, he renamed the country <strong class="font-semibold">Republic of Zaire</strong> and launched the policy of <strong class="font-semibold">"authenticity"</strong>, encouraging the abandonment of Western names in favor of African names. He centralized power, established a <strong class="font-semibold">single party (the MPR)</strong> and became the dominant figure in Zairian political life.</p><p>His regime was marked by relative institutional stability, but also by <strong class="font-semibold">pronounced authoritarianism</strong>, human rights violations, <strong class="font-semibold">systemic corruption</strong>, and a serious deterioration of the national economy. Despite the support of some Western powers during the Cold War, his power weakened in the 1990s.</p><p>In 1997, weakened politically and militarily, Mobutu was overthrown by the Alliance of Democratic Forces for the Liberation of Congo (AFDL). He died the same year in exile. His reign profoundly marked the political and social history of the country.</p>',
  },
  {
    key: 'joseph_kasavubu',
    name: 'Joseph Kasavubu',
    title: 'First President of the Republic (1960 – 1965)',
    image: '/figures/joseph.jpeg',
    description: '<p>Joseph Kasa-Vubu is the <strong class="font-semibold">first President</strong> of the Republic of Congo (current Democratic Republic of Congo) after the country\'s accession to <strong class="font-semibold">independence on June 30, 1960</strong>. Born in 1917, he is a major figure in the Congolese nationalist movement and one of the founders of <strong class="font-semibold">ABAKO</strong> (Alliance of Bakongo), an influential political party in the struggle for independence.</p><p>His accession to the presidency marked the birth of the sovereign Congolese State. However, his mandate took place in an extremely unstable context: <strong class="font-semibold">institutional crisis</strong> between the President and Prime Minister Patrice Lumumba, secessions of Katanga and South Kasai, military mutinies, and strong international pressures linked to the Cold War.</p><p>Joseph Kasa-Vubu tried to embody moral and constitutional authority in a country under construction. Despite his efforts, persistent political instability weakened his power. In 1965, he was overthrown by a <strong class="font-semibold">military coup</strong> led by General Mobutu. He remains in history as the first head of the independent Congolese State.</p>',
  },
];

const emblematicFigures: Person[] = [
  {
    key: 'therese_kayikwamba',
    name: 'Thérèse Kayikwamba Wagner',
    title: 'Minister of Foreign Affairs',
    image: '/figures/wagner.jpeg',
    description: '<p>Thérèse Kayikwamba Wagner is a Congolese diplomat and politician recognized for her <strong class="font-semibold">commitment to peace</strong>, governance, and international cooperation. She was born in 1982 in Bukavu, in the eastern Democratic Republic of Congo, a region deeply marked by armed conflicts.</p><p>She completed much of her studies abroad, notably in Europe and the United States, where she specialized in international relations and public policy. This international training allowed her to acquire a global vision of the political, security, and diplomatic challenges facing the DRC.</p><p>Before holding governmental positions, Thérèse Wagner worked within international organizations, particularly the United Nations, where she contributed to missions related to conflict prevention and peacebuilding. In 2023, she was appointed <strong class="font-semibold">Minister of Foreign Affairs</strong> of the DRC, thus becoming one of the central figures of Congolese diplomacy.</p><p>Her action focuses on strengthening the DRC\'s position on the international scene, defending the country\'s territorial integrity, and seeking diplomatic solutions to conflicts in eastern Congo. She embodies a <strong class="font-semibold">new generation of Congolese leaders</strong>, technocrats, and open to the world.</p>',
  },
  {
    key: 'denis_mukwege',
    name: 'Dr Denis Mukwege',
    title: 'Nobel Peace Prize',
    image: '/figures/denis.jpeg',
    description: '<p>Dr. Denis Mukwege is one of the most respected Congolese personalities internationally. He was born on March 1, 1955, in Bukavu. A gynecologist, he is globally renowned for his fight on behalf of <strong class="font-semibold">women victims of sexual violence</strong> in wartime.</p><p>After studying medicine in Burundi and specializing in gynecology in France, Denis Mukwege returned to the DRC where he founded the <strong class="font-semibold">Panzi Hospital</strong> in Bukavu in 1999. This hospital became a reference center for the medical, psychological, and social care of women victims of rape, often used as a weapon of war in the conflicts in eastern Congo.</p><p>Beyond his medical work, Denis Mukwege is a fervent defender of human rights. He relentlessly denounces impunity, the illegal exploitation of natural resources, and violence perpetrated against civilians. His commitment has earned him numerous threats, but also major international recognition.</p><p>In 2018, he received the <strong class="font-semibold">Nobel Peace Prize</strong>, jointly with Nadia Murad, for his efforts to end the use of sexual violence as a weapon of war. Denis Mukwege is today an influential moral and political figure, often cited as an essential voice for the future and justice in the DRC.</p>',
  },
  {
    key: 'patrice_lumumba',
    name: 'Patrice Emery Lumumba',
    title: 'Hero of Independence',
    image: '/figures/patrice.jpeg',
    description: '<p>Patrice Emery Lumumba is one of the most emblematic figures in the history of the Democratic Republic of Congo and <strong class="font-semibold">Pan-Africanism</strong>. He was born on July 2, 1925, in Onalua, in the current Sankuru province.</p><p>A brilliant self-taught man, Lumumba engaged very early in the political struggle against Belgian colonialism. He founded in 1958 the Congolese National Movement (MNC), a political party advocating national unity, immediate independence, and the sovereignty of the Congolese people.</p><p>In 1960, after Congo\'s independence, Patrice Lumumba became the <strong class="font-semibold">first head of government</strong> of the country. His famous speech of June 30, 1960, delivered before the King of the Belgians, marked history by its courageous denunciation of the abuses of colonialism.</p><p>However, his mandate was short-lived. A victim of internal rivalries and foreign interference in the context of the Cold War, Lumumba was arrested and then <strong class="font-semibold">assassinated on January 17, 1961</strong>. His death made him a <strong class="font-semibold">martyr in the struggle for independence</strong> and African dignity.</p><p>Today, Patrice Emery Lumumba remains a powerful symbol of resistance, African nationalism, and the fight for justice and the sovereignty of peoples.</p>',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export const RDCTimelinePage = () => {
  const { t } = useTranslation();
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
              {t('rdc_timeline.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('rdc_timeline.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Présidents de la RDC Section */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              <HiUserGroup className="inline-block mr-3 text-congo-blue" />
              {t('rdc_timeline.presidents_title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('rdc_timeline.presidents_desc')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col gap-12 lg:gap-16"
          >
            {presidents.map((person, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-center bg-card rounded-xl shadow-card border border-border overflow-hidden"
              >
                <div className="md:col-span-1 h-full">
                  <img
                    src={person.image}
                    alt={t('rdc_timeline.people.' + person.key + '.name', { defaultValue: person.name })}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="md:col-span-2 p-6 md:p-8">
                  <h3 className="text-2xl lg:text-3xl font-heading font-bold text-foreground mb-2">
                    {t('rdc_timeline.people.' + person.key + '.name', { defaultValue: person.name })}
                  </h3>
                  <p className="text-congo-yellow text-md font-medium mb-4">
                    {t('rdc_timeline.people.' + person.key + '.title', { defaultValue: person.title })}
                  </p>
                  {person.description && (
                    <p
                      className="text-muted-foreground leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: t('rdc_timeline.people.' + person.key + '.description', { defaultValue: person.description }) }}
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Figures Emblématiques Section */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              <HiStar className="inline-block mr-3 text-congo-yellow" />
              {t('rdc_timeline.figures_title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('rdc_timeline.figures_desc')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col gap-12 lg:gap-16"
          >
            {emblematicFigures.map((person, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-center bg-card rounded-xl shadow-card border border-border overflow-hidden"
              >
                <div className="md:col-span-1 h-full">
                  <img
                    src={person.image}
                    alt={t('rdc_timeline.people.' + person.key + '.name', { defaultValue: person.name })}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="md:col-span-2 p-6 md:p-8">
                  <h3 className="text-2xl lg:text-3xl font-heading font-bold text-foreground mb-2">
                    {t('rdc_timeline.people.' + person.key + '.name', { defaultValue: person.name })}
                  </h3>
                  <p className="text-congo-yellow text-md font-medium mb-4">
                    {t('rdc_timeline.people.' + person.key + '.title', { defaultValue: person.title })}
                  </p>
                  {person.description && (
                    <p
                      dangerouslySetInnerHTML={{ __html: t('rdc_timeline.people.' + person.key + '.description', { defaultValue: person.description }) }}
                      className="text-muted-foreground leading-relaxed"
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </div>
  );
};


