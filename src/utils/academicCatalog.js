export function normalizeCatalogCode(value) {
  return String(value ?? '').trim().toLowerCase()
}

export function formatDegreeProgramLabel(value, programs = []) {
  if (!value) return ''
  const code = normalizeCatalogCode(value)
  const match = programs.find((item) => normalizeCatalogCode(item.programCode) === code)
  if (match?.programName) return match.programName
  const known = {
    beng: 'Bachelor of Engineering (B.Eng.)',
    bsc: 'Bachelor of Science (B.Sc.)',
    meng: 'Master of Engineering (M.Eng.)',
    msc: 'Master of Science (M.Sc.)',
    phd: 'Doctor of Philosophy (Ph.D.)',
  }
  return known[code] || String(value)
}

export function formatMajorLabel(value, programs = []) {
  if (!value) return ''
  const code = normalizeCatalogCode(value)
  const aliases = {
    digital_technology: 'digital_business_innovation',
    'digital technology for business innovation': 'digital_business_innovation',
    multimedia_technology: 'multimedia_animation',
    'multimedia animation': 'multimedia_animation',
    'multimedia technology and animation': 'multimedia_animation',
    'digital communication engineering': 'digital_communication_engineering',
  }
  const lookupCode = aliases[code] || code
  for (const program of programs) {
    const major = (program.majors || []).find((item) =>
      normalizeCatalogCode(item.majorCode) === lookupCode || normalizeCatalogCode(item.majorName) === code
    )
    if (major?.majorName) return major.majorName
  }
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}
