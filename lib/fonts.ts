import {
  Amiri,
  Anek_Malayalam,
  Aref_Ruqaa,
  Inter,
  Noto_Serif_Malayalam,
  Source_Serif_4,
} from 'next/font/google';

export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-source-serif',
  display: 'swap',
});

export const anekMalayalam = Anek_Malayalam({
  subsets: ['malayalam'],
  variable: '--font-anek-malayalam',
  display: 'swap',
});

export const notoSerifMalayalam = Noto_Serif_Malayalam({
  subsets: ['malayalam'],
  variable: '--font-noto-serif-malayalam',
  display: 'swap',
});

export const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

export const arefRuqaa = Aref_Ruqaa({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-aref-ruqaa',
  display: 'swap',
});

export const fontVariables = [
  inter.variable,
  sourceSerif.variable,
  anekMalayalam.variable,
  notoSerifMalayalam.variable,
  amiri.variable,
  arefRuqaa.variable,
].join(' ');
