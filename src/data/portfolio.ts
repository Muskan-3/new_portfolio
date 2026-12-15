export type SkillGroup = {
  category: string;
  skills: string[];
};

export type Project = {
  title: string;
  description: string;
  tags: string[];
  liveUrl: string;
  githubUrl: string;
  image: string;
};

export type ExperienceItem = {
  role: string;
  company: string;
  period: string;
  details: string;
};

export type SocialLink = {
  label: string;
  href: string;
};

export const portfolio = {
  name: 'Muskan Shrivastava',
  role: 'Full Stack Developer',
  status: ['Freelance', 'Open for internships'],
  tagline: 'Crafting beautiful web experiences',
  heroEyebrow: "HELLO! I'M MUSKAN",
  hireHeading: 'ANY TIME HIRE ME!',
  about: [
    'I’m Muskan Shrivastava, a web developer currently pursuing a B.Tech in Information Technology (Cloud specialization) at Alliance University, Bengaluru. I love turning ideas into fast, user-friendly websites — beautiful frontends and cloud-ready backends.',
    'Outside of code, I design visuals with Canva and run digital ads to help projects reach users. I’m detail-oriented, hardworking, and constantly learning to build better web experiences.',
    'I take on freelance projects and I’m open to internships, collaborations, and new opportunities.',
  ],
  portrait: 'profile.jpg',
  skills: [
    {
      category: 'Frontend Development',
      skills: ['HTML5', 'CSS3', 'JavaScript'],
    },
    {
      category: 'Backend Development',
      skills: ['Node.js', 'Express', 'MongoDB', 'API & Communication'],
    },
    { category: 'Database', skills: ['MySQL', 'NoSQL'] },
    {
      category: 'Cloud & DevOps & Platforms for website Development',
      skills: ['AWS', 'Azure', 'Google Cloud', 'Shopify'],
    },
    {
      category: 'Digital Marketing',
      skills: ['Google Ads', 'Meta Ads', 'Canva', 'Figma (Basics)'],
    },
    {
      category: 'Languages',
      skills: ['C', 'C++', 'Java', 'Python'],
    },
  ] satisfies SkillGroup[],
  projects: [
    {
      title: 'KVS Kabaddi Academy',
      description:
        'A dynamic website for a sports academy featuring user login and live updates. Includes dashboards for enrolled students and Razorpay integration for payments and also added dark mode functionality.',
      tags: ['User login', 'Live updates', 'Razorpay', 'Dark mode'],
      liveUrl: 'https://www.kvsacademy.org/',
      githubUrl: 'https://github.com/utsav-18/Kabaddi-Academy',
      image: 'images/project-01.webp',
    },
    {
      title: 'Zorko',
      description:
        'Freelance project Zorko, which is an Indian vegetarian fast-food/quick service restaurant (QSR) brand that also offers franchise chances. Promotes their franchise outlets and runs Google Ads for marketing and growth.',
      tags: ['Vegetarian QSR', 'Franchise promotion', 'Google Ads'],
      liveUrl: 'https://zorkofranchise.in/',
      githubUrl: 'https://github.com/Muskan-3/Zorko',
      image: 'images/project-02.webp',
    },
    {
      title: 'Savitri Dental Hospital & Maxillofacial Centre',
      description:
        'Developed a premium healthcare website using React, TypeScript, Vite, and Tailwind CSS. Built a fully responsive, SEO-optimized platform featuring treatment showcases, before & after galleries, video showcases with hover autoplay, appointment booking, Google Maps integration, and a modern UI/UX focused on delivering an exceptional patient experience across all devices.',
      tags: [
        'React',
        'TypeScript',
        'Vite',
        'Tailwind CSS',
        'Appointment booking',
        'Google Maps',
      ],
      liveUrl: 'https://www.drreemashukla.com',
      githubUrl: 'https://github.com/Muskan-3/Healthcare-website',
      image: 'images/project-03.webp',
    },
    {
      title: 'OptimizeWithArpit',
      description:
        'Designed and developed a modern, high-performance digital marketing website for OptimizeWithArpit using HTML, CSS, and JavaScript. Built a responsive, SEO-friendly interface featuring engaging animations, lead generation sections, service showcases, case studies, and contact integration to help businesses increase their online presence and conversions.',
      tags: ['HTML', 'CSS', 'JavaScript', 'SEO', 'Lead generation'],
      liveUrl: 'https://optimizewitharpit.com/',
      githubUrl: 'https://github.com/utsav-18/The_Portfolio',
      image: 'images/project-04.webp',
    },
    {
      title: 'Mint-Media',
      description:
        'Freelancing project with modern and sleek UI design, promoting digital marketing services.',
      tags: ['Digital marketing', 'UI design'],
      liveUrl: 'https://mindmintmedia.in',
      githubUrl: 'https://github.com/Manish01137/mind-mint-media',
      image: 'images/project-05.webp',
    },
    {
      title: 'Workshop for Excel course',
      description:
        'A creative landing page developed using Node.js, with the functionality of Razorpay integration, timer, etc.',
      tags: ['Node.js', 'Razorpay', 'Timer'],
      liveUrl: 'https://workshop.aayrahtech.com/',
      githubUrl: 'https://github.com/utsav-18/NodeAndRazorpay',
      image: 'images/project-06.webp',
    },
    {
      title: 'Folklane',
      description:
        'Designed and developed a high-performance digital agency website with responsive layouts, modern UI, SEO optimization, and engaging user experience.',
      tags: ['Digital agency', 'Responsive layouts', 'SEO'],
      liveUrl: 'https://www.folklane.in/',
      githubUrl: 'https://github.com/utsav-18/NodeAndRazorpay',
      image: 'images/project-07.webp',
    },
    {
      title: 'NIKS Lubrication Pump Systems',
      description:
        "Designed and developed a professional industrial website for NIKS Lubrication Pump Systems using modern frontend technologies. Built a fully responsive, SEO-optimized platform featuring product showcases, industrial application pages, enquiry forms, certification sections, and an intuitive user experience to strengthen the company's online presence and generate high-quality business leads.",
      tags: [
        'Industrial applications',
        'Product showcases',
        'Enquiry forms',
        'Certification sections',
      ],
      liveUrl: 'https://nikslubrication.in/',
      githubUrl: 'https://github.com/Muskan-3/Industrial_lubrication_system',
      image: 'images/project-08.webp',
    },
  ] satisfies Project[],
  experience: [
    {
      role: 'Frontend Developer',
      company: 'Creative Web Studio',
      period: '2023 - 2024',
      details:
        'Developed pixel-perfect UI components, collaborated with designers, and improved site performance.',
    },
    {
      role: 'Full Stack Developer',
      company: 'Digital Solutions Inc',
      period: '2024 - 2025',
      details:
        'Built responsive web applications, implemented RESTful APIs, and optimized database performance.',
    },
    {
      role: 'Freelance Developer',
      company: 'Self-Employed',
      period: '2025 - Present',
      details:
        'Delivered websites and applications for small businesses and startups, focusing on fast, user-friendly, scalable solutions, and most importantly, fast builds. I have experience with Shopify e-commerce websites and stores.',
    },
  ] satisfies ExperienceItem[],
  education:
    'B.Tech in Information Technology (Cloud specialization) at Alliance University, Bengaluru',
  contact: {
    email: 'shrivastavamuskan05@gmail.com',
    phone: '+91 90655 62136',
    resume:
      'https://muskan-portfolio-mr92.onrender.com/My-Portfolio/fULLsTACK.pdf',
    resumeFile: 'resume.pdf',
    availability:
      'Open to remote internships, freelance projects, and collaborations.',
    socials: [
      { label: 'GitHub', href: 'https://github.com/Muskan-3' },
      {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/muskan-shrivastava-75b9a2250/',
      },
    ] satisfies SocialLink[],
  },
  stats: [
    { value: 2, label: 'Years Freelancing', prefix: '', suffix: '+' },
    { value: 20, label: 'Projects Deployed', prefix: '', suffix: '+' },
    { value: 3, label: 'Roles', prefix: '', suffix: '' },
  ],
  services: [
    'Web Development',
    'Full Stack',
    'Shopify',
    'Cloud',
    'Digital Marketing',
    'UI Design',
  ],
  tickerServices: [
    'Web Development',
    'Full Stack',
    'UI/UX Design',
    'Shopify',
    'Cloud',
    'Digital Marketing',
  ],
  serviceCards: [
    {
      number: '01',
      title: 'Frontend Development',
      description: 'Responsive interfaces with HTML5, CSS3, and JavaScript.',
    },
    {
      number: '02',
      title: 'Backend and Cloud',
      description:
        'Web applications, APIs, databases, and cloud-ready platforms.',
    },
    {
      number: '03',
      title: 'Digital Marketing and Design',
      description:
        'Digital ads and visual design with Google Ads, Meta Ads, Canva, and Figma basics.',
    },
  ],
  cta: {
    title: "Have a project in mind? Let's work together.",
    action: 'Get A Quote',
  },
  footerLine: 'Built with care and lots of coffee.',
} as const;
