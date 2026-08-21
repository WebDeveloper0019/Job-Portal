export const ENTRY_LEVEL_HOSPITALITY_ROLES = [
  "Kitchen Helper", "Kitchen Assistant", "Kitchen Staff", "Cook Helper", "Chef Helper",
  "Prep Cook", "Vegetable Cutter", "Food Prep Assistant", "Kitchen Trainee",
  "Dishwasher", "Pot Washer", "Utensil Washer", "Plate Washer", "Kitchen Washer",
  "Kitchen Cleaner", "Cleaning Staff", "Utility Staff", "Utility Boy", "Scullery Staff",
  "Kitchen Steward", "Stewarding Associate", "Garbage Handler", "Waste Management Staff",
  "Canteen Helper", "Mess Helper", "Food Counter Helper", "Food Packing Staff",
  "Packaging Staff", "Food Assembly Staff", "Order Dispatcher", "Counter Staff",
  "Food Court Staff", "QSR Crew", "Fast Food Crew", "Crew Member", "Catering Staff",
  "Banquet Kitchen Staff", "Waiter", "Steward", "F&B Service Staff", "Busser",
  "Table Cleaner", "Runner", "Room Service Attendant", "Cashier - Restaurant",
  "Tea Maker", "Juice Maker", "Beverage Maker", "Barista", "Bartender Helper",
  "Housekeeping Staff", "Room Attendant", "Laundry Attendant", "Public Area Cleaner",
  "Front Office Assistant", "Bell Boy", "Guest Service Associate", "Delivery Packing Staff",
  "Kitchen Porter", "Kitchen Hand", "Pantry Helper", "Canteen Worker",
  "Mess Worker", "Langar Helper", "Catering Helper", "Banquet Helper",
  "Food Production Helper", "Raw Material Handler", "Cold Storage Helper",
];

export const LOCAL_FOOD_ROLES = [
  "Momos Maker", "Momo Maker", "Chinese Fast Food Cook", "Chowmein Maker",
  "Noodles Maker", "Manchurian Cook", "Chaat Maker", "Chaat Cook",
  "Pani Puri Maker", "Golgappa Maker", "Tikki Maker", "Samosa Maker",
  "Kachori Maker", "Pakora Maker", "Snack Cook", "Street Food Cook",
  "Food Cart Cook", "Thela Cook", "Rehri Cook", "Dhaba Cook", "Canteen Cook",
  "Mess Cook", "Home Cook", "Staff Cook", "Personal Cook", "Tea Stall Worker",
  "Tea Maker", "Juice Maker", "Shake Maker", "Sugarcane Juice Maker",
  "Dosa Maker", "Dosa Master", "Idli Maker", "South Indian Cook", "Vada Maker",
  "Paratha Maker", "Puri Maker", "Roti Maker", "Tandoor Cook", "Tandoor Chef",
  "Roll Maker", "Kathi Roll Maker", "Shawarma Maker", "Burger Maker",
  "Sandwich Maker", "Pizza Maker", "Fast Food Cook", "Fried Chicken Cook",
  "Biryani Cook", "Rice Cook", "North Indian Cook", "Chinese Cook",
  "Indian Curry Cook", "Multi Cuisine Cook", "Halwai", "Mithai Karigar",
  "Sweet Maker", "Namkeen Karigar", "Bakery Helper", "Baker", "Cake Decorator",
];

