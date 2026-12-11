export const profile = {
  name: 'Harshil Raval',
  role: 'Full Stack Web Developer',
  email: 'harshilraval2015@gmail.com',
  phone: '+919737248676',
  phoneDisplay: '+91 97372 48676',
  resume: '/Harshil_Raval_Resume.pdf',
  linkedin: 'https://www.linkedin.com/in/harshil-raval/',
  github: 'https://github.com/harshilraval2024-pixel',
  location: 'Vadodara, India · Remote-friendly · IST',
  availability: 'Available for full-time & freelance work',
} as const

/** Page order. `nav` marks the ones shown in the header; the command palette lists them all. */
export const sections = [
  { id: 'projects', label: 'Work', nav: true },
  { id: 'experience', label: 'Experience', nav: true },
  { id: 'about', label: 'About', nav: true },
  { id: 'skills', label: 'Skills', nav: false },
  { id: 'contact', label: 'Contact', nav: true },
] as const
