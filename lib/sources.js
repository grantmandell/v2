// VERIFIED field names from actual API responses — do not guess field names

export const SOURCES = [
  {
    id: 'wa',
    name: 'Washington',
    abbr: 'WA',
    color: '#185FA5',
    endpoint: 'https://data.wa.gov/resource/m8qx-ubtq.json',
    // Verified fields from rows.csv: businessname, contractorlicensetypecodedesc,
    // address1, city, state, zip, phonenumber, licenseeffectivedate, contractorlicensestatus
    dateField: 'licenseeffectivedate',
    nameField: 'businessname',
    addrField: 'address1',
    cityField: 'city',
    zipField: 'zip',
    phoneField: 'phonenumber',
    emailField: null,
    licTypeField: 'contractorlicensetypecodedesc',
    statusField: 'contractorlicensestatus',
    idField: 'contractorlicensenumber',
    hasDate: true,
    notes: 'WA L&I — 159k+ records, phone included',
  },
  {
    id: 'co',
    name: 'Colorado',
    abbr: 'CO',
    color: '#993C1D',
    endpoint: 'https://data.colorado.gov/resource/7s5z-vewr.json',
    // Verified fields: lastname, firstname, licensetype, licensefirstissuedate,
    // licensestatusdescription, city, state, mailzipcode
    dateField: 'licensefirstissuedate',
    nameField: 'lastname',   // will combine firstname + lastname
    firstNameField: 'firstname',
    addrField: null,
    cityField: 'city',
    zipField: 'mailzipcode',
    phoneField: null,
    emailField: null,
    licTypeField: 'licensetype',
    statusField: 'licensestatusdescription',
    idField: 'licensenumber',
    hasDate: true,
    // CO has individual licenses — EC=Electrical Contractor, PC=Plumbing, ME=Mechanical
    targetTypes: ['EC', 'PC', 'ME', 'JW', 'MP'],
    notes: 'CO DORA — electrical, plumbing, mechanical contractors',
  },
  {
    id: 'or',
    name: 'Oregon',
    abbr: 'OR',
    color: '#3B6D11',
    endpoint: 'https://data.oregon.gov/resource/vhbr-cuaq.json',
    // Verified fields: licnbr, lictype, full_name, addr1, city, state, zipcode,
    // lic_status, expiration_date — NO issue_date, NO phone
    dateField: 'expiration_date',   // use expiration as proxy — filter active only
    nameField: 'full_name',
    addrField: 'addr1',
    cityField: 'city',
    zipField: 'zipcode',
    phoneField: null,
    emailField: null,
    licTypeField: 'lictype',
    statusField: 'lic_status',
    idField: 'licnbr',
    hasDate: false,                 // no issue date — show all active matching types
    notes: 'OR BCD — boiler, electrical, plumbing (no issue date in dataset)',
  },
]

// License type keyword filters
export const ALL_KEYWORDS = [
  'CONSTRUCTION',
  'ELECTRICAL',
  'MECHANICAL',
  'PLUMBING',
  'BOILER',
  'HVAC',
  'EXCAVATION',
  'CRANE',
  'PIPELINE',
  'INDUSTRIAL',
  'REFRIGERATION',
  'SPECIALTY',
  'GENERAL',
]

export const DEFAULT_KEYWORDS = [
  'MECHANICAL', 'ELECTRICAL', 'BOILER', 'CRANE', 'EXCAVATION', 'PIPELINE',
]

// CO license type codes for industrial
const CO_INDUSTRIAL_TYPES = ['EC', 'PC', 'ME', 'JW', 'MP', 'GAS']
// OR license type prefixes for industrial
const OR_INDUSTRIAL_TYPES = ['BB', 'PB', 'EB', 'MB', 'RB', 'GS', 'BK']

export const DAYS_OPTIONS = [
  { label: 'Last 7 days', value: 7 },
  { label: 'Last 30 days', value: 30 },
  { label: 'Last 90 days', value: 90 },
  { label: 'Last 180 days', value: 180 },
  { label: 'All time', value: 3650 },
]

function sinceDate(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().split('T')[0]
}

function buildWhereWA(keywords, daysBack) {
  const datePart = `licenseeffectivedate >= '${sinceDate(daysBack)}'`
  if (!keywords.length) return datePart
  const kwPart = '(' + keywords.map(k =>
    `upper(contractorlicensetypecodedesc) LIKE upper('%${k}%')`
  ).join(' OR ') + ')'
  return `${datePart} AND ${kwPart}`
}

function buildWhereCO(daysBack) {
  const datePart = `licensefirstissuedate >= '${sinceDate(daysBack)}'`
  const typePart = '(' + CO_INDUSTRIAL_TYPES.map(t =>
    `upper(licensetype) LIKE upper('%${t}%')`
  ).join(' OR ') + ')'
  const activePart = `licensestatusdescription = 'Active'`
  return `${datePart} AND ${typePart} AND ${activePart}`
}

function buildWhereOR() {
  // Oregon has no issue date — return active industrial license types
  const typePart = '(' + OR_INDUSTRIAL_TYPES.map(t =>
    `upper(lictype) LIKE upper('%${t}%')`
  ).join(' OR ') + ')'
  return `lic_status = 'Active' AND ${typePart}`
}

export async function fetchSource(src, keywords, daysBack, limit = 300) {
  try {
    let where
    if (src.id === 'wa') where = buildWhereWA(keywords, daysBack)
    else if (src.id === 'co') where = buildWhereCO(daysBack)
    else if (src.id === 'or') where = buildWhereOR()
    else where = `1=1`

    const params = new URLSearchParams({
      '$where': where,
      '$limit': String(limit),
    })
    if (src.hasDate) params.set('$order', `${src.dateField} DESC`)

    const res = await fetch(`${src.endpoint}?${params}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = await res.json()
    return rows.map(r => normalize(r, src))
  } catch (e) {
    return { error: e.message, srcId: src.id }
  }
}

function normalize(r, src) {
  // Build name — CO has firstname/lastname split
  let name = '—'
  if (src.id === 'co') {
    name = [r.firstname, r.lastname].filter(Boolean).join(' ') || '—'
  } else {
    name = r[src.nameField] || '—'
  }

  const addr = [r[src.addrField], r[src.cityField], src.abbr, r[src.zipField]]
    .filter(Boolean).join(', ')

  const dateRaw = src.hasDate ? (r[src.dateField] || '') : ''
  const date = dateRaw ? dateRaw.split('T')[0] : ''
  const daysAgo = date
    ? Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86400000))
    : null

  const phone = r[src.phoneField] || ''
  const cleanPhone = phone.replace(/\D/g, '')

  return {
    id: `${src.id}-${r[src.idField] || Math.random().toString(36).slice(2)}`,
    srcId: src.id,
    srcName: src.name,
    srcAbbr: src.abbr,
    srcColor: src.color,
    name,
    address: addr,
    city: r[src.cityField] || '',
    phone: cleanPhone.length >= 7 ? phone : '',
    email: '',
    licenseType: r[src.licTypeField] || '',
    status: r[src.statusField] || '',
    licenseId: r[src.idField] || '',
    date,
    daysAgo,
  }
}
