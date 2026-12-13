import { AudioLines, BookOpen, Code2, Gamepad2, Globe2, Heart, Orbit, PawPrint, Trophy } from '@lucide/astro';
import githubConfig from './github.config.json';

export type Experience = {
  title: string;
  organization: string;
  date?: string;
  url?: string;
  image?: { path: string; alt: string };
  type: 'Certificación' | 'Curso' | 'Congreso' | 'Hackatón' | 'Evento' | 'Logro académico';
};

const github = `https://github.com/${githubConfig.username}`;
const spotify = 'https://open.spotify.com/user/geuw27st3zfotkjt9wmljnudn';

export const profile = {
  linktree: 'https://linktr.ee/BaldeonAriel',
  name: 'Ariel Baldeón',
  displayName: { first: 'Ariel', last: 'Baldeón' },
  fullName: 'Ariel Geovanny Baldeon Cervantes',
  initials: 'AB',
  location: 'Ecuador',
  age: 21,
  role: 'Estudiante de Ingeniería de Software',
  motto: 'Per aspera, ad astra.',
  email: 'ariel_baldeon@hotmail.com',
  discord: 'ari910',
  github,
  spotify,
  cv: null as { path: string } | null,
  spotifyPlaylistUrl: null as string | null,
  about: [
    'Holaaa :D Soy Ariel y estudio Ingeniería de Software en la Escuela Politécnica Nacional en Ecuador. Me gusta crear apps que resuelvan problemas del día a día, de hecho, ahora estoy trabajando en un proyecto personal llamado MiDia para organizar tareas, tiempo y finanzas en un solo lugar.',
    'Aquí reúno mis proyectos, lo que voy aprendiendo y los eventos en los que participo. Fuera del código, disfruto jugar baloncesto y con mi gata, leer libros sobre ciencia ficción, jugar videojuegos y pasar tiempo con mis seres queridos.',
    'A continuación podrán ver un poco más sobre mi:',
  ],
};

export const socials = [
  { key: 'github', label: 'GitHub', url: github },
  { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/ariel-geovanny-baldeon-cervantes-b1b216397/' },
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/ariel_c910/' },
  { key: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@arielc910' },
  { key: 'spotify', label: 'Spotify', url: spotify },
  { key: 'discord', label: 'Discord', copy: profile.discord },
] as const;

export const interests = [
  { label: 'Baloncesto', icon: Trophy },
  { label: 'Videojuegos', icon: Gamepad2 },
  { label: 'Gatos', icon: PawPrint, mascot: true },
  { label: 'Música pop', icon: AudioLines },
  { label: 'Ciencia ficción', icon: Orbit },
  { label: 'Lectura', icon: BookOpen },
  { label: 'Tecnología', icon: Code2 },
  { label: 'Actualidad internacional', icon: Globe2 },
  { label: 'Tiempo con mis seres queridos', icon: Heart },
];
export const experiences: Experience[] = [];
export const confirmedTechnologies: string[] = [];

export const education = [
  { title: 'Ingeniería de Software', organization: 'Escuela Politécnica Nacional' },
  { title: 'Programa GCI', organization: 'Universidad de Tokio', status: 'En curso' },
];
