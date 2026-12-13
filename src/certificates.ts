type Certificate = {
  title: string;
  file: string;
  verificationUrl?: string;
};

export const certificates: Certificate[] = [
  { title: 'ROOT ACCESS | Certificado de asistencia', file: 'root-access.webp' },
  { title: 'Claude Academy: Claude Code in action', file: 'claude-code-in-action.webp' },
  { title: 'Claude Academy: Claude Code 101', file: 'claude-code-101.webp' },
  { title: 'Las Patentes en la Academia', file: 'patentes-en-la-academia.webp' },
  { title: 'ADVANCED TWO 11:00-13:00 CICLO 3 2025', file: 'advanced-two.webp' },
  {
    title: 'Computer Hardware Basics',
    file: 'computer-hardware-basics.webp',
    verificationUrl: 'https://www.credly.com/badges/66e479c2-6120-4a27-be8f-1e4899a1a1ed',
  },
  { title: 'Fundamentos y Tendencias de la Inteligencia Artificial (JISIC 2025)', file: 'jisic-2025.webp' },
];