export const PROFESSIONAL_HOSPITALITY_ROLES = [
  "Apprentice Cook", "Commis Chef", "Commis 1", "Commis 2", "Commis 3",
  "Demi Chef", "Demi Chef de Partie", "Chef de Partie", "Senior Chef de Partie",
  "Junior Sous Chef", "Sous Chef", "Senior Sous Chef", "Executive Sous Chef",
  "Head Chef", "Executive Chef", "Corporate Chef", "Indian Curry Chef",
  "South Indian Chef", "Chinese Chef", "Continental Chef", "Italian Chef",
  "Asian Chef", "Thai Chef", "Japanese Chef", "Arabic Chef", "Pantry Chef",
  "Cold Kitchen Chef", "Grill Chef", "Pizza Chef", "Breakfast Chef",
  "Banquet Chef", "Production Chef", "Central Kitchen Chef", "Cloud Kitchen Chef",
  "Pastry Chef", "Bakery Chef", "Butcher", "Meat Cutter", "Fish Cutter",
  "Seafood Prep Staff", "Kitchen Supervisor", "Kitchen Captain", "Kitchen Manager",
  "Central Kitchen Manager", "Cloud Kitchen Manager", "Food Production Manager",
  "Stewarding Supervisor", "Chief Steward", "Restaurant Captain",
  "Restaurant Supervisor", "Restaurant Manager", "Outlet Manager",
  "Assistant Restaurant Manager", "F&B Manager", "Hotel Manager",
  "Store Keeper", "Kitchen Store Keeper", "Purchase Assistant", "Inventory Assistant",
  "Receiving Clerk", "Hygiene Officer", "Food Safety Executive", "Quality Controller",
  "Cook", "Junior Cook", "Senior Cook", "Line Cook", "Station Cook", "Short Order Cook",
  "Breakfast Cook", "Bulk Cook", "Institutional Cook", "School Canteen Cook",
  "Hospital Kitchen Cook", "Hostel Mess Cook", "Langar Cook", "Railway Catering Cook",
  "Flight Kitchen Cook", "Cruise Ship Cook", "Camp Cook", "Offshore Cook",
  "North Indian Chef", "Mughlai Chef", "Awadhi Chef", "Bengali Chef",
  "Gujarati Chef", "Rajasthani Chef", "Punjabi Chef", "Maharashtrian Chef",
  "Goan Chef", "Kerala Chef", "Hyderabadi Chef", "Kashmiri Chef",
  "Mediterranean Chef", "Mexican Chef", "French Chef", "Korean Chef",
  "Vietnamese Chef", "Sushi Chef", "Dim Sum Chef", "Wok Chef",
  "Curry Chef", "Grill Cook", "Fry Cook", "Saute Cook", "Pantry Cook",
  "Cold Kitchen Cook", "Salad Chef", "Soup Chef", "Garde Manger", "Saucier",
  "Rotisserie Cook", "Fish Cook", "Vegetable Cook", "Rice Cook", "Biryani Cook",
  "Night Chef", "Bulk Cooking Chef", "Production Cook", "Commissary Cook",
  "Cloud Kitchen Cook", "Recipe Development Chef", "Research and Development Chef",
  "Personal Chef", "Private Chef", "Diet Cook", "Dietary Cook",
  "Nutrition Kitchen Assistant", "Assistant Baker", "Bread Baker", "Artisan Baker",
  "Pastry Cook", "Pastry Assistant", "Cake Baker", "Chocolate Chef", "Chocolatier",
  "Confectioner", "Dessert Chef", "Ice Cream Maker", "Assistant Butcher",
  "Poultry Cutter", "Fish Cleaner", "Seafood Processor",
  "Food Production Associate", "Food Production Executive", "Meal Packing Staff",
  "Food Dispatch Executive", "Kitchen Dispatcher", "Expeditor",
  "Cloud Kitchen Operations Associate", "Commissary Worker",
  "Shift Supervisor - Kitchen", "Assistant Kitchen Manager",
  "Production Manager - Kitchen", "Commissary Manager", "Restaurant Kitchen Manager",
  "Kitchen Operations Manager", "F&B Production Manager", "Catering Supervisor",
  "Banquet Kitchen Supervisor", "Canteen Supervisor", "Mess Supervisor",
  "Executive Steward", "Stewarding Manager", "Dishwashing Supervisor",
  "Purchase Executive", "Procurement Executive", "Inventory Executive",
  "Food Store Assistant", "Cold Storage Incharge", "Receiving Executive",
  "Cost Controller", "Kitchen Accountant", "Food Cost Analyst",
  "QA Executive - Food", "QC Executive - Food", "Food Safety Manager",
  "HACCP Coordinator", "Kitchen Hygiene Supervisor", "Sanitation Supervisor",
  "Nutritionist - Food Service", "Dietitian - Kitchen", "Menu Planner",
];

const roleTier = (role) => {
  const name = String(role || "").toLowerCase();
  if (/chef|commis|sous|garde manger|saucier/.test(name)) return 0;
  if (/cook|baker|bakery|pastry|halwai|food maker/.test(name)) return 1;
  if (/manager|supervisor|captain|operations|food safety|quality/.test(name)) return 2;
  return 3;
};

export const sortChefRolesFirst = (roles = []) =>
  roles
    .map((role, index) => ({ role, index }))
    .sort((a, b) => roleTier(a.role) - roleTier(b.role) || a.index - b.index)
    .map(({ role }) => role);

export const HOSPITALITY_JOB_TITLES = sortChefRolesFirst([
  ...new Set([
    ...PROFESSIONAL_HOSPITALITY_ROLES,
    ...LOCAL_FOOD_ROLES,
    ...ENTRY_LEVEL_HOSPITALITY_ROLES,
  ]),
]);

export const HOSPITALITY_INTERNSHIP_TITLES = sortChefRolesFirst([
  "Kitchen Helper Trainee", "Kitchen Operations Intern", "Culinary Intern",
  "Food Production Intern", "Commis Chef Trainee", "Tandoor Trainee",
  "Bakery & Pastry Intern", "Bakery Helper Trainee", "Momos Making Trainee",
  "Chinese Fast Food Trainee", "Street Food Operations Trainee",
  "Chaat Preparation Trainee", "South Indian Cooking Trainee", "Dosa Making Trainee",
  "QSR Operations Intern", "Food Packing Intern", "Cloud Kitchen Intern",
  "Canteen Operations Trainee", "Catering Operations Intern", "Banquet Operations Intern",
  "F&B Service Intern", "Waiter Trainee", "Stewarding Trainee", "Barista Intern",
  "Beverage Service Intern", "Housekeeping Intern", "Room Attendant Trainee",
  "Front Office Intern", "Hotel Operations Intern", "Restaurant Management Intern",
  "Store & Inventory Intern", "Food Safety Intern",
  "Cook Trainee", "Apprentice Cook", "Kitchen Assistant Trainee",
  "Food Preparation Trainee", "Indian Cuisine Trainee", "Tandoor Cook Trainee",
  "Continental Kitchen Trainee", "Chinese Kitchen Trainee",
  "Cold Kitchen Trainee", "Garde Manger Trainee", "Butchery Trainee",
  "Bakery Trainee", "Pastry Trainee", "Confectionery Trainee",
  "Production Kitchen Trainee", "Central Kitchen Trainee",
  "Commissary Kitchen Intern", "Institutional Kitchen Intern",
  "Kitchen Stewarding Trainee", "Kitchen Hygiene Intern",
  "Quality Control - Food Intern", "HACCP Intern", "Menu Planning Intern",
  "Food Cost Control Intern", "Purchase & Procurement Intern",
  "Catering Kitchen Intern", "Flight Kitchen Intern",
]);
