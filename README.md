# Omen — Contractor License Leads v2

Live dashboard pulling new industrial contractor licenses from 5 US states. Newest first. Auto-refreshes every 10 minutes.

## States covered

| State | Source | Phone | Email | License types |
|-------|--------|-------|-------|---------------|
| Washington | data.wa.gov | ✅ | ❌ | 159k+ records, all contractor types |
| Oregon | data.oregon.gov | ✅ | ❌ | Electrical, plumbing, boiler, elevator |
| Colorado | data.colorado.gov | ❌ | ❌ | Mechanical, electrical, plumbing (DORA) |
| Minnesota | data.mn.gov | ✅ | ✅ | Electrical, plumbing, HVAC, contractor |
| Illinois | data.illinois.gov | ✅ | ❌ | Mechanical, electrical, plumbing |

## Deploy to Vercel

```bash
unzip contractor-leads.zip
cd contractor-leads2
vercel
```

Or: GitHub → vercel.com → New Project → Import → Deploy

## Run locally

```bash
npm install
npm run dev
# http://localhost:3000
```

## Best keywords for Omen (hydraulic fluid testing)

**Highest signal:** MECHANICAL, BOILER, CRANE, EXCAVATION, PIPELINE
These contractors directly work with hydraulic systems.

**Good volume:** ELECTRICAL, CONSTRUCTION, PLUMBING
Co-located with hydraulic equipment but less direct.

## Workflow

1. Set date range: Last 30 days
2. Enable: MECHANICAL + BOILER + CRANE + EXCAVATION + PIPELINE
3. Sort: Newest first
4. Call records with phone directly
5. For no-phone records → click Google to find number
6. Export CSV → enrich via Clay/Apollo for email
