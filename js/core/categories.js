const CE = [
  {
    id: "food",
    label: "Food",
    emoji: "🍜",
    color: "#DBFF4D",
    subs: [
      "Restaurants",
      "Cafe / Coffee",
      "Fast food",
      "Food delivery",
      "Street food",
      "Bars / Pubs",
      "Desserts / Sweets",
      "Snacks / Chai",
      "Office meals",
      "Other"
    ]
  },
  {
    id: "groceries",
    label: "Grocery",
    emoji: "🥦",
    color: "#A8E6CF",
    subs: [
      "Supermarket",
      "Quick commerce",
      "Kirana / Local",
      "Fruits & Vegetables",
      "Meat & Seafood",
      "Bakery",
      "Dairy",
      "Staples & Grains",
      "Snacks & Beverages",
      "Spices & Condiments",
      "Household supplies",
      "Personal care",
      "Other"
    ]
  },
  {
    id: "milk_curd",
    label: "Milk & Curd",
    emoji: "🥛",
    color: "#F0F0E8",
    subs: [
      "Milk",
      "Curd / Yogurt",
      "Paneer",
      "Butter / Ghee",
      "Cheese",
      "Buttermilk / Lassi",
      "Cream",
      "Other"
    ]
  },
  {
    id: "eggs",
    label: "Eggs",
    emoji: "🥚",
    color: "#FFE5A0",
    subs: ["Regular", "Brown", "Country / Nati", "Organic", "Boiled / Ready", "Other"]
  },
  {
    id: "transport",
    label: "Transport",
    emoji: "🚇",
    color: "#7FDBFF",
    subs: [
      "Fuel",
      "Ride-hail (Uber/Ola)",
      "Auto / Rickshaw",
      "Bike taxi (Rapido)",
      "Metro",
      "Bus",
      "Parking",
      "Tolls / FASTag",
      "Other"
    ]
  },
  {
    id: "travel_outstation",
    label: "Travel - Outstation",
    emoji: "🧳",
    color: "#9CB4FF",
    subs: [
      "Flights",
      "Trains",
      "Buses",
      "Cabs / Car rental",
      "Hotels / Stays",
      "Food & Dining",
      "Sightseeing",
      "Shopping",
      "Travel insurance",
      "Other"
    ]
  },
  {
    id: "travel_hyd",
    label: "Travel - Hyd",
    emoji: "📍",
    color: "#5EB1FF",
    subs: [
      "Cab (Uber/Ola)",
      "Auto",
      "Bike taxi (Rapido)",
      "Bus (TSRTC)",
      "Metro",
      "Fuel",
      "Parking",
      "Other"
    ]
  },
  {
    id: "bike",
    label: "Bike",
    emoji: "🏍️",
    color: "#FFB07A",
    subs: [
      "Fuel",
      "Service",
      "Repairs",
      "Spare parts",
      "Insurance",
      "Accessories",
      "Wash / Cleaning",
      "Challan / Fines",
      "Other"
    ]
  },
  {
    id: "shopping",
    label: "Shopping",
    emoji: "🛍️",
    color: "#FF8C5A",
    subs: [
      "Electronics / Gadgets",
      "Home & Kitchen",
      "Furniture",
      "Books / Stationery",
      "Beauty / Grooming",
      "Toys / Games",
      "Gifts",
      "Sports / Outdoor",
      "Tools / Hardware",
      "Other"
    ]
  },
  {
    id: "apparel_online",
    label: "Apparel - Online",
    emoji: "👕",
    color: "#E08CFF",
    subs: [
      "Clothing",
      "Footwear",
      "Accessories",
      "Bags / Wallets",
      "Watches",
      "Jewellery",
      "Innerwear",
      "Ethnic wear",
      "Sportswear",
      "Returns",
      "Other"
    ]
  },
  {
    id: "apparel_offline",
    label: "Apparel - Offline",
    emoji: "👔",
    color: "#C77DFF",
    subs: [
      "Clothing",
      "Footwear",
      "Accessories",
      "Bags / Wallets",
      "Watches",
      "Jewellery",
      "Innerwear",
      "Ethnic wear",
      "Tailoring",
      "Other"
    ]
  },
  {
    id: "online_purchases",
    label: "Online Purchases",
    emoji: "📦",
    color: "#FFC080",
    subs: [
      "Amazon",
      "Flipkart",
      "Myntra",
      "Meesho",
      "Ajio",
      "Nykaa",
      "Quick commerce",
      "Other marketplace",
      "Other"
    ]
  },
  {
    id: "household_sam",
    label: "Household - Sam",
    emoji: "🏠",
    color: "#A8C0E0",
    subs: [
      "Cleaning supplies",
      "Repairs / Maintenance",
      "Furniture",
      "Home decor",
      "Kitchenware",
      "Appliances",
      "Laundry / Ironing",
      "Maid / Help",
      "Pest control",
      "Utilities",
      "Other"
    ]
  },
  {
    id: "entertainment",
    label: "Fun",
    emoji: "🎬",
    color: "#FFB7B2",
    subs: [
      "Movies / Cinema",
      "Games",
      "Events / Concerts",
      "Outings",
      "Sports / Activities",
      "Hobbies",
      "Amusement / Parks",
      "Books / Comics",
      "Other"
    ]
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    emoji: "🔔",
    color: "#FFD56B",
    subs: [
      "Streaming (OTT)",
      "Music",
      "Software / Apps",
      "Cloud storage",
      "News / Magazines",
      "Gaming",
      "Productivity / AI",
      "Memberships",
      "Other"
    ]
  },
  {
    id: "gym",
    label: "Gym",
    emoji: "💪",
    color: "#FF6B9D",
    subs: [
      "Membership",
      "Personal trainer",
      "Supplements / Protein",
      "Sportswear",
      "Equipment",
      "Classes (Yoga/Zumba)",
      "Diet / Nutrition",
      "Other"
    ]
  },
  {
    id: "donation",
    label: "Donation",
    emoji: "🤝",
    color: "#A8E6CF",
    subs: [
      "Charity / NGO",
      "Religious / Temple",
      "Personal help",
      "Crowdfunding",
      "Tips / Gratuity",
      "Other"
    ]
  },
  {
    id: "bills",
    label: "Bills",
    emoji: "⚡",
    color: "#FDE047",
    subs: [
      "Rent",
      "Electricity",
      "Water",
      "Gas / Cylinder",
      "Internet / Broadband",
      "Mobile / Phone",
      "DTH / Cable",
      "Maintenance / Society",
      "Insurance",
      "EMI / Loan",
      "Taxes",
      "Other"
    ]
  },
  {
    id: "health",
    label: "Health",
    emoji: "💊",
    color: "#F8B7D8",
    subs: [
      "Pharmacy / Medicines",
      "Doctor / Consultation",
      "Dental",
      "Eye care / Optical",
      "Diagnostics / Lab",
      "Hospital / Surgery",
      "Health insurance",
      "Therapy / Mental health",
      "Physiotherapy",
      "Other"
    ]
  },
  {
    id: "other",
    label: "Other",
    emoji: "✨",
    color: "#D4B996",
    subs: ["Miscellaneous", "Fees / Charges", "Cash withdrawal", "Fines / Penalties", "Lending", "Other"]
  }
];
const CI=[{id:"salary",label:"Salary",emoji:"💼",color:"#A8E6CF",subs:["Monthly salary","Bonus","Variable pay","Overtime","Arrears","Reimbursement","Other"]},{id:"savings_deposit",label:"Savings",emoji:"🐖",color:"#2FC59B",subs:["SIP","Mutual funds","FD","RD","Emergency fund","PPF / EPF","Gold","Other"]},{id:"trading",label:"Trading profits",emoji:"📈",color:"#7FDBFF",subs:["Stocks","Mutual funds","Crypto","F&O","Dividends","Intraday","Other"]},{id:"arrears",label:"Arrears",emoji:"💰",color:"#FFD56B",subs:["Salary arrears","Reimbursement","Refund","Tax refund","Other"]},{id:"interest",label:"Bank interest",emoji:"🏦",color:"#9CB4FF",subs:["Savings account","FD","Recurring deposit","Bonds","PPF / EPF","Other"]},{id:"cashback",label:"Credit cashback",emoji:"💳",color:"#FF6B9D",subs:["Statement credit","Reward redemption","UPI cashback","Wallet cashback","Other"]},{id:"gift",label:"Gift",emoji:"🎁",color:"#FFB7B2",subs:["Family","Friend","Festival","Wedding","Other"]},{id:"rental",label:"Rental income",emoji:"🏠",color:"#A8C0E0",subs:["Property rent","Asset rental","Deposit","Other"]},{id:"business",label:"Business / Side",emoji:"🛠️",color:"#FFB07A",subs:["Freelance","Consulting","Sales / Product","Commission","Royalty","Other"]},{id:"income_other",label:"Other income",emoji:"✨",color:"#D4B996",subs:["Refund","Reimbursement","Found money","Miscellaneous","Other"]}];
const ME=Object.fromEntries(CE.map(x=>[x.id,x])),MI=Object.fromEntries(CI.map(x=>[x.id,x]));
let _custCE=[],_custCI=[];
let _catOv={};
let _catOrder={expense:[],income:[]};
const co=id=>{const ov=_catOv[id];const base=ME[id]||MI[id]||_custCE.find(x=>x.id===id)||_custCI.find(x=>x.id===id)||ME.other;return ov?{...base,...ov}:base;};
const ceAll=()=>{const all=[...CE.filter(x=>!(_catOv[x.id]?.hidden)),..._custCE];const ord=_catOrder.expense;if(!ord?.length)return all;const m=new Map(all.map(x=>[x.id,x]));return[...ord.filter(id=>m.has(id)).map(id=>m.get(id)),...all.filter(x=>!ord.includes(x.id))];};
const ciAll=()=>{const all=[...CI.filter(x=>!(_catOv[x.id]?.hidden)),..._custCI];const ord=_catOrder.income;if(!ord?.length)return all;const m=new Map(all.map(x=>[x.id,x]));return[...ord.filter(id=>m.has(id)).map(id=>m.get(id)),...all.filter(x=>!ord.includes(x.id))];};
const CE_GROUPS=[{id:"all",label:"All",emoji:"🗂"},{id:"food",label:"Food",emoji:"🍜",ids:["food","groceries","milk_curd","eggs"]},{id:"move",label:"Move",emoji:"🚗",ids:["transport","travel_outstation","travel_hyd","bike"]},{id:"shop",label:"Shop",emoji:"🛍",ids:["shopping","apparel_online","apparel_offline","online_purchases"]},{id:"home",label:"Home",emoji:"🏠",ids:["household_sam","bills"]},{id:"life",label:"Life",emoji:"🎉",ids:["entertainment","subscriptions","gym","health","donation","other"]},{id:"more",label:"More",emoji:"✨"}];;
// Group membership can be reassigned at runtime (categoryOverrides[id].grp for built-ins,
// a `grp` field on the category object for custom ones), overriding the hardcoded ids above.
const catGroupId=(id)=>{const ov=_catOv[id];if(ov&&ov.grp)return ov.grp;const cc2=_custCE.find(x=>x.id===id)||_custCI.find(x=>x.id===id);if(cc2&&cc2.grp)return cc2.grp;const g=CE_GROUPS.find(gr=>gr.ids&&gr.ids.includes(id));return g?g.id:"more"};
// === NEEDS vs WANTS (per-expense, pre-filled from a sensible category default) ===
const DEFAULT_NW={food:"want",groceries:"need",milk_curd:"need",eggs:"need",transport:"need",travel_outstation:"want",travel_hyd:"want",bike:"need",shopping:"want",apparel_online:"want",apparel_offline:"want",online_purchases:"want",household_sam:"need",entertainment:"want",subscriptions:"want",gym:"want",donation:"want",bills:"need",health:"need",other:"want"};
const NW_META={need:{label:"Need",color:"#A8E6CF"},want:{label:"Want",color:"#FFB07A"}};
const catNW=id=>_catOv[id]?.needWant||DEFAULT_NW[id]||"want";
const nwOf=e=>e.needWant||catNW(e.category);
const FQ=[{id:"daily",label:"Daily",short:"/day"},{id:"weekly",label:"Weekly",short:"/wk"},{id:"biweekly",label:"Bi-weekly",short:"/2wk"},{id:"monthly",label:"Monthly",short:"/mo"},{id:"quarterly",label:"Quarterly",short:"/qtr"},{id:"yearly",label:"Yearly",short:"/yr"}];
const MFQ=Object.fromEntries(FQ.map(x=>[x.id,x]));
const AT=[{id:"cash",label:"Cash",emoji:"💵"},{id:"checking",label:"Checking",emoji:"🏦"},{id:"savings",label:"Savings",emoji:"🐖"},{id:"credit",label:"Credit Card",emoji:"💳"},{id:"investment",label:"Investment",emoji:"📈"},{id:"other",label:"Other",emoji:"💼"}];
const CUR=["₹","$","€","£","¥","C$","A$","CHF","kr"];
const NW=[{id:"visa",label:"Visa",color:"#1A1F71"},{id:"mastercard",label:"Mastercard",color:"#EB001B"},{id:"amex",label:"Amex",color:"#006FCF"},{id:"rupay",label:"RuPay",color:"#097A3F"},{id:"discover",label:"Discover",color:"#FF6000"},{id:"other",label:"Other",color:"#666"}];
const GR=[{id:"purple",from:"#6B46C1",to:"#3B1B6B",name:"Royal Purple"},{id:"ink",from:"#1E293B",to:"#0F172A",name:"Midnight Ink"},{id:"ember",from:"#DC2626",to:"#7F1D1D",name:"Ember Red"},{id:"forest",from:"#047857",to:"#064E3B",name:"Forest Green"},{id:"ocean",from:"#0369A1",to:"#0C4A6E",name:"Deep Ocean"},{id:"gold",from:"#A16207",to:"#713F12",name:"Aged Gold"},{id:"rose",from:"#BE185D",to:"#831843",name:"Rose Noir"},{id:"slate",from:"#475569",to:"#1E293B",name:"Platinum"}];
const gr=id=>GR.find(g=>g.id===id)||GR[1];
const DA={id:"acc_default",name:"Cash",type:"cash",currency:"₹",emoji:"💵"};

