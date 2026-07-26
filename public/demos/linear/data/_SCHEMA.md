# Multi-org data layer — schema & wiring spec

Goal: 7 industry orgs, each with 4 roles (Admin/Manager/Worker/Agency Member),
each with **exhaustive, internally-consistent, USD** data threaded through every
page. Switching org or role persists in localStorage and **reloads** (matches
today's role switch). Account menu lists all 7 orgs, each expandable to its roles.

Strategy: a **seeded, deterministic generator** (`data/generate.js`) turns a per-
industry profile (`data/industries.js`) into all datasets; `data/store.js` builds
the active org once at load and exposes `V1.org()`. Each page swaps its hardcoded
literal for a read from `V1.org()`. Switching reloads → module-scope reads re-eval
with the new org, so `var X = V1.org().x;` at module top is safe.

## Orgs (industries) — invent distinctive company names
manufacturing, hospitality, hotels, events, retail, logistics, interpreting.
Identity per org: { id, name, short, initials, accent(hex from DS palette),
industry, cities[], currency:"USD" }.

## Page data shapes (literal → V1.org() key)

### Workforce
- talent.js `TALENT[]` → `org.talent`: {first,last,rating(0-100 float),past,active,future,gross(float)}  (30)
- applicants.js `APPLICANTS[]` → `org.applicants`: {first,last,city,skills,applied"MM/DD/YYYY",status,hrs}  (30)
  statuses: "01: Applied","02: Interview Scheduled","03: Confirmed Mobile","04: Hired"
- denied.js `DENIED[]` → `org.denied`: {first,last,city,status,active:bool}  (30)
  statuses: "00: Not In Area","01: Application Denied"
- terminated.js `TERMINATED[]` → `org.terminated`: {first,last,term"MM/DD/YYYY"|"",jobs,gross,empId}  (30)
- talent-detail.js sub-data (CAREER[[pos,tier,shifts,rating]], ACCREDS, BLOCKED[[unit,reason]], INVITES, LOGS) → org.talentExtras (industry positions). Secondary.

### Leads
- leads.js `LEADS[]` → `org.leads`: {joined"MM/DD/YYYY",first,last,email,company,address,kind:"company|division|unit|subunit"}  (10 shown; TOTAL/PAGES big)
  company names MUST exist in org.clients[kind] so openClientByName works.

### Clients (clients.js PAGES{companies,divisions,units,subunits})
each def: {title,crumb,add,pills,total,cols[],rows[][]}
- companies cols: joined,name,divisions,units,gross($),fulfillment(%)
- divisions cols: joined,name,units,past,active,future,gross($)
- units cols: joined,name,rating,past,active,future,gross($),size,manager
- subunits cols: joined,subunit,rating,past,active,future,gross($)
- COMPANY_DISTRICT{name→district}, DIVISION_PARENT{name→parent}
→ org.clients = {companies:{cols,rows,total,district{}}, divisions:{...,parent{}}, units:{...}, subunits:{...}}
Account managers (units) drawn from a per-org staff pool.

### Jobs (jobs.js)
- PAST[] {unit,alt,date,loc,fill:[[tone,"f/n"]],multi?,expand?}
- ACTIVE[] adds start"hh:mm AM"
- FUTURE[] adds recurring?
- ATTENTION[] {client,date,multi,expand,shifts,approver,status,loc}
- CAL{day→[[tone,"f/n"]]} tone: unfulfilled|part|filled
- LIST_TOTAL{past,active,future}
→ org.jobs = {past,active,future,attention,calendar,totals}. units from clients.units/subunits; locs = real-ish industry addresses in org cities.

### Timesheets (timesheets.js)
- OPEN[] {unit(addr),date"MM/DD/YYYY (TZ)",open?,pending:[{talent,date,hours,brk,bill,by}],resolved:[...]}
- PAST[] {unit(addr),date,bill,status,resolvedDate,resolvedBy}  resolvedBy ∈ team(Elijah Bilokur/Dmitry Grechko/Dominic Esposito)
→ org.timesheets = {open,past}. talent from org.talent; addrs from org cities.

### Dashboards
- dashboard.js TREND[{d,v}] + tile strings (revGoal,dailyGoal,remaining,shifts booked/filled,gross,fill%) → org.dashboard {trend,tiles{...}}
- dashboard-insights.js vocab: AGENCIES[20]→org.agencies.active names; UNITS[20]→org.clients units/subunits; DEPTS[]→org.depts; plus chart group labels (sites, weeks, months) and worker names → org.talent. Keep chart magnitudes; swap labels.

### Agencies
- agencies-list.js AGENCIES[] → org.agencies.active: {pr,name,contact,email,sent,act,roles,markets,markup,comp,status}  (20; page shows 10 + inert pager)
- agencies-invite.js INVITES[] → org.agencies.invite: {name,contact,email,sent,status}  (TOTAL 24)
- agencies-deactivated.js DEACTIVATED[] → org.agencies.deactivated: {name,contact,email}  (28)
- agencies-invoices.js ITEMS[] → org.agencies.invoices: {unit,date,id(guid),agency,amount(str),status}  (TOTAL 98)
- agencies.js detail: hardcoded layout + variant. Keep generic; name from state.agencyDetail (spine agency: Bright Staffing). Lower priority for per-industry.
Active staffing-agency names are FICTIONAL brands shared across orgs (Bright Staffing, Coastal North, Summit Staffing lead — no real agency names); invite/deactivated lists still carry legacy brand fillers; contacts from staff pool; invoices reference org units + org.agencies.active.

### Manager role
- manager-dashboard.js BOOKINGS[{where,when,filled,total}], ACTIVITY[{kind,text,time}], DAY_STATUS{} → org.manager
- book-now.js POSITIONS[], TIERS, MANAGERS[](staff), RECENT[](locations), MAP_LL → org.bookNow {positions,managers,recent,mapLL}
- book-now-checkout.js reads live form. leave.

### Agency Member role
- agency-clients.js ROWS[[name,address,shifts,revenue]] (20) → org.agencyClients

### Worker role
- worker-mobile.jsx `WM_SEED_SHIFTS[]` → org.worker. Make it
  `const WM_SEED_SHIFTS = (window.V1&&V1.org&&V1.org().worker) || [..fallback..];`
  shift: {id,status:"invited|upcoming|active|completed",role,org(company),program,
  address,location,dateLabel,dateShort{m,d},day,start,end,hours,rate,pay,multiDay,
  breakMin,paidBreak,perks[],distance,contact,instructions,role_desc,what_to_wear,
  backup?,clockedIn?,clockedOut?,rating?,paid?,paidAmount?}

### Detail-page threading (cheap, high-impact — heroes already derive from row)
- company.js: DETAILS(sector/city), DIVISIONS rows←org division children, UNITS rows←org unit children, MANAGERS←org staff, LOGS users←staff
- client-records.js: priceListBody positions←org.positions+rates, myTeamBody←org.talent+positions, details Sector←org.sector, managers←staff, unitAgencies←org.agencies.active
- talent-detail.js: CAREER positions←org.positions
- expose org.positions, org.staff (account mgrs/reps), org.sectors, org.rates, org.cities

### Generator connectedness
profile vocab → clients(companies/divisions/units/subunits) → leads(subset, kind matches) →
jobs(units from unit/subunit names, alt=position, loc=addr in city) → timesheets(talent+addr) →
dashboard/insights(agencies=agencies.active, units=unitNames, workers=talent, depts=sectors) →
agencies.invoices(units+agencies.active) → manager(addr+talent+staff) → bookNow(positions+staff) →
agencyClients(company/unit names+addr) → worker(positions+company+addr) → search(all).
Seeded RNG (mulberry32, seed=hash(orgId)) → deterministic per org. USD everywhere.

### Global search
- search.js V1.SEARCH_DATA[] {name,section,status,icon} → regenerate from org (talent/applicants/clients/agencies/jobs).

## Org switcher (chrome.js topbar account menu)
Replace single org block with V1.ORGS.map → each a .proto-org with head(monogram+name+chev)
+ collapsible .proto-org-roles(role rows). Active org expanded; others collapsed.
Role row "Switch" → set org+role; org head can also switch org keeping role.
app.js: ORG_KEY persist + saveOrg + reload (like role). core.js V1.ORGS = 7 orgs w/ identity.
Optional: small current-org context chip near brand.
