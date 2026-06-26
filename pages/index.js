import { useState, useEffect, useCallback } from 'react'
import Head from 'next/head'
import { SOURCES, ALL_KEYWORDS, DEFAULT_KEYWORDS, DAYS_OPTIONS, fetchSource } from '../lib/sources'

const IcoSearch = () => (
  <svg className="sico" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="6.5" cy="6.5" r="4.5"/><path d="m10.5 10.5 3 3"/>
  </svg>
)
const IcoRefresh = ({ spinning }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ animation: spinning ? 'spin .65s linear infinite' : 'none' }}>
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
    <path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
    <path d="M8 16H3v5"/>
  </svg>
)
const IcoDl = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
)
const IcoExt = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
    <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
)

function DaysBadge({ days }) {
  if (days === null) return null
  if (days <= 7) return <span className="dp dp-new">{days === 0 ? 'Today' : `${days}d ago`}</span>
  if (days <= 30) return <span className="dp dp-mid">{days}d ago</span>
  return <span className="dp dp-old">{days}d ago</span>
}

export default function Dashboard() {
  const [records, setRecords]       = useState([])
  const [errors, setErrors]         = useState([])
  const [loading, setLoading]       = useState(false)
  const [activeSrcs, setActiveSrcs] = useState(SOURCES.map(s => s.id))
  const [activeKws, setActiveKws]   = useState(DEFAULT_KEYWORDS)
  const [daysBack, setDaysBack]     = useState(90)
  const [search, setSearch]         = useState('')
  const [sortBy, setSortBy]         = useState('date')
  const [lastUp, setLastUp]         = useState(null)

  const load = useCallback(async () => {
    if (!activeSrcs.length || !activeKws.length) return
    setLoading(true)
    setErrors([])
    const srcs = SOURCES.filter(s => activeSrcs.includes(s.id))
    const results = await Promise.all(srcs.map(s => fetchSource(s, activeKws, daysBack, 300)))
    const all = [], errs = []
    results.forEach((r, i) => {
      if (Array.isArray(r)) all.push(...r)
      else errs.push({ name: srcs[i].name, msg: r.error })
    })
    setRecords(all)
    setErrors(errs)
    setLastUp(new Date())
    setLoading(false)
  }, [activeSrcs, activeKws, daysBack])

  useEffect(() => { load() }, [load])

  // Auto-refresh every 10 minutes
  useEffect(() => {
    const t = setInterval(load, 10 * 60 * 1000)
    return () => clearInterval(t)
  }, [load])

  const toggleSrc = id => setActiveSrcs(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const toggleKw  = kw => setActiveKws(p => p.includes(kw) ? p.filter(x => x !== kw) : [...p, kw])

  const filtered = records.filter(r => {
    if (!search) return true
    const s = search.toLowerCase()
    return r.name.toLowerCase().includes(s) ||
      r.address.toLowerCase().includes(s) ||
      r.phone.toLowerCase().includes(s) ||
      r.email.toLowerCase().includes(s) ||
      r.licenseType.toLowerCase().includes(s)
  }).sort((a, b) => {
    if (sortBy === 'date') return (b.date || '').localeCompare(a.date || '')
    if (sortBy === 'name') return a.name.localeCompare(b.name)
    if (sortBy === 'state') return a.srcName.localeCompare(b.srcName)
    return 0
  })

  const srcCounts   = {}
  filtered.forEach(r => { srcCounts[r.srcId] = (srcCounts[r.srcId] || 0) + 1 })
  const withPhone   = filtered.filter(r => r.phone).length
  const withEmail   = filtered.filter(r => r.email).length
  const thisWeek    = filtered.filter(r => r.daysAgo !== null && r.daysAgo <= 7).length
  const thisMonth   = filtered.filter(r => r.daysAgo !== null && r.daysAgo <= 30).length

  function exportCSV() {
    const h = ['Date', 'Days Ago', 'State', 'Business Name', 'Address', 'Phone', 'Email', 'License Type', 'Status', 'License ID']
    const rows = filtered.map(r =>
      [r.date, r.daysAgo ?? '', r.srcName, r.name, r.address, r.phone, r.email, r.licenseType, r.status, r.licenseId]
        .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
    )
    const blob = new Blob([[h.join(','), ...rows].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `omen-leads-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  return (
    <>
      <Head>
        <title>Omen — Contractor License Leads</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="app">

        <div className="hdr">
          <div className="hdr-top">
            <div>
              <h1>Contractor license leads <em>— Omen</em></h1>
              <p className="hdr-sub">
                New industrial licenses · {SOURCES.filter(s => activeSrcs.includes(s.id)).length} states · auto-refreshes every 10 min
                {lastUp && ` · Last updated ${lastUp.toLocaleTimeString()}`}
              </p>
            </div>
            <span className="live"><span className="live-dot"/>Live</span>
          </div>

          {/* State toggles */}
          <div className="srow">
            {SOURCES.map(s => {
              const on = activeSrcs.includes(s.id)
              const ct = srcCounts[s.id] || 0
              return (
                <button key={s.id} className={`spill ${on ? 'on' : ''}`}
                  style={on ? { backgroundColor: s.color, borderColor: s.color } : {}}
                  onClick={() => toggleSrc(s.id)}
                  title={s.notes}
                >
                  <span className="sdot" style={{ background: on ? 'rgba(255,255,255,.6)' : s.color }}/>
                  {s.name}
                  {ct > 0 && <span className="sct">({ct})</span>}
                </button>
              )
            })}
          </div>

          {/* Keyword toggles */}
          <div className="krow">
            <span className="klbl">License types:</span>
            {ALL_KEYWORDS.map(kw => (
              <button key={kw} className={`kw ${activeKws.includes(kw) ? 'on' : ''}`} onClick={() => toggleKw(kw)}>
                {kw}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="stats">
          <div className="stat"><div className="stat-l">Total leads</div><div className="stat-v">{loading ? '—' : filtered.length}</div></div>
          <div className="stat"><div className="stat-l">This week</div><div className="stat-v">{loading ? '—' : thisWeek}</div></div>
          <div className="stat"><div className="stat-l">This month</div><div className="stat-v">{loading ? '—' : thisMonth}</div></div>
          <div className="stat"><div className="stat-l">With phone</div><div className="stat-v">{loading ? '—' : withPhone}</div></div>
          <div className="stat"><div className="stat-l">With email</div><div className="stat-v">{loading ? '—' : withEmail}</div></div>
          <div className="stat"><div className="stat-l">States live</div><div className="stat-v">{activeSrcs.length}</div></div>
        </div>

        {/* Controls */}
        <div className="ctrl">
          <div className="srch">
            <IcoSearch/>
            <input type="text" placeholder="Search name, address, phone, license type..."
              value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          <select className="sel" value={daysBack} onChange={e => setDaysBack(Number(e.target.value))}>
            {DAYS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select className="sel" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="state">By state</option>
          </select>
          <button className="btn btn-p" onClick={load} disabled={loading}>
            <IcoRefresh spinning={loading}/> {loading ? 'Loading...' : 'Refresh'}
          </button>
          <button className="btn" onClick={exportCSV} disabled={loading || !filtered.length}>
            <IcoDl/> Export CSV
          </button>
        </div>

        {/* Errors */}
        {errors.length > 0 && (
          <div className="errs">
            {errors.map((e, i) => (
              <div key={i} className="err-b">
                ⚠ {e.name}: {e.msg} — API may be temporarily down, will retry on next refresh
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th style={{ width: '25%' }}>Company</th>
                <th style={{ width: '18%' }}>Contact</th>
                <th style={{ width: '20%' }} className="hm">Address</th>
                <th style={{ width: '17%' }}>License type</th>
                <th style={{ width: '10%' }}>Issued</th>
                <th style={{ width: '10%' }}>Find</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="sr"><td colSpan={6}><span className="sp"/>Fetching new licenses from {activeSrcs.length} states…</td></tr>
              ) : filtered.length === 0 ? (
                <tr className="sr"><td colSpan={6}>No licenses found. Try expanding the date range or toggling more license types above.</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id}>
                  <td>
                    <span className="stag" style={{ backgroundColor: r.srcColor }}>{r.srcAbbr}</span>
                    <div className="bname">{r.name}</div>
                    <div className="lid">{r.licenseId}</div>
                  </td>
                  <td>
                    <div className="cc">
                      {r.phone
                        ? <a href={`tel:${r.phone}`} className="cph">{r.phone}</a>
                        : <span className="cno">No phone on file</span>
                      }
                      {r.email
                        ? <a href={`mailto:${r.email}`} className="cem">{r.email}</a>
                        : <span className="cno">No email on file</span>
                      }
                    </div>
                  </td>
                  <td className="hm">
                    <div className="baddr">{r.address || '—'}</div>
                  </td>
                  <td>
                    <div className="ltype">{r.licenseType || '—'}</div>
                    <div className="lstat">{r.status}</div>
                  </td>
                  <td>
                    <div className="dv">{r.date || '—'}</div>
                    <DaysBadge days={r.daysAgo}/>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <a href={`https://www.google.com/search?q=${encodeURIComponent(r.name + ' ' + r.city + ' ' + r.srcAbbr + ' contractor')}`}
                        target="_blank" rel="noopener noreferrer" className="btn" style={{ fontSize: 11, padding: '3px 8px' }}>
                        <IcoExt/> Google
                      </a>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.address)}`}
                        target="_blank" rel="noopener noreferrer" className="btn" style={{ fontSize: 11, padding: '3px 8px' }}>
                        <IcoExt/> Map
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ftr">
          <span className="fct">
            {!loading && `${filtered.length} leads · ${withPhone} with phone · ${withEmail} with email · ${thisWeek} new this week`}
          </span>
          <button className="btn" onClick={exportCSV} disabled={loading || !filtered.length}>
            <IcoDl/> Export CSV
          </button>
        </div>

      </main>
    </>
  )
}
