import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiX, HiMail, HiAcademicCap, HiPhone } from 'react-icons/hi';
import {
  FaFlask, FaCalculator, FaBrain, FaGlobe, FaLaptopCode, FaBalanceScale,
  FaHeart, FaPalette, FaLanguage, FaChartLine, FaUsers, FaMicroscope,
  FaCogs, FaLeaf, FaBook, FaBriefcase, FaMusic, FaBuilding, FaFilm, FaDna
} from 'react-icons/fa';
import { type IconType } from 'react-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom'; // Import useNavigate

export const facultyIcons: { [key: string]: IconType } = {  science: FaFlask,
  math: FaCalculator,
  psychology: FaBrain,
  international: FaGlobe,
  computer: FaLaptopCode,
  law: FaBalanceScale,
  health: FaHeart,
  art: FaPalette,
  language: FaLanguage,
  business: FaChartLine,
  social: FaUsers,
  biology: FaMicroscope,
  engineering: FaCogs,
  environment: FaLeaf,
  education: FaBook,
  management: FaBriefcase,
  music: FaMusic,
  architecture: FaBuilding,
  media: FaFilm,
  biotech: FaDna,
};

let departmentIdCounter = 1; // Initialize a counter for department IDs

export const faculties = [
  { id: 1, name: 'Ataturk Faculty of Education', icon: 'education', type: 'social', dean: 'Dr. John Doe', email: 'education@neu.edu', description: 'Dedicated to fostering future educators and advancing pedagogical research.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Focuses on pedagogical approaches and inclusive strategies for teaching students with mental disadvantages, ensuring their effective integration and learning within the educational system.', head: 'Prof. Ayşe Yılmaz', email: 'disadvantaged.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Geography Teaching', description: 'Prepares educators to teach geographical concepts, environmental awareness, and global citizenship, utilizing modern pedagogical methods and field studies.', head: 'Prof. Can Demir', email: 'geography.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Science Teaching', description: 'Trains future science teachers across various disciplines (biology, chemistry, physics), emphasizing hands-on learning, scientific inquiry, and critical thinking.', head: 'Prof. Elif Kaya', email: 'science.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of English Language Teaching', description: 'Develops highly skilled English language teachers proficient in innovative methodologies for language acquisition, linguistics, and cultural studies.', head: 'Prof. Mehmet Öztürk', email: 'english.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Music Education', description: 'Cultivates music educators with expertise in musical theory, performance, history, and pedagogy, preparing them to inspire students in diverse musical environments.', head: 'Prof. Zeynep Arslan', email: 'music.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pre-School Teaching', description: 'Focuses on the comprehensive development of young children (0-6 years), equipping teachers with skills in early childhood education, child psychology, and creative learning.', head: 'Prof. Barış Tekin', email: 'preschool.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Teaching Art', description: 'Educates art teachers to foster creativity, artistic expression, and appreciation in students through various art forms and historical contexts.', head: 'Prof. Gamze Çelik', email: 'art.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Classroom Teaching', description: 'Prepares primary school teachers for multi-disciplinary instruction, classroom management, and child-centered pedagogical approaches.', head: 'Prof. Hakan Erdem', email: 'classroom.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Social Sciences', description: 'Trains educators to teach social studies, sociology, political science, and anthropology, promoting critical understanding of societal structures and global issues.', head: 'Prof. Işıl Güneş', email: 'socialsciences.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of History Teaching', description: 'Focuses on preparing history teachers to engage students with historical events, critical analysis, and understanding the past\'s relevance to the present.', head: 'Prof. Kemal Doğan', email: 'history.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Technology Design Teaching', description: 'Equips teachers with expertise in design thinking, technology integration, and digital literacy, preparing them to guide students in a rapidly evolving technological world.', head: 'Prof. Lale Deniz', email: 'techdesign.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language Teaching', description: 'Trains Turkish language and literature teachers, focusing on linguistic skills, literary analysis, and effective communication in Turkish.', head: 'Prof. Mert Korkmaz', email: 'turkish.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Gifted Education', description: 'Specializes in preparing educators to identify, nurture, and challenge gifted and talented students, developing individualized learning programs.', head: 'Prof. Nihan Yıldız', email: 'gifted.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Adult Education Teaching', description: 'Focuses on the theories and practices of adult learning, preparing educators to design and deliver effective programs for lifelong learning and professional development.', head: 'Prof. Oğuzhan Kaplan', email: 'adult.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Education and Educational Technologies', description: 'Combines computer science with educational pedagogy, training teachers to integrate technology into learning environments and develop digital educational resources.', head: 'Prof. Pınar Aktaş', email: 'computer.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics Teaching for Elementary Schools', description: 'Prepares primary school mathematics teachers, focusing on foundational mathematical concepts, problem-solving skills, and engaging teaching strategies for young learners.', head: 'Prof. Rıza Can', email: 'math.elementary.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics Teaching for Secondary Schools', description: 'Trains secondary school mathematics teachers, specializing in advanced mathematical theories, curriculum development, and methods for fostering analytical thinking.', head: 'Prof. Seda Ekinci', email: 'math.secondary.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Psychological Counselling and Guidance', description: 'Educates counselors to provide psychological support, guidance, and career advice to students, addressing their academic, social, and emotional needs.', head: 'Prof. Tuna Balcı', email: 'psych.counseling.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language & Literature Teaching', description: 'Prepares teachers specializing in Turkish language and literature, emphasizing literary analysis, creative writing, and advanced linguistic studies.', head: 'Prof. Umut Fidan', email: 'turkish.lit.edu@neu.edu' }
    ]
  },
  { id: 2, name: 'Faculty of Dentistry', icon: 'health', type: 'health', dean: 'Dr. Jane Smith', email: 'dentistry@neu.edu', description: 'Providing comprehensive education and training in oral health and dental care.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Dentistry', description: 'Focuses on the comprehensive study and practice of oral health, including diagnosis, treatment, and prevention of diseases of the oral cavity.', head: 'Dr. Jane Smith', email: 'dentistry@neu.edu' }
    ]
  },
  { id: 3, name: 'Faculty of Pharmacy', icon: 'health', type: 'health', dean: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu', description: 'Training future pharmacists and contributing to pharmaceutical science and healthcare.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Basic Sciences', description: 'Focuses on the fundamental scientific principles underpinning pharmaceutical action and drug discovery.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Sciences', description: 'Explores advanced topics in drug development, pharmacology, toxicology, and pharmaceutical analysis.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Technology', description: 'Deals with the formulation, manufacturing, and quality control of pharmaceutical dosage forms and drug delivery systems.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' }
    ]
  },
  { id: 4, name: 'Faculty of Arts and Sciences', icon: 'social', type: 'social', dean: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu', description: 'Offering a diverse range of programs in humanities, social sciences, and natural sciences.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Focuses on pedagogical approaches and inclusive strategies for teaching students with mental disadvantages, ensuring their effective integration and learning within the educational system.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of English Language and Literature', description: 'Explores English language, linguistics, and literary works from various periods and genres.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics', description: 'Provides a strong foundation in pure and applied mathematics, fostering analytical and problem-solving skills.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Molecular Biology and Genetics', description: 'Investigates the molecular mechanisms of life, genetic inheritance, and biotechnological applications.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Translation and Interpretation', description: 'Trains professionals in linguistic and cultural mediation, focusing on written and oral translation techniques.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language and Literature', description: 'Studies Turkish language, literature, culture, and history, enhancing linguistic proficiency and literary analysis.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Psychology', description: 'Examines human behavior, cognition, emotion, and development through scientific research and clinical application.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Geography', description: 'Explores the Earth\'s landscapes, environments, and human societies, emphasizing spatial analysis and environmental issues.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Physics', description: 'Investigates the fundamental laws of nature, matter, and energy, covering classical and modern physics theories.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' }
    ]
  },
  { id: 5, name: 'Faculty of Fine Arts and Design', icon: 'art', type: 'arts', dean: 'Dr. Michael Davis', email: 'fine_arts@neu.edu', description: 'Cultivating creativity and innovation in various artistic and design disciplines.',
    departments: [
      { id: departmentIdCounter++, name: 'Grafik Tasarım Bölümü', description: 'Focuses on visual communication, graphic design principles, and digital media.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Plastik Sanatlar Bölümü (Resim-Heykel-Seramik-Baskı Resim)', description: 'Explores various plastic arts including painting, sculpture, ceramics, and printmaking.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanat ve Tasarım Yüksek Lisans Programı (M.A)', description: 'Advanced studies in art and design leading to a Master of Arts degree.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanat ve Tasarım Doktora Programı (Ph.D)', description: 'Doctoral program for in-depth research and scholarly contributions in art and design.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanatta Yeterlilik Programı', description: 'Proficiency program in art, focusing on advanced artistic practice and theoretical knowledge.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' }
    ]
  },
  { id: 6, name: 'Faculty of Nursing', icon: 'health', type: 'health', dean: 'Dr. Sarah Wilson', email: 'nursing@neu.edu', description: 'Preparing competent and compassionate nursing professionals to meet healthcare demands.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Nursing', description: 'Provides comprehensive education and clinical training to prepare highly skilled and compassionate nursing professionals.', head: 'Dr. Sarah Wilson', email: 'nursing@neu.edu' }
    ]
  },
  { id: 7, name: 'Faculty of Law', icon: 'law', type: 'humanities', dean: 'Dr. David Martinez', email: 'law@neu.edu', description: 'Educating legal minds and contributing to justice and legal scholarship.',
    departments: [
      { id: departmentIdCounter++, name: 'Law - Bachelor\'s Degree', description: 'Comprehensive undergraduate program covering fundamental legal principles, theories, and practices.', head: 'Dr. David Martinez', email: 'law@neu.edu' },
      { id: departmentIdCounter++, name: 'International Law - Bachelor\'s Degree', description: 'Undergraduate program focusing on the legal framework governing international relations, treaties, and global legal issues.', head: 'Dr. David Martinez', email: 'law@neu.edu' }
    ]
  },
  { id: 8, name: 'Faculty of Economics and Administrative Sciences', icon: 'business', type: 'business', dean: 'Dr. Laura Garcia', email: 'economics@neu.edu', description: 'Developing leaders in economics, business, and public administration.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Focuses on pedagogical approaches and inclusive strategies for teaching students with mental disadvantages, ensuring their effective integration and learning within the educational system.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Banking and Accounting', description: 'Provides education in banking operations, financial accounting, auditing, and financial management.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Banking and Finance', description: 'Focuses on financial markets, institutions, investments, and corporate finance.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Business Administration', description: 'Offers a comprehensive curriculum in management, marketing, finance, and human resources for aspiring business leaders.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Information Systems', description: 'Combines computer science with business applications, focusing on data management, systems analysis, and software development.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Economics', description: 'Examines economic theories, policies, and systems, preparing students for careers in economic analysis and research.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of European Union Relations', description: 'Studies the political, economic, and social dynamics of the European Union, including its policies and international relations.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Human Resource Management', description: 'Focuses on talent acquisition, employee development, compensation, and labor relations within organizations.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Insurance and Actuarial Sciences', description: 'Provides specialized knowledge in risk management, insurance principles, and actuarial science for careers in the insurance industry.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of International Business', description: 'Explores global business strategies, international trade, foreign direct investment, and cross-cultural management.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of International Relations', description: 'Analyzes global politics, foreign policy, international organizations, and diplomatic practices.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Management Information Systems', description: 'Integrates business knowledge with information technology to design, implement, and manage effective information systems.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Marketing', description: 'Focuses on market research, consumer behavior, product development, pricing strategies, and promotion.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Political Science', description: 'Examines political systems, ideologies, public policy, and political behavior at local, national, and international levels.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Public Administration', description: 'Prepares students for careers in public service, focusing on public policy, governance, and management of public organizations.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' }
    ]
  },
  { id: 9, name: 'Faculty of Civil and Environmental Engineering', icon: 'engineering', type: 'technology', dean: 'Dr. James Rodriguez', email: 'civil_env@neu.edu', description: 'Focusing on sustainable infrastructure and environmental protection.',
    departments: [
      { id: departmentIdCounter++, name: 'Civil Engineering Department', description: 'Offers comprehensive education in structural engineering, geotechnical engineering, water resources, and transportation.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Environmental Engineering', description: 'Focuses on environmental protection, pollution control, waste management, and sustainable resource development.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Construction Technology (2 years)', description: 'Provides practical skills and theoretical knowledge in construction methods, materials, and project management.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Construction and Technical Drawing Technologies High Technician Program (3 years)', description: 'Advanced program covering construction techniques, technical drawing, CAD, and project supervision.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Traffic and Transportation Engineering', description: 'Specializes in the planning, design, operation, and management of transportation systems to ensure efficient and safe movement of people and goods.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' }
    ]
  },
  { id: 10, name: 'Faculty of Theology', icon: 'social', type: 'social', dean: 'Dr. Maria Hernandez', email: 'theology@neu.edu', description: 'Exploring religious studies, ethics, and interfaith dialogue.',
    departments: [
      { id: departmentIdCounter++, name: 'Theology (with teacher training)', description: 'Offers a comprehensive program in theological studies, including teacher training for religious education.', head: 'Dr. Maria Hernandez', email: 'theology@neu.edu' },
      { id: departmentIdCounter++, name: 'Post-Preparatory Academic Curriculum', description: 'Advanced curriculum for students who have completed preparatory theological studies, focusing on in-depth academic research and specialization.', head: 'Dr. Maria Hernandez', email: 'theology@neu.edu' }
    ]
  },
  { id: 11, name: 'Faculty of Communication', icon: 'media', type: 'arts', dean: 'Dr. Charles Lee', email: 'communication@neu.edu', description: 'Training professionals in media, journalism, public relations, and digital communication.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Cartoon and Animation', description: 'Focuses on creative and technical aspects of cartooning and animation, including character design, storytelling, and digital animation techniques.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Filmmaking and Broadcasting', description: 'Covers all stages of film and television production, from scriptwriting and directing to post-production and broadcasting.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Journalism', description: 'Trains students in news gathering, reporting, editing, and ethical practices across various media platforms.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Visual Communication Design', description: 'Emphasizes graphic design, typography, branding, and multimedia development for effective visual communication.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Radio, Television and Cinema', description: 'Explores the theories and practices of radio, television, and cinema, including production, criticism, and industry analysis.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Public Relations and Publicity', description: 'Focuses on strategic communication, reputation management, media relations, and campaign development for organizations.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' }
    ]
  },
  { id: 12, name: 'Faculty of Architecture', icon: 'architecture', type: 'technology', dean: 'Dr. Jessica Perez', email: 'architecture@neu.edu', description: 'Designing innovative and sustainable built environments.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Architecture (English)', description: 'Offers an international curriculum focusing on architectural design, history, theory, and technology.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture', description: 'Specializes in the design of interior spaces, considering functionality, aesthetics, and user experience.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Architecture (Turkish)', description: 'Provides a comprehensive education in architecture with a curriculum taught in Turkish.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture (Turkish)', description: 'Focuses on interior design principles and practices, with instruction in Turkish.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture (English)', description: 'An English-language program dedicated to the creative and technical aspects of interior space design.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' }
    ]
  },
  { id: 13, name: 'Faculty of Engineering', icon: 'engineering', type: 'technology', dean: 'Dr. Daniel Chen', email: 'engineering@neu.edu', description: 'Advancing knowledge and practice in diverse engineering disciplines.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Industrial Engineering', description: 'Optimizing complex processes, systems, and organizations to improve efficiency and productivity.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mechanical Engineering', description: 'Focuses on the design, analysis, manufacturing, and maintenance of mechanical systems.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Biomedical Engineering', description: 'Applies engineering principles to medicine and biology for healthcare solutions, including medical devices and diagnostic tools.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Automotive Engineering', description: 'Specializes in the design, development, manufacturing, and testing of automobiles and their components.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Bioengineering', description: 'Integrates biological and engineering sciences to develop innovative solutions in healthcare, agriculture, and environmental protection.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mechatronics Engineering', description: 'Combines mechanical engineering, electronics, computer engineering, and control engineering to design and operate intelligent systems.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Electrical and Electronic Engineering', description: 'Covers the study and application of electricity, electronics, and electromagnetism for various systems and devices.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Materials Science and Nanotechnology Engineering', description: 'Focuses on the discovery, design, and application of new materials, including nanoscale structures, for advanced technologies.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Petroleum and Natural Gas Engineering', description: 'Deals with the exploration, extraction, and production of oil and natural gas resources, emphasizing reservoir engineering and sustainable practices.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' }
    ]
  },
  { id: 14, name: 'Faculty of Health Sciences', icon: 'health', type: 'health', dean: 'Dr. Nancy King', email: 'health_sciences@neu.edu', description: 'Promoting health and wellness through education and research in various health fields.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Audiology', description: 'Focuses on the science of hearing, balance, and related disorders, including diagnosis and rehabilitation.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Nutrition and Dietetics', description: 'Provides expertise in food science, human nutrition, and dietetics for health promotion and disease management.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Physiotherapy and Rehabilitation', description: 'Dedicated to restoring movement and function in individuals affected by injury, illness, or disability through physical therapy and rehabilitation techniques.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' }
    ]
  },
  { id: 15, name: 'Faculty of Sports Sciences', icon: 'social', type: 'social', dean: 'Dr. Paul Wright', email: 'sports@neu.edu', description: 'Exploring the science of sport, exercise, and physical education.',
    departments: [
      { id: departmentIdCounter++, name: 'Coaching Education', description: 'Focuses on the theoretical and practical aspects of sports coaching, developing skills in athlete development, training methodologies, and team management.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Physical Education and Sport Teaching', description: 'Prepares educators to teach physical education and sports in schools and other educational settings, emphasizing pedagogical skills and curriculum development.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Recreation', description: 'Explores the planning, organization, and management of recreational activities and programs for diverse populations, promoting healthy and active lifestyles.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Sports Management', description: 'Provides business and management skills tailored for the sports industry, including marketing, finance, event management, and facility operations.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' }
    ]
  },
  { id: 16, name: 'Faculty of Medicine', icon: 'health', type: 'health', dean: 'Dr. Karen Hill', email: 'medicine@neu.edu', description: 'Educating future physicians and contributing to medical research and patient care.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Medicine', description: 'Comprehensive medical education covering various specialties, clinical practice, and research in human health.', head: 'Dr. Karen Hill', email: 'medicine@neu.edu' }
    ]
  },
  { id: 17, name: 'Faculty of Tourism', icon: 'business', type: 'business', dean: 'Dr. Mark Scott', email: 'tourism@neu.edu', description: 'Preparing professionals for the dynamic and global tourism industry.',
    departments: [
      { id: departmentIdCounter++, name: 'Tourism and Hotel Management Two Years Program', description: 'A comprehensive two-year program focusing on operational and management skills in the tourism and hospitality sectors.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' },
      { id: departmentIdCounter++, name: 'Tourism and Hotel Management Undergraduate Programme', description: 'An extensive undergraduate program covering all aspects of tourism and hotel management, preparing students for leadership roles in the industry.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' },
      { id: departmentIdCounter++, name: 'Postgraduate Study (MSc) on Tourism Management', description: 'A master\'s level program designed for advanced study in tourism management, focusing on research, strategic planning, and sustainable tourism development.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' }
    ]
  },
  { id: 18, name: 'Faculty of Veterinary Medicine', icon: 'health', type: 'health', dean: 'Dr. Linda Green', email: 'vet_med@neu.edu', description: 'Training veterinarians and advancing animal health and welfare.',
    departments: [
      { id: departmentIdCounter++, name: 'Basic Veterinary Sciences', description: 'Covers fundamental sciences essential for veterinary medicine, including anatomy, physiology, biochemistry, and genetics of animals.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Preclinical Sciences', description: 'Focuses on the study of veterinary pharmacology, toxicology, pathology, and microbiology, providing foundational knowledge for clinical practice.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Clinical Sciences', description: 'Involves the diagnosis, treatment, and prevention of diseases in various animal species through hands-on clinical training and advanced medical techniques.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Zootechnics and Animal Nutrition', description: 'Studies animal breeding, genetics, and optimal nutritional practices for livestock and companion animals to enhance health and productivity.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Food Hygiene and Technology', description: 'Ensures the safety and quality of food products of animal origin, covering food processing, hygiene standards, and public health regulations.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Focuses on pedagogical approaches and inclusive strategies for teaching students with mental disadvantages, ensuring their effective integration and learning within the educational system.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' }
    ]
  },
  { id: 19, name: 'Faculty of Artificial Intelligence and Informatics', icon: 'computer', type: 'technology', dean: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu', description: 'Pioneering research and education in artificial intelligence and information technology.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Software Engineering', description: 'Focuses on the systematic approach to the design, development, deployment, and maintenance of software systems.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Information Systems', description: 'Combines business knowledge with information technology to design, implement, and manage effective information systems.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Artificial Intelligence Engineering', description: 'Specializes in the development and application of intelligent systems, machine learning, and data science for various engineering problems.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Information Systems Engineering', description: 'Integrates engineering principles with information technology to design and manage complex information systems.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Engineering', description: 'Covers the design, construction, and operation of computer systems, including hardware and software development.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Data Analytics Engineering', description: 'Focuses on collecting, processing, and analyzing large datasets to extract insights and support data-driven decision-making.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Cybersecurity Engineering', description: 'Specializes in protecting computer systems, networks, and data from cyber threats, focusing on security design, analysis, and incident response.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Management Information Systems', description: 'Combines business knowledge with information technology to design, implement, and manage effective information systems.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' }
    ]
  },
  { id: 20, name: 'Faculty of Agriculture', icon: 'environment', type: 'sciences', dean: 'Dr. Betty Baker', email: 'agriculture@neu.edu', description: 'Advancing sustainable agricultural practices and food security.',
    departments: [
      { id: departmentIdCounter++, name: 'Food Engineering Turkish Program', description: 'Comprehensive program in food engineering with instruction in Turkish, covering food processing, safety, and quality control.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Food Engineering English Program', description: 'International program in food engineering with instruction in English, focusing on global food production challenges and solutions.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Landscape Architecture English Program', description: 'English-language program in landscape architecture, focusing on the design and management of outdoor spaces, environmental planning, and sustainable landscape practices.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Animal Science', description: 'Studies the biology, breeding, nutrition, and management of livestock and companion animals for production, health, and welfare.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' }
    ]
  }
];

