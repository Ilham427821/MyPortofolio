export const PROFILE = {
  shortName: 'Ilham',
  fullName: 'M.S.Ilham',
  helloText: "hello, it's",
  tagline: 'Politeknik Negeri Pontianak · Magang di PTPN IV Regional V Kalimantan Barat',
  roleSummary: 'Website · Game Development · 3D Asset · Cybersecurity',
  campus: 'Politeknik Negeri Pontianak',
  internship: 'PTPN IV Regional V Kalimantan Barat',
  location: 'Pontianak, Kalimantan Barat, Indonesia',
  bioPrimary:
    'Saya Muhamad Syafarudin Ilham, mahasiswa Politeknik Negeri Pontianak yang sedang menjalani program magang di PTPN IV Regional V Kalimantan Barat. Saya senang menggabungkan rekayasa perangkat lunak, visual interaktif, dan keamanan sistem dalam setiap karya digital.',
  bioSecondary:
    'Berpengalaman membangun website modern, mengembangkan mekanik game, memproduksi 3D asset bergaya stylized maupun real-time, serta mengeksplorasi praktik cybersecurity untuk memastikan sistem berjalan aman dan andal.',
  contact: {
    email: 'msiofficialakun@gmail.com',
    github: 'https://github.com/',
    linkedin: 'https://linkedin.com/',
    instagram: 'https://instagram.com/',
  },
};

export const TIMELINE = [
  {
    period: 'Magang / Internship',
    title: 'PTPN IV Regional V Kalimantan Barat',
    subtitle: 'Peserta Magang — Teknologi Informasi & Digitalisasi',
    description:
      'Berkontribusi dalam dukungan operasional IT, pengembangan serta pemeliharaan solusi berbasis web, pengelolaan kebutuhan aset digital, dan penerapan standar keamanan informasi di lingkungan perusahaan perkebunan PTPN IV Regional V Kalimantan Barat.',
    tags: ['Web Systems', 'IT Support', 'Digital Operations', 'Information Security'],
  },
  {
    period: 'Pendidikan / Campus',
    title: 'Politeknik Negeri Pontianak',
    subtitle: 'Mahasiswa Vokasi — Teknologi & Rekayasa Digital',
    description:
      'Mendalami pengembangan aplikasi web, pemrograman interaktif untuk game development, produksi model 3D, serta dasar-dasar keamanan jaringan dan aplikasi melalui proyek akademik maupun eksplorasi mandiri.',
    tags: ['Software Engineering', 'Game Dev', '3D Modeling', 'Cybersecurity'],
  },
];

export const EXPERTISE = [
  {
    num: '01',
    id: 'website',
    title: 'Website Development',
    summary:
      'Merancang dan membangun website responsif, cepat, dan interaktif — dari antarmuka editorial hingga aplikasi web dinamis.',
    skills: ['ReactJS', 'JavaScript', 'HTML & CSS', 'WebGL / Shaders', 'Responsive UI'],
  },
  {
    num: '02',
    id: 'game',
    title: 'Game Development',
    summary:
      'Mengembangkan konsep permainan, logika gameplay, sistem fisika, dan pengalaman interaktif yang imersif bagi pemain.',
    skills: ['Gameplay Programming', 'Level Design', 'Interactive Physics', 'UI Game', 'Prototyping'],
  },
  {
    num: '03',
    id: '3d',
    title: '3D Asset',
    summary:
      'Membuat model 3D, sculpting, texturing, dan lighting yang optimal untuk kebutuhan game engine maupun tampilan web interaktif.',
    skills: ['3D Modeling', 'Stylized & Low-Poly', 'UV & Texturing', 'Lighting & Render', 'Game-Ready Assets'],
  },
  {
    num: '04',
    id: 'cybersecurity',
    title: 'Cybersecurity',
    summary:
      'Menganalisis celah keamanan aplikasi web dan jaringan serta menerapkan langkah pengamanan sistem secara proaktif.',
    skills: ['Web Security', 'Vulnerability Analysis', 'Network Security', 'System Hardening', 'Security Audit'],
  },
];

export const WORKS = [
  {
    id: 'coastal-pond-web',
    category: 'Website',
    year: '2026',
    title: 'Interactive Coastal Seagull Pond',
    summary:
      'Website portofolio interaktif berbasis ReactJS dan WebGL2 dengan simulasi riak air real-time, efek kaustik, burung camar 3D siang/malam, dan ikan koi dinamis.',
    details:
      'Dibangun menggunakan custom GLSL ES 300 fragment & vertex shaders, simulasi tinggi gelombang ping-pong framebuffer, sistem partikel pixel-art untuk cipratan air, serta pergantian atmosfer siang dan malam secara mulus.',
    stack: ['ReactJS', 'WebGL2', 'GLSL Shaders', 'Vite', 'Canvas 2D'],
    accent: '#4ea8c4',
  },
  {
    id: 'web-portal',
    category: 'Website',
    year: '2025',
    title: 'Sistem Informasi & Web Portal',
    summary:
      'Pengembangan antarmuka web modern dan terstruktur untuk pengelolaan data, pelaporan, serta akses informasi yang cepat dan responsif.',
    details:
      'Berfokus pada arsitektur komponen yang bersih, navigasi intuitif di desktop maupun perangkat mobile, serta praktik keamanan input dan otentikasi dasar pada sisi aplikasi web.',
    stack: ['React', 'JavaScript', 'REST API', 'Modern CSS'],
    accent: '#3b82c4',
  },
  {
    id: 'game-prototype',
    category: 'Game Dev',
    year: '2025',
    title: 'Interactive Game Prototype',
    summary:
      'Pengembangan prototipe game dengan kontrol responsif, interaksi objek dinamis, AI sederhana, dan atmosfer lingkungan visual kustom.',
    details:
      'Mencakup perancangan mekanik inti, integrasi aset 3D dan audio, optimasi frame rate, serta penyusunan alur permainan dari menu utama hingga skenario level interaktif.',
    stack: ['Game Engine', 'C# / Scripting', 'Physics', 'Level Design'],
    accent: '#6388d6',
  },
  {
    id: 'stylized-3d-pack',
    category: '3D Asset',
    year: '2025',
    title: 'Stylized 3D Environment & Character Assets',
    summary:
      'Pembuatan rangkaian aset 3D bergaya stylized & game-ready lengkap dengan topologi bersih, UV mapping, dan pencahayaan lembut.',
    details:
      'Dirancang untuk kebutuhan integrasi pada game engine maupun media web interaktif, dengan perhatian khusus pada siluet bentuk, efisiensi poligon, dan konsistensi warna siang/malam.',
    stack: ['Blender / 3D', 'Sculpting', 'Texturing', 'Lighting', 'Optimization'],
    accent: '#7c78d4',
  },
  {
    id: 'cybersecurity-lab',
    category: 'Cybersecurity',
    year: '2025',
    title: 'Web & Network Security Assessment',
    summary:
      'Eksplorasi keamanan siber meliputi identifikasi kerentanan aplikasi web, analisis paket jaringan, dan rekomendasi mitigasi berbasis OWASP.',
    details:
      'Mencakup pengujian kontrol akses, validasi input (XSS/SQLi), analisis konfigurasi layanan jaringan, serta dokumentasi langkah hardening untuk memperkuat ketahanan sistem.',
    stack: ['OWASP Top 10', 'Network Analysis', 'Linux', 'Web Hardening'],
    accent: '#2c8c99',
  },
];
