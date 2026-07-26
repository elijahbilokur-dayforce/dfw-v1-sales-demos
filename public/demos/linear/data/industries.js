// =====================================================================
//  FLEX WORK V1 · data/industries  (multi-org demo)
//  ---------------------------------------------------------------------
//  The seven demo organizations — one per industry vertical. Each profile
//  is pure vocabulary + scale knobs; data/generate.js turns a profile into
//  the full, internally-consistent dataset (talent, clients, jobs,
//  timesheets, dashboards, agencies, bookings, worker shifts, search…)
//  that threads through every page. All money is USD.
//
//  Loaded AFTER core.js, BEFORE data/generate.js + data/store.js.
//
//  Profile fields:
//    id, name (the company), short, initials, accent (legible w/ white),
//    industry (label), blurb, tz, currency,
//    cities[]      "City, ST"        — markets the org operates in
//    streets[]     street stubs      — for believable addresses
//    positions[]   gig roles         — talent / jobs / book-now / worker
//    sectors[]     industry segments
//    districts[]   geographic groupings
//    companies[]   client businesses — Clients › Companies + Leads
//    divisions[]   client divisions
//    units[]       client venues/sites
//    subunits[]    client sub-units / stations
//    staff[]       internal account managers / reps (operator side)
//    rate { lo, hi }  hourly pay band — drives gross / bill / pay
//    scale {...}   dashboard magnitudes (gross, fill %, shifts, leads…)
//    languages[]   interpreting only — appended to positions in context
// =====================================================================
(function (V1) {
  "use strict";

  V1.INDUSTRIES = [
    // ============================================================ 1
    {
      id: "manufacturing",
      name: "Ironline Manufacturing",
      short: "Ironline",
      initials: "IM",
      accent: "#2E4057",
      industry: "Manufacturing",
      blurb: "Industrial staffing across stamping, assembly and machining plants.",
      tz: "EST", currency: "USD",
      cities: ["Detroit, MI", "Toledo, OH", "Gary, IN", "Milwaukee, WI", "Akron, OH", "Flint, MI", "Peoria, IL", "Dayton, OH"],
      streets: ["Industrial Pkwy", "Foundry Rd", "Assembly Dr", "Forge St", "Commerce Blvd", "Steelyard Ave", "Manufacturing Row", "Toolmaker Ln"],
      positions: ["Machine Operator", "CNC Operator", "Assembler", "Welder", "Quality Inspector", "Forklift Operator", "Material Handler", "Production Line Lead", "Maintenance Technician", "Packaging Operator", "Press Operator", "Fabricator"],
      sectors: ["Automotive", "Metal Fabrication", "Plastics & Molding", "Food Processing", "Electronics Assembly", "Industrial Equipment"],
      districts: ["Great Lakes", "Midwest Corridor", "Rust Belt North", "River Valley"],
      companies: ["Detroit Axle & Gear", "Toledo Stamping Works", "Lakeshore Plastics", "Vanguard Components", "Midwest Foundry Co.", "Apex Tool & Die", "Great Lakes Packaging", "Summit Fabrication", "Ironclad Castings", "Precision Molded Products", "Heartland Food Processing", "Cardinal Electronics"],
      divisions: ["Stamping Division", "Assembly Division", "Machining Division", "Finishing & Paint", "Quality & Inspection", "Logistics & Shipping", "Tool & Die", "Injection Molding"],
      units: ["Plant 4 — Body Stamping", "Line 7 Assembly", "CNC Machining Cell A", "Paint Shop North", "Weld Bay 3", "Final Assembly Hall", "Injection Molding Floor", "Receiving Dock 2", "Heat Treat Annex", "Powertrain Plant 2"],
      subunits: ["Press Bay 12", "Robotic Weld Cell 5", "Powder Coat Booth", "QC Lab — Metrology", "Kitting Station 9", "Shipping Lane B", "Die Storage Mezzanine", "Tooling Crib"],
      staff: ["Frank DiMaggio", "Sandra Kowalski", "Hector Ramos", "Denise Park", "Roy Tanaka", "Wanda Mbeki"],
      rate: { lo: 17, hi: 32 },
      scale: { gross: 4.2, fill: 81, shiftsBooked: 18420, shiftsFilled: 14910, leads: 3120, clients: 842, units: 4180, subunits: 9740 },
    },

    // ============================================================ 2
    {
      id: "hospitality",
      name: "Saffron Hospitality Group",
      short: "Saffron",
      initials: "SH",
      accent: "#C2410C",
      industry: "Hospitality",
      blurb: "Front- and back-of-house staffing for restaurants, bars and catering.",
      tz: "EST", currency: "USD",
      cities: ["New York, NY", "Chicago, IL", "Miami, FL", "Austin, TX", "Nashville, TN", "New Orleans, LA", "Las Vegas, NV", "San Diego, CA"],
      streets: ["Bourbon St", "Market St", "Harbor Blvd", "Vine St", "Lakeshore Dr", "Magnolia Ave", "Grand Ave", "Riverwalk"],
      positions: ["Server", "Bartender", "Line Cook", "Prep Cook", "Dishwasher", "Host", "Busser", "Barista", "Banquet Server", "Catering Captain", "Food Runner", "Barback"],
      sectors: ["Fine Dining", "Catering", "Quick Service", "Banquets", "Bar & Lounge", "Cafe & Bakery"],
      districts: ["Downtown Core", "Waterfront", "Uptown", "Arts District"],
      companies: ["Marrow & Vine Restaurant Group", "Copper Pot Catering", "Blue Agave Cantina", "The Gilded Fork", "Harbor & Co Eateries", "Saffron Table", "Lantern District Hospitality", "Ember Steakhouse Group", "Brass Tap Taverns", "Verde Kitchen Collective", "Sugarhouse Bakery Cafe", "Nolita Social"],
      divisions: ["Restaurants Division", "Catering & Events", "Bar Program", "Banquets", "Cafe Group", "Quick Service"],
      units: ["The Gilded Fork — Flagship", "Copper Pot Commissary", "Blue Agave Rooftop", "Ember Chophouse Midtown", "Harbor Oyster Bar", "Verde Kitchen Riverfront", "Brass Tap Downtown", "Saffron Banquet Hall", "Lantern Lounge", "Nolita Social Club"],
      subunits: ["Main Dining Room", "Chef's Counter", "Patio Bar", "Private Event Suite", "Pastry Kitchen", "Service Well 2", "Garde Manger", "Expo Line"],
      staff: ["Marcus Reilly", "Priya Nair", "Devon Acharya", "Sofia Alvarez", "Liam O'Connor", "Hannah Weiss"],
      rate: { lo: 15, hi: 29 },
      scale: { gross: 6.1, fill: 84, shiftsBooked: 20780, shiftsFilled: 17460, leads: 7280, clients: 1247, units: 5820, subunits: 14300 },
    },

    // ============================================================ 3
    {
      id: "hotels",
      name: "Atrium Hotels & Resorts",
      short: "Atrium",
      initials: "AH",
      accent: "#0E7E8A",
      industry: "Hotels",
      blurb: "Rooms, F&B and engineering coverage across hotels and resorts.",
      tz: "EST", currency: "USD",
      cities: ["Orlando, FL", "Honolulu, HI", "Las Vegas, NV", "San Francisco, CA", "Scottsdale, AZ", "Charleston, SC", "Aspen, CO", "Savannah, GA"],
      streets: ["Ocean Dr", "Resort Blvd", "Palm Way", "Bayfront Ave", "Summit Rd", "Harborview Dr", "Beachwalk", "Lakeshore Ct"],
      positions: ["Housekeeper", "Front Desk Agent", "Bellhop", "Concierge", "Room Service Attendant", "Night Auditor", "Laundry Attendant", "Maintenance Engineer", "Valet", "Banquet Setup", "Pool Attendant", "Reservations Agent"],
      sectors: ["Luxury Resorts", "Business Hotels", "Boutique", "Extended Stay", "Convention Hotels", "Spa & Wellness"],
      districts: ["Coastal", "Mountain", "Urban Center", "Sunbelt"],
      companies: ["Atrium Grand Downtown", "Seabreeze Resort & Spa", "The Belmont Hotel", "Lakeshore Suites", "Cobblestone Inn Collection", "Summit View Lodge", "Marina Bay Hotel", "The Asbury Hotel Group", "Palmetto Resorts", "Highland Hotel Partners", "Crescent Bay Resorts", "The Larchmont"],
      divisions: ["Rooms Division", "Food & Beverage", "Banquets & Events", "Engineering", "Spa & Recreation", "Guest Services"],
      units: ["Atrium Grand — Tower A", "Seabreeze Resort Main", "The Belmont Rooftop", "Marina Bay Convention Wing", "Palmetto Beach Club", "Summit View Lodge", "Crescent Bay Spa", "Highland Suites North", "Cobblestone Inn — Harbor", "The Larchmont Ballroom"],
      subunits: ["Housekeeping Floor 8", "Front Desk — Lobby", "Banquet Kitchen", "Pool & Cabana Deck", "Engineering Shop", "Laundry & Valet", "Concierge Desk", "Room Service Galley"],
      staff: ["Carlos Mendes", "Aisha Rahman", "Noah Bennett", "Grace Lim", "Marcus Reilly", "Elena Vargas"],
      rate: { lo: 15, hi: 27 },
      scale: { gross: 5.4, fill: 86, shiftsBooked: 16550, shiftsFilled: 14230, leads: 4120, clients: 968, units: 3640, subunits: 8210 },
    },

    // ============================================================ 4
    {
      id: "events",
      name: "Mainstage Events",
      short: "Mainstage",
      initials: "ME",
      accent: "#6B0FB8",
      industry: "Events",
      blurb: "Crew, ambassadors and event staff for concerts, expos and stadiums.",
      tz: "PST", currency: "USD",
      cities: ["Los Angeles, CA", "Austin, TX", "Las Vegas, NV", "New York, NY", "Atlanta, GA", "Denver, CO", "Chicago, IL", "Miami, FL"],
      streets: ["Stadium Way", "Festival Grounds", "Arena Blvd", "Expo Center Dr", "Pavilion Rd", "Mainstage Ave", "Concourse Way", "Plaza del Sol"],
      positions: ["Event Staff", "Brand Ambassador", "Stagehand", "Usher", "Ticket Scanner", "Setup Crew", "AV Technician", "Registration Staff", "Event Security", "Bartender", "Coat Check", "Greeter"],
      sectors: ["Concerts & Tours", "Conferences", "Sports & Stadiums", "Corporate Events", "Festivals", "Trade Shows"],
      districts: ["West Coast", "Mountain West", "Southeast", "Northeast"],
      companies: ["Skyline Festival Productions", "Grandstand Live", "Lumen Event Group", "Apex Convention Services", "Riff Music Festivals", "Centerstage Productions", "Velvet Rope Events", "Summit Conference Co.", "Pavilion Entertainment", "Nightfall Concerts", "Banner & Bunting Events", "Cityscape Expos"],
      divisions: ["Concerts & Tours", "Conferences", "Sports & Stadiums", "Corporate Events", "Festivals", "Activations"],
      units: ["Skyline Amphitheater", "Grandstand Arena", "Lumen Convention Center", "Riff Festival Grounds", "Pavilion Expo Hall", "Nightfall Pier Stage", "Centerstage Theater", "Velvet Rope Ballroom", "Summit Conference West", "Cityscape Plaza"],
      subunits: ["Main Stage", "VIP Lounge", "Box Office", "Loading Dock A", "Registration Hall", "Concession Concourse", "Backstage Green Room", "Gate 4 Entry"],
      staff: ["Devon Brooks", "Camille Reyes", "Andre Coleman", "Natalie Wong", "Tyler Mahoney", "Olivia Pearson"],
      rate: { lo: 16, hi: 31 },
      scale: { gross: 4.8, fill: 78, shiftsBooked: 22140, shiftsFilled: 17270, leads: 5640, clients: 1106, units: 4720, subunits: 11280 },
    },

    // ============================================================ 5
    {
      id: "retail",
      name: "Shelfline Retail",
      short: "Shelfline",
      initials: "SR",
      accent: "#B45309",
      industry: "Retail",
      blurb: "Sales floor, stockroom and seasonal coverage for retail chains.",
      tz: "CST", currency: "USD",
      cities: ["Dallas, TX", "Atlanta, GA", "Columbus, OH", "Phoenix, AZ", "Charlotte, NC", "Minneapolis, MN", "Denver, CO", "Tampa, FL"],
      streets: ["Galleria Mall", "Town Center Dr", "Market Square", "Crossroads Blvd", "Promenade Way", "Outlet Pkwy", "Plaza Dr", "Retail Row"],
      positions: ["Sales Associate", "Cashier", "Stock Associate", "Visual Merchandiser", "Department Lead", "Fitting Room Attendant", "Inventory Associate", "Greeter", "Loss Prevention", "Backroom Lead", "Customer Service Rep", "Gift Wrap Associate"],
      sectors: ["Apparel", "Grocery", "Electronics", "Home & Garden", "Health & Beauty", "Sporting Goods"],
      districts: ["Southwest", "Southeast", "Midwest", "Mountain"],
      companies: ["Northgate Department Stores", "Urban Thread Apparel", "FreshMart Grocers", "TechNest Electronics", "Cobalt Home Goods", "Maple & Birch Furnishings", "Sprocket Sporting Goods", "Lush Beauty Co.", "Pawsworth Pet Supply", "Cellar Door Wine & Spirits", "Bright Bazaar Variety", "Trailhead Outfitters"],
      divisions: ["Apparel", "Grocery", "Electronics", "Home & Garden", "Health & Beauty", "Seasonal"],
      units: ["Northgate Galleria Store", "Urban Thread Flagship", "FreshMart Town Center", "TechNest Crossroads", "Cobalt Home Promenade", "Sprocket Sports Outlet", "Lush Beauty Plaza", "Trailhead Outfitters Mall", "Maple & Birch Showroom", "Bright Bazaar Superstore"],
      subunits: ["Menswear Floor", "Checkout Lanes", "Electronics Bay", "Stockroom — Receiving", "Fitting Rooms", "Seasonal Aisle", "Customer Service Desk", "Backroom Pallet Zone"],
      staff: ["Hannah Brooks", "Victor Ramos", "Sandra Whitfield", "Christopher Doyle", "Elena Vargas", "Marcus Bell"],
      rate: { lo: 14, hi: 25 },
      scale: { gross: 5.0, fill: 83, shiftsBooked: 24360, shiftsFilled: 20220, leads: 6480, clients: 1390, units: 6120, subunits: 15740 },
    },

    // ============================================================ 6
    {
      id: "logistics",
      name: "Northpoint Logistics",
      short: "Northpoint",
      initials: "NL",
      accent: "#2553B8",
      industry: "Logistics",
      blurb: "Warehouse, dock and last-mile staffing for distribution networks.",
      tz: "CST", currency: "USD",
      cities: ["Memphis, TN", "Louisville, KY", "Ontario, CA", "Joliet, IL", "Allentown, PA", "Fort Worth, TX", "Reno, NV", "Savannah, GA"],
      streets: ["Logistics Pkwy", "Distribution Dr", "Cargo Way", "Dockside Blvd", "Freight Ln", "Warehouse Row", "Intermodal Dr", "Gateway Blvd"],
      positions: ["Warehouse Associate", "Forklift Operator", "Picker / Packer", "Loader / Unloader", "Delivery Driver", "Inventory Clerk", "Dock Worker", "Shipping Coordinator", "Order Selector", "Freight Handler", "Returns Processor", "Yard Jockey"],
      sectors: ["E-Commerce Fulfillment", "Cold Chain", "Parcel & Last Mile", "Cross-Dock", "Retail Distribution", "Freight & Drayage"],
      districts: ["Mid-South Hub", "Inland Empire", "Northeast Corridor", "Gulf Gateway"],
      companies: ["Northpoint Distribution", "Cargo Junction 3PL", "Velocity Freight Systems", "Harborline Fulfillment", "Summit Supply Chain", "RailGate Logistics", "Pinnacle Parcel", "Continental Cold Storage", "Gateway Distribution Centers", "Ironwheel Trucking", "Meridian Warehousing", "BlueLane Last Mile"],
      divisions: ["Inbound", "Outbound", "Cold Chain", "Last Mile", "Cross-Dock", "Returns"],
      units: ["Memphis DC-1", "Ontario Fulfillment Center", "Joliet Cross-Dock", "Allentown Cold Storage", "Fort Worth Hub", "Savannah Port Annex", "Reno Distribution Center", "Louisville Sort Facility", "Harborline FC-3", "Gateway Megacenter"],
      subunits: ["Receiving Dock 4", "Pick Module B", "Pack Line 9", "Outbound Staging", "Freezer Zone 2", "Returns Grid", "Yard & Trailer Pool", "Sortation Mezzanine"],
      staff: ["Daniel Okafor", "Lauren Castillo", "Gregory Sullivan", "Sofia Mendes", "Derek Lindqvist", "Patrick Donnelly"],
      rate: { lo: 16, hi: 30 },
      scale: { gross: 7.3, fill: 80, shiftsBooked: 28940, shiftsFilled: 23150, leads: 4980, clients: 904, units: 3980, subunits: 9120 },
    },

    // ============================================================ 7
    {
      id: "interpreting",
      name: "Linguabridge Interpreting",
      short: "Linguabridge",
      initials: "LB",
      accent: "#1F6F2D",
      industry: "Interpreting",
      blurb: "On-site, phone and video interpreters across healthcare, courts and schools.",
      tz: "PST", currency: "USD",
      cities: ["Los Angeles, CA", "Houston, TX", "New York, NY", "Miami, FL", "Chicago, IL", "San Jose, CA", "Seattle, WA", "Washington, DC"],
      streets: ["Medical Center Dr", "Courthouse Sq", "Civic Center Plaza", "University Ave", "Hospital Way", "Clinic Rd", "Justice Blvd", "Embassy Row"],
      positions: ["Medical Interpreter", "Legal Interpreter", "Conference Interpreter", "ASL Interpreter", "Community Interpreter", "Phone Interpreter (OPI)", "Document Translator", "Simultaneous Interpreter", "Escort Interpreter", "Video Remote Interpreter (VRI)", "Educational Interpreter", "Localization Specialist"],
      sectors: ["Healthcare", "Legal & Court", "Education", "Government", "Conference & Business", "Social Services"],
      districts: ["West Coast", "Gulf Coast", "Northeast", "Capital Region"],
      languages: ["Spanish", "Mandarin", "Vietnamese", "Arabic", "ASL", "Russian", "Korean", "Tagalog", "Haitian Creole", "Portuguese", "French", "Somali"],
      companies: ["St. Mary's Medical Center", "County Superior Court", "Unified School District 9", "Riverside Health System", "Department of Social Services", "Global Tech Localization", "Mercy Children's Hospital", "Metro Immigration Services", "Lakeside Behavioral Health", "City Housing Authority", "Veterans Affairs Clinic", "Horizon Insurance Group"],
      divisions: ["Medical", "Legal & Court", "Education", "Government", "Conference & Business", "Remote (OPI/VRI)"],
      units: ["St. Mary's — Emergency Dept", "Superior Court — Dept 12", "USD 9 Family Welcome Center", "Riverside Oncology Clinic", "DSS Eligibility Office", "Mercy Children's NICU", "Metro Immigration Hearing Room", "Lakeside Behavioral Unit", "VA Outpatient Clinic", "Global Tech Localization Lab"],
      subunits: ["Triage Bay", "Courtroom A", "IEP Meeting Room", "Tele-Interpreting Pod", "Discharge Desk", "Intake Window", "Conference Booth 2", "Records & Translation"],
      staff: ["Elena Vargas", "Daniel Okafor", "Priya Nair", "Marcus Reilly", "Sofia Alvarez", "Olivia Pearson"],
      rate: { lo: 28, hi: 78 },
      scale: { gross: 8.6, fill: 88, shiftsBooked: 11240, shiftsFilled: 9890, leads: 2180, clients: 612, units: 2840, subunits: 5960 },
    },

    // ============================================================ 8
    {
      id: "healthcare",
      name: "Pulseline Health Staffing",
      short: "Pulseline",
      initials: "PH",
      accent: "#BE185D",
      industry: "Healthcare",
      blurb: "Per diem and travel staffing for nurses, allied health and clinical support.",
      tz: "EST", currency: "USD",
      cities: ["Boston, MA", "Philadelphia, PA", "Baltimore, MD", "Cleveland, OH", "Pittsburgh, PA", "Nashville, TN", "Atlanta, GA", "Houston, TX"],
      streets: ["Medical Center Dr", "Health System Pkwy", "Hospital Dr", "Wellness Way", "Pavilion Blvd", "Memorial Dr", "Caregiver Ln", "Clinic Rd"],
      positions: ["Registered Nurse", "Licensed Practical Nurse", "Certified Nursing Assistant", "Patient Care Technician", "Medical Assistant", "Phlebotomist", "Surgical Technologist", "Respiratory Therapist", "Physical Therapy Aide", "Home Health Aide", "Behavioral Health Technician", "Sterile Processing Technician"],
      sectors: ["Acute Care Hospitals", "Skilled Nursing", "Behavioral Health", "Home Health & Hospice", "Outpatient Clinics", "Senior Living"],
      districts: ["Northeast", "Mid-Atlantic", "Southeast", "Great Lakes"],
      companies: ["Riverbend Regional Medical Center", "St. Auberon Health System", "Cedar Valley Health", "Brightwater Children's Hospital", "Mercer General Hospital", "Bayridge Senior Care", "Summit Behavioral Health", "Evergreen Home Health", "Pinecrest Skilled Nursing", "Stonebridge Surgical Center", "Maple Grove Rehabilitation", "Oakhaven Hospice"],
      divisions: ["Acute Care", "Nursing Services", "Allied Health", "Behavioral Health", "Home & Community Care", "Perioperative Services"],
      units: ["Riverbend Regional — Med/Surg 4 West", "St. Auberon — Emergency Department", "Cedar Valley — ICU Tower", "Brightwater Children's — Pediatric Unit", "Mercer General — Labor & Delivery", "Bayridge Senior Care — Memory Care", "Summit Behavioral — Adult Inpatient", "Pinecrest SNF — Long-Term Care Wing", "Stonebridge Surgical — OR Suite", "Maple Grove — Rehab Therapy Gym"],
      subunits: ["Nurses' Station 4W", "Telemetry Pod", "Pre-Op Holding", "PACU Bay 2", "Med Room", "Isolation Wing C", "Charting Station", "Supply & Sterile Room"],
      staff: ["Camille Reyes", "Andre Coleman", "Grace Lim", "Daniel Okafor", "Hannah Weiss", "Victor Ramos"],
      rate: { lo: 22, hi: 78 },
      scale: { gross: 9.4, fill: 82, shiftsBooked: 14600, shiftsFilled: 11970, leads: 2680, clients: 720, units: 3120, subunits: 6840 },
    },
  ];
})(window.V1);