export const facultyTypes = [
  { value: 'all', label: 'All' },
  { value: 'sciences', label: 'Sciences' },
  { value: 'technology', label: 'Technology' },
  { value: 'business', label: 'Business' },
  { value: 'humanities', label: 'Humanities' },
  { value: 'social', label: 'Social Sciences' },
  { value: 'arts', label: 'Arts' },
  { value: 'health', label: 'Health' },
];

interface FacultyModalProps {
  faculty: typeof faculties[0];
  onClose: () => void;
}

const FacultyModal = ({ faculty, onClose }: FacultyModalProps) => {
  const navigate = useNavigate(); // Add this line
  const IconComponent = facultyIcons[faculty.icon] || HiAcademicCap;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-card rounded-2xl shadow-xl max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-primary p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
              <IconComponent className="w-8 h-8 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-heading font-bold text-primary-foreground">{faculty.name}</h2>
              <span className="text-congo-yellow text-sm font-medium capitalize">
                  {facultyTypes.find((t) => t.value === faculty.type)?.label}
                </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-primary-foreground/20 transition-colors"
          >
            <HiX className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-2">Description</h3>
            <p className="text-muted-foreground leading-relaxed">{faculty.description}</p>
          </div>

          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-3">Direction</h3>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="font-medium text-foreground mb-2">{faculty.dean}</p>
              <div className="space-y-2">
                <a
                  href={`mailto:${faculty.email}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-congo-blue transition-colors text-sm"
                >
                  <HiMail className="w-4 h-4" />
                  {faculty.email}
                </a>
                <a
                  href="tel:+1234567890"
                  className="flex items-center gap-2 text-muted-foreground hover:text-congo-blue transition-colors text-sm"
                >
                  <HiPhone className="w-4 h-4" />
                  +1 (234) 567-890
                </a>
              </div>
            </div>
          </div>

          <Button variant="hero" className="w-full" onClick={() => { navigate('/about'); onClose(); }}>
            Learn More
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};



export const FacultiesPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedFaculty, setSelectedFaculty] = useState(null);

  const filteredFaculties = faculties.filter((faculty) => {
    const matchesSearch = faculty.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faculty.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || faculty.type === selectedType;
    return matchesSearch && matchesType;
  });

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
                            Faculties of Near East University
                          </h1>            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Explore 20 faculties and find your academic path at Near East University
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-secondary/30 border-b border-border sticky top-20 z-30">
        <div className="section-container">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="relative w-full lg:w-80">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search a faculty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex gap-2 flex-wrap justify-center">
              {facultyTypes.map((type) => (
                <Button
                  key={type.value}
                  variant={selectedType === type.value ? 'hero' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedType(type.value)}
                >
                  {type.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Faculties Grid */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredFaculties.map((faculty) => {
                const IconComponent = facultyIcons[faculty.icon] || HiAcademicCap;
                return (
                  <motion.div
                    key={faculty.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-card rounded-xl shadow-card border border-border p-6 cursor-pointer card-hover group text-center"
                    onClick={() => {
                      if (faculty.departments && faculty.departments.length > 0) {
                        navigate(`/faculties/${faculty.id}/departments`);
                      } else {
                        setSelectedFaculty(faculty);
                      }
                    }}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-congo-blue group-hover:text-primary-foreground transition-all duration-300">
                      <IconComponent className="w-8 h-8 text-congo-blue group-hover:text-primary-foreground transition-colors" />
                    </div>
                    <h3 className="font-heading font-bold text-foreground mb-2 group-hover:text-congo-blue transition-colors">
                      {faculty.name}
                    </h3>
                    <p className="text-muted-foreground text-sm line-clamp-2">
                      {faculty.description}
                    </p>
                    <span className="inline-block mt-3 px-3 py-1 bg-secondary rounded-full text-xs font-medium text-muted-foreground capitalize">
                      {facultyTypes.find((t) => t.value === faculty.type)?.label}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {filteredFaculties.length === 0 && (
            <div className="text-center py-16">
              <HiAcademicCap className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg">
                No faculties found for this search.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Faculty Modal */}
      <AnimatePresence>
        {selectedFaculty && (
          <FacultyModal
            faculty={selectedFaculty}
            onClose={() => setSelectedFaculty(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};