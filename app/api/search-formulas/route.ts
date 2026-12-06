import { openai } from "@ai-sdk/openai"
import { generateObject } from "ai"
import { z } from "zod"
import { metrics, SpanStatusCode, trace } from "@opentelemetry/api"
import { waitUntil } from "@vercel/functions"
import { flushTelemetry } from "@/instrumentation"

const tracer = trace.getTracer("tubefeedtracker.search")
const meter = metrics.getMeter("tubefeedtracker.search")
const searchCount = meter.createCounter("formula_search.requests", { unit: "{request}" })
const searchDuration = meter.createHistogram("formula_search.duration", { unit: "s" })

const FormulaSchema = z.object({
  formulas: z.array(
    z.object({
      name: z.string(),
      brand: z.string(),
      caloriesPerMl: z.number(),
      proteinPerMl: z.number(),
      description: z.string(),
      indications: z.array(z.string()),
      osmolality: z.number().optional(),
      fiberContent: z.string().optional(),
      specialFeatures: z.array(z.string()).optional(),
    }),
  ),
})

// Comprehensive enteral formula database
const ENTERAL_FORMULAS = [
  // ===== KATE FARMS (Plant-based) =====
  {
    name: "Kate Farms Standard 1.0 Plain",
    brand: "Kate Farms",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.049,
    description: "US Plain plant-based organic formula with pea protein, for oral or tube feeding.",
    indications: ["Inadequate intake or increased needs", "Intolerance to other formulas", "Sole-source or supplemental nutrition"],
    osmolality: 320,
    fiberContent: "6 g per 325 mL",
    specialFeatures: ["Plant-based", "Organic", "Pea protein", "Plain flavor"],
  },
  {
    name: "Kate Farms Standard 1.4 Plain",
    brand: "Kate Farms",
    caloriesPerMl: 1.4,
    proteinPerMl: 0.062,
    description: "US Plain calorically dense plant-based organic formula with pea protein, for oral or tube feeding.",
    indications: ["Inadequate intake or increased needs", "Involuntary weight loss", "Intolerance to other formulas"],
    osmolality: 410,
    fiberContent: "5 g per 325 mL",
    specialFeatures: ["Plant-based", "Organic", "Pea protein", "Plain flavor"],
  },
  {
    name: "Kate Farms Peptide 1.5 Plain",
    brand: "Kate Farms",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.074,
    description: "US Plain plant-based organic peptide formula with hydrolyzed pea protein, for oral or tube feeding.",
    indications: ["Impaired GI function or intolerance to other formulas", "Malabsorption", "Shortened feeding schedule or volume restriction"],
    osmolality: 470,
    fiberContent: "5 g per 325 mL",
    specialFeatures: ["Plant-based", "Organic", "Hydrolyzed pea protein", "Plain flavor"],
  },

  // ===== COMPLEAT (Whole Food) =====
  {
    name: "Compleat Pediatric",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.038,
    description: "Whole food blended formula for pediatric patients",
    indications: ["Pediatric nutrition", "Whole food feeding", "Food tolerance"],
    osmolality: 390,
    fiberContent: "3.5g per 250mL",
    specialFeatures: ["Whole food blended", "Pediatric formula", "Natural food ingredients"],
  },
  {
    name: "Compleat",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Whole food blended enteral formula for adults",
    indications: ["General nutrition", "Whole food feeding", "Food tolerance"],
    osmolality: 390,
    fiberContent: "4g per 250mL",
    specialFeatures: ["Whole food blended", "Real food", "Natural ingredients", "Gluten-free"],
  },
  {
    name: "Compleat Plus",
    brand: "Nestlé",
    caloriesPerMl: 1.2,
    proteinPerMl: 0.052,
    description: "Higher calorie whole food blended formula",
    indications: ["Increased caloric needs", "Whole food preference", "Fluid restriction"],
    osmolality: 480,
    fiberContent: "5g per 250mL",
    specialFeatures: ["High calorie", "Whole food", "Increased nutrients"],
  },

  // ===== ELECARE (Hypoallergenic Pediatric) =====
  {
    name: "Elecare Jr.",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.035,
    description: "Hypoallergenic elemental formula for children with allergies",
    indications: ["Food allergies", "Multiple protein intolerance", "Eosinophilic disorders"],
    osmolality: 630,
    fiberContent: "Fiber-free",
    specialFeatures: ["Elemental", "Hypoallergenic", "Pediatric", "Amino acid based"],
  },
  {
    name: "Elecare",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.038,
    description: "Hypoallergenic elemental formula for severe allergies",
    indications: ["Multiple food allergies", "Eosinophilic disorders", "Severe malabsorption"],
    osmolality: 630,
    fiberContent: "Fiber-free",
    specialFeatures: ["Elemental", "Hypoallergenic", "Amino acid based", "Lactose-free"],
  },

  // ===== ABBOTT - STANDARD FORMULAS =====
  {
    name: "Jevity 1.0",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Standard fiber-containing enteral formula",
    indications: ["General nutrition", "Long-term feeding", "GI tolerance"],
    osmolality: 300,
    fiberContent: "14g per 1000mL",
    specialFeatures: ["Fiber-containing", "Lactose-free", "Gluten-free"],
  },
  {
    name: "Jevity 1.2",
    brand: "Abbott",
    caloriesPerMl: 1.2,
    proteinPerMl: 0.056,
    description: "Higher calorie fiber-containing enteral formula",
    indications: ["Increased caloric needs", "Fluid restriction"],
    osmolality: 390,
    fiberContent: "14g per 1000mL",
    specialFeatures: ["High calorie", "Fiber-containing", "Lactose-free"],
  },
  {
    name: "Jevity 1.5",
    brand: "Abbott",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "Very high calorie fiber-containing formula",
    indications: ["Severe fluid restriction", "High caloric needs", "Weight gain"],
    osmolality: 465,
    fiberContent: "14g per 1000mL",
    specialFeatures: ["Very high calorie", "Concentrated", "Fiber-containing"],
  },
  {
    name: "Osmolite 1.0",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Standard isotonic enteral formula without fiber",
    indications: ["GI intolerance", "Post-surgical", "Critical care"],
    osmolality: 300,
    fiberContent: "Fiber-free",
    specialFeatures: ["Isotonic", "Fiber-free", "Easy to digest"],
  },
  {
    name: "Osmolite 1.2",
    brand: "Abbott",
    caloriesPerMl: 1.2,
    proteinPerMl: 0.044,
    description: "Higher calorie isotonic enteral formula",
    indications: ["Increased caloric needs", "Fluid restriction", "Critical care"],
    osmolality: 360,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "Isotonic", "Concentrated nutrition"],
  },
  {
    name: "Osmolite 1.5",
    brand: "Abbott",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "Very high calorie isotonic formula",
    indications: ["Severe fluid restriction", "High caloric needs"],
    osmolality: 450,
    fiberContent: "Fiber-free",
    specialFeatures: ["Very high calorie", "Isotonic", "Concentrated"],
  },

  // ===== ABBOTT - DISEASE-SPECIFIC =====
  {
    name: "Glucerna 1.0",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.042,
    description: "Diabetes-specific enteral formula with modified carbohydrates",
    indications: ["Diabetes", "Glucose intolerance", "Metabolic syndrome"],
    osmolality: 355,
    fiberContent: "15g per 1000mL",
    specialFeatures: ["Diabetes-specific", "Slow-release carbs", "High fiber"],
  },
  {
    name: "Glucerna 1.5",
    brand: "Abbott",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "High calorie diabetes-specific formula",
    indications: ["Diabetes with high caloric needs", "Glucose intolerance"],
    osmolality: 465,
    fiberContent: "15g per 1000mL",
    specialFeatures: ["High calorie", "Diabetes-specific", "High fiber"],
  },
  {
    name: "Pulmocare",
    brand: "Abbott",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "High-fat, low-carb enteral formula for respiratory patients",
    indications: ["COPD", "Respiratory failure", "Ventilator patients"],
    osmolality: 475,
    fiberContent: "Fiber-free",
    specialFeatures: ["High fat", "Low CO2 production", "Concentrated"],
  },
  {
    name: "Nepro",
    brand: "Abbott",
    caloriesPerMl: 2.0,
    proteinPerMl: 0.081,
    description: "Renal enteral formula with modified protein and electrolytes",
    indications: ["Chronic kidney disease", "Dialysis", "Renal insufficiency"],
    osmolality: 665,
    fiberContent: "Fiber-free",
    specialFeatures: ["Renal-specific", "High calorie", "Modified electrolytes", "Low sodium"],
  },
  {
    name: "Nepro ML",
    brand: "Abbott",
    caloriesPerMl: 2.0,
    proteinPerMl: 0.07,
    description: "Renal formula with lower protein and phosphorus",
    indications: ["Chronic kidney disease", "Dialysis", "Mineral metabolism issues"],
    osmolality: 665,
    fiberContent: "Fiber-free",
    specialFeatures: ["Renal-specific", "Low protein", "Low phosphorus"],
  },
  {
    name: "Hepatic-Aid",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Hepatic enteral formula for liver disease patients",
    indications: ["Cirrhosis", "Hepatic encephalopathy", "Liver disease"],
    osmolality: 310,
    fiberContent: "Fiber-free",
    specialFeatures: ["Hepatic formula", "Modified amino acids", "BCAA enriched"],
  },

  // ===== NESTLÉ/PEPTAMEN FORMULAS =====
  {
    name: "Vivonex T.E.N.",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.038,
    description: "Elemental enteral formula with free amino acids",
    indications: ["Malabsorption", "Crohn's disease", "Short gut syndrome"],
    osmolality: 630,
    fiberContent: "Fiber-free",
    specialFeatures: ["Elemental", "Pre-digested", "Hypoallergenic"],
  },
  {
    name: "Vivonex Plus",
    brand: "Nestlé",
    caloriesPerMl: 1.35,
    proteinPerMl: 0.048,
    description: "Higher calorie elemental formula",
    indications: ["Malabsorption with high caloric needs", "Severe GI disease"],
    osmolality: 810,
    fiberContent: "Fiber-free",
    specialFeatures: ["Elemental", "High calorie", "Hypoallergenic"],
  },
  {
    name: "Peptamen",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Semi-elemental enteral formula with peptides",
    indications: ["Maldigestion", "Pancreatitis", "IBD"],
    osmolality: 270,
    fiberContent: "Fiber-free",
    specialFeatures: ["Semi-elemental", "Easy absorption", "MCT oil"],
  },
  {
    name: "Peptamen 1.5",
    brand: "Nestlé",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "Higher calorie semi-elemental peptide formula",
    indications: ["Maldigestion with high needs", "Severe pancreatitis"],
    osmolality: 405,
    fiberContent: "Fiber-free",
    specialFeatures: ["Semi-elemental", "High calorie", "Easy absorption"],
  },
  {
    name: "Peptamen AF",
    brand: "Nestlé",
    caloriesPerMl: 1.2,
    proteinPerMl: 0.048,
    description: "Semi-elemental formula with added arginine and glutamine",
    indications: ["Wound healing", "Immune support", "GI disease"],
    osmolality: 300,
    fiberContent: "Fiber-free",
    specialFeatures: ["Peptides", "Arginine", "Glutamine", "Immunonutrition"],
  },
  {
    name: "Impact",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.056,
    description: "Immune-enhancing enteral formula with arginine, omega-3, nucleotides",
    indications: ["Surgery", "Trauma", "Immune compromise"],
    osmolality: 375,
    fiberContent: "Fiber-free",
    specialFeatures: ["Immune-enhancing", "Arginine", "Omega-3 fatty acids", "Nucleotides"],
  },
  {
    name: "Impact 1.5",
    brand: "Nestlé",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.075,
    description: "High calorie immune-enhancing formula",
    indications: ["Surgery/trauma with high needs", "Critical care"],
    osmolality: 525,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "Immune-enhancing", "Concentrated nutrition"],
  },
  {
    name: "Impact Peptide 1.5",
    brand: "Nestlé",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "High calorie peptide-based immune-enhancing formula",
    indications: ["GI compromise with high needs", "Peptide formula preferred"],
    osmolality: 500,
    fiberContent: "Fiber-free",
    specialFeatures: ["Peptides", "High calorie", "Immune-enhancing"],
  },
  {
    name: "Resource Glutamine",
    brand: "Nestlé",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.035,
    description: "Standard formula enhanced with glutamine",
    indications: ["Critical illness", "Gut healing", "Immune support"],
    osmolality: 295,
    fiberContent: "Fiber-free",
    specialFeatures: ["Glutamine enriched", "Immune support", "Gut health"],
  },

  // ===== WHOLE FOOD FORMULAS =====
  {
    name: "Real Food Blends",
    brand: "Real Food Blends",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Whole food enteral formula made from real ingredients",
    indications: ["Whole food nutrition", "Food allergies", "Natural feeding"],
    osmolality: 300,
    fiberContent: "Natural fiber from whole foods",
    specialFeatures: ["Whole food", "No artificial ingredients", "Allergen-friendly"],
  },
  {
    name: "Liquid Hope",
    brand: "Functional Formularies",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Organic whole food enteral formula",
    indications: ["Whole food nutrition", "Organic feeding", "Food sensitivities"],
    osmolality: 300,
    fiberContent: "Natural fiber from whole foods",
    specialFeatures: ["Organic", "Whole food", "Non-GMO", "Shelf-stable"],
  },
  {
    name: "Liquid Hope For Meals",
    brand: "Functional Formularies",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.035,
    description: "Organic whole food formula for meal replacement",
    indications: ["Partial oral/tube feeding", "Supplement nutrition"],
    osmolality: 320,
    fiberContent: "Natural fiber",
    specialFeatures: ["Organic", "Real food ingredients", "Balanced nutrition"],
  },

  // ===== NUTRICIA FORMULAS =====
  {
    name: "Nutrison",
    brand: "Nutricia",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Standard enteral formula for tube feeding",
    indications: ["General nutrition", "Long-term feeding"],
    osmolality: 285,
    fiberContent: "Fiber-free",
    specialFeatures: ["Lactose-free", "Gluten-free", "Standard formula"],
  },
  {
    name: "Nutrison 1.5",
    brand: "Nutricia",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "High calorie standard formula",
    indications: ["Fluid restriction", "High caloric needs"],
    osmolality: 420,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "Concentrated", "Lactose-free"],
  },
  {
    name: "Nutrison Multi Fiber",
    brand: "Nutricia",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Formula with added dietary fiber",
    indications: ["General nutrition", "Constipation", "Bowel regulation"],
    osmolality: 300,
    fiberContent: "10g per 1000mL",
    specialFeatures: ["Multi-fiber blend", "Bowel health", "Standard calories"],
  },
  {
    name: "Nutrison Standard Fiber",
    brand: "Nutricia",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Fiber-enriched enteral formula",
    indications: ["General nutrition", "Diarrhea prevention", "GI health"],
    osmolality: 310,
    fiberContent: "9g per 1000mL",
    specialFeatures: ["Fiber-enriched", "Lactose-free", "Supports digestion"],
  },
  {
    name: "Nutrison Protein Plus",
    brand: "Nutricia",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.06,
    description: "High protein enteral formula",
    indications: ["High protein needs", "Wound healing", "Muscle recovery"],
    osmolality: 295,
    fiberContent: "Fiber-free",
    specialFeatures: ["High protein", "Muscle support", "Wound healing"],
  },
  {
    name: "Nutrison Diabet",
    brand: "Nutricia",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Diabetes-specific formula with controlled carbohydrates",
    indications: ["Diabetes", "Glucose intolerance"],
    osmolality: 310,
    fiberContent: "12g per 1000mL",
    specialFeatures: ["Diabetes-specific", "High fiber", "Slow-release carbs"],
  },

  // ===== FRESENIUS FORMULAS =====
  {
    name: "Fresubin 1000 Complete",
    brand: "Fresenius",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Nutritionally complete enteral formula",
    indications: ["General nutrition", "Complete nutrition"],
    osmolality: 285,
    fiberContent: "Fiber-free",
    specialFeatures: ["Complete formula", "Lactose-free", "Gluten-free"],
  },
  {
    name: "Fresubin Energy",
    brand: "Fresenius",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "High-energy enteral formula for increased caloric needs",
    indications: ["Increased caloric needs", "Fluid restriction", "High energy requirements"],
    osmolality: 430,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "Concentrated", "Lactose-free"],
  },
  {
    name: "Fresubin Energy Fibre",
    brand: "Fresenius",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "High-energy enteral formula with added fiber for improved digestion",
    indications: ["Increased caloric needs", "Fluid restriction", "Bowel regulation", "GI health"],
    osmolality: 450,
    fiberContent: "6g per 200mL",
    specialFeatures: ["High calorie", "Fiber-enriched", "Multi-fiber blend", "Lactose-free"],
  },
  {
    name: "Fresubin Original",
    brand: "Fresenius",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Standard complete enteral nutrition formula",
    indications: ["General nutrition", "Long-term feeding", "Routine nutrition"],
    osmolality: 300,
    fiberContent: "Fiber-free",
    specialFeatures: ["Standard formula", "Lactose-free", "Balanced nutrition"],
  },
  {
    name: "Fresubin Protein Energy",
    brand: "Fresenius",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.075,
    description: "High-energy, high-protein formula for advanced nutritional support",
    indications: ["High protein needs", "Wound healing", "Muscle recovery", "Increased caloric needs"],
    osmolality: 440,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "High protein", "Concentrated nutrition"],
  },
  {
    name: "Fresubin Protein Energy Fibre",
    brand: "Fresenius",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.075,
    description: "High-energy, high-protein formula with added fiber",
    indications: ["High protein needs", "Wound healing", "Bowel regulation", "Muscle support"],
    osmolality: 460,
    fiberContent: "6g per 200mL",
    specialFeatures: ["High calorie", "High protein", "Fiber-enriched", "Concentrated"],
  },
  {
    name: "Fresubin 2kcal Drink",
    brand: "Fresenius",
    caloriesPerMl: 2.0,
    proteinPerMl: 0.075,
    description: "Very high calorie enteral formula concentrate",
    indications: ["Severe fluid restriction", "Very high caloric needs"],
    osmolality: 610,
    fiberContent: "Fiber-free",
    specialFeatures: ["Very high calorie", "Concentrated", "Drinkable"],
  },

  // ===== NUTRIENT DENSE ENERGY FORMULAS =====
  {
    name: "Fortisip",
    brand: "Nutricia",
    caloriesPerMl: 2.0,
    proteinPerMl: 0.08,
    description: "Fortified, complete, ready-to-drink high-calorie nutritional supplement",
    indications: ["High caloric needs", "Fluid restriction", "Malnutrition", "Weight loss"],
    osmolality: 520,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie concentrate", "Ready-to-drink", "Complete nutrition", "Lactose-free"],
  },
  {
    name: "Fortisip Compact",
    brand: "Nutricia",
    caloriesPerMl: 2.4,
    proteinPerMl: 0.1,
    description: "Compact, very high-calorie ready-to-drink supplement in small volumes",
    indications: ["Severe fluid restriction", "Very high caloric needs", "Malnutrition"],
    osmolality: 620,
    fiberContent: "Fiber-free",
    specialFeatures: ["Very high calorie", "Compact portion", "Complete protein", "Concentrated"],
  },
  {
    name: "Fortisip Plus",
    brand: "Nutricia",
    caloriesPerMl: 2.4,
    proteinPerMl: 0.12,
    description: "High-calorie, high-protein nutritional supplement with extra protein",
    indications: ["High protein needs", "Muscle recovery", "Wound healing", "Malnutrition"],
    osmolality: 640,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "High protein", "Complete nutrition", "Concentrated"],
  },
  {
    name: "Fortisip Bottle",
    brand: "Nutricia",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "Ready-to-drink high-energy supplement in bottle format",
    indications: ["Moderate caloric needs", "Convenient nutrition", "Supplementary feeding"],
    osmolality: 380,
    fiberContent: "Fiber-free",
    specialFeatures: ["Convenient format", "High calorie", "Complete nutrition", "Lactose-free"],
  },
  {
    name: "Fortisip Fibre",
    brand: "Nutricia",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.06,
    description: "High-calorie supplement with added dietary fiber",
    indications: ["High caloric needs", "Constipation prevention", "Bowel health"],
    osmolality: 430,
    fiberContent: "3.75g per 200mL",
    specialFeatures: ["High calorie", "Fiber-enriched", "Multi-fiber blend", "Complete nutrition"],
  },

  // ===== BAXTER/APPLIED NUTRITION =====
  {
    name: "Isosource 1.5",
    brand: "Baxter",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.063,
    description: "Balanced nutrition formula with higher calories",
    indications: ["Increased caloric needs", "Fluid restriction"],
    osmolality: 375,
    fiberContent: "Fiber-free",
    specialFeatures: ["Balanced nutrition", "High calorie", "MCT oil source"],
  },
  {
    name: "Isosource HN",
    brand: "Baxter",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.042,
    description: "High-nitrogen formula for increased protein needs",
    indications: ["High protein needs", "Wound healing", "Muscle support"],
    osmolality: 300,
    fiberContent: "Fiber-free",
    specialFeatures: ["High protein", "Nitrogen-rich", "Wound support"],
  },
  {
    name: "Isosource VHN",
    brand: "Baxter",
    caloriesPerMl: 1.2,
    proteinPerMl: 0.06,
    description: "Very high-nitrogen formula with concentrated protein",
    indications: ["Very high protein needs", "Critical care", "Trauma"],
    osmolality: 340,
    fiberContent: "Fiber-free",
    specialFeatures: ["Very high protein", "High calorie", "Concentrated nitrogen"],
  },

  // ===== ABBOTT ADDITIONAL FORMULAS =====
  {
    name: "Ensure High Protein",
    brand: "Abbott",
    caloriesPerMl: 1.1,
    proteinPerMl: 0.063,
    description: "Nutritionally complete ready-to-drink supplement with added protein",
    indications: ["High protein needs", "Muscle support", "Supplementary nutrition"],
    osmolality: 390,
    fiberContent: "Fiber-free",
    specialFeatures: ["High protein", "Ready-to-drink", "Complete nutrition"],
  },
  {
    name: "Ensure Plus",
    brand: "Abbott",
    caloriesPerMl: 1.5,
    proteinPerMl: 0.055,
    description: "High-calorie nutritional supplement for increased energy needs",
    indications: ["Increased caloric needs", "Weight management", "Malnutrition"],
    osmolality: 450,
    fiberContent: "Fiber-free",
    specialFeatures: ["High calorie", "Convenient format", "Complete nutrition"],
  },
  {
    name: "Ensure Fiber",
    brand: "Abbott",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.04,
    description: "Complete nutrition with added dietary fiber",
    indications: ["General nutrition", "Constipation prevention", "Bowel health"],
    osmolality: 345,
    fiberContent: "4g per 237mL",
    specialFeatures: ["Fiber-enriched", "Complete nutrition", "Bowel health support"],
  },
  {
    name: "Ensure Homestyle",
    brand: "Abbott",
    caloriesPerMl: 1.06,
    proteinPerMl: 0.04,
    description: "Whole food-style enteral nutrition supplement",
    indications: ["General nutrition", "Whole food preference", "Routine feeding"],
    osmolality: 350,
    fiberContent: "Fiber-free",
    specialFeatures: ["Whole food style", "Natural taste", "Balanced nutrition"],
  },

  // ===== MEAD JOHNSON FORMULAS =====
  {
    name: "Enfocus Lipil",
    brand: "Mead Johnson",
    caloriesPerMl: 0.67,
    proteinPerMl: 0.018,
    description: "Pediatric protein hydrolysate formula",
    indications: ["Pediatric patients", "Allergy", "Sensitive digestion"],
    osmolality: 280,
    fiberContent: "Fiber-free",
    specialFeatures: ["Pediatric formula", "Protein hydrolysate", "Easy to digest"],
  },
  {
    name: "Portagen",
    brand: "Mead Johnson",
    caloriesPerMl: 1.0,
    proteinPerMl: 0.035,
    description: "Formula with MCT oil for fat malabsorption",
    indications: ["Fat malabsorption", "Cystic fibrosis", "Pancreatic insufficiency"],
    osmolality: 300,
    fiberContent: "Fiber-free",
    specialFeatures: ["MCT oil", "Easy fat absorption", "Low lactose"],
  },
]

const MANUFACTURER_REFERENCES: Record<string, {
  label: string
  url?: string
  documentUrl?: string
  checkedAt: string
  note: string
  nutritionChecked?: boolean
}> = {
  "Kate Farms Standard 1.0 Plain": {
    "label": "Kate Farms Standard 1.0 Plain (US)",
    "checkedAt": "2026-12-06",
    "note": "Plain formula. Calorie density, protein, fiber, and osmolality checked against the manufacturer sheet. Protein uses the published 49 g/L; fiber uses the 325 mL carton.",
    "url": "https://katefarmsmedical.com/products/standard-1-0-plain/",
    "documentUrl": "https://a.storyblok.com/f/291244382230735/1101580x1101580/c328b1ce42/kate-farms-standard-1-0-plain-product-detail-sheet.pdf",
    "nutritionChecked": true
  },
  "Kate Farms Standard 1.4 Plain": {
    "label": "Kate Farms Standard 1.4 Plain (US)",
    "checkedAt": "2026-12-06",
    "note": "Replaces the incorrect Standard 1.5 entry. Plain formula. Calorie density, protein, fiber, and osmolality checked against the manufacturer sheet. Protein uses the published 62 g/L; fiber uses the 325 mL carton.",
    "url": "https://katefarmsmedical.com/products/standard-1-4-plain/",
    "documentUrl": "https://a.storyblok.com/f/291244382230735/885075x885075/d2e1843f9c/kate-farms-standard-1-4-plain-product-detail-sheet.pdf",
    "nutritionChecked": true
  },
  "Kate Farms Peptide 1.5 Plain": {
    "label": "Kate Farms Peptide 1.5 Plain (US)",
    "checkedAt": "2026-12-06",
    "note": "Plain formula. Uses the specified 1.5 cal/mL density and published 74 g protein/L. The nutrition table separately lists 500 kcal per 325 mL (1538 kcal/L). Check the package and care-team instructions when using calorie totals. Fiber is 5 g per 325 mL; osmolality is 470 mOsm/kg.",
    "url": "https://katefarmsmedical.com/products/peptide-1-5-plain/",
    "documentUrl": "https://a.storyblok.com/f/291244382230735/1037132x1037132/6c4fe49f3a/pds_adultpeptide1-5plain_041725_us-p15-00004_tetra-only_digital.pdf",
    "nutritionChecked": true
  },
  "Compleat Pediatric": {
    "label": "Compleat Pediatric Original 1.0 (US)",
    "checkedAt": "2026-12-06",
    "note": "US Original 1.0, unflavored. Do not confuse with Standard, Peptide, or Organic Blends versions. Stored nutrition values still need reconciliation.",
    "url": "https://www.nestlemedicalhub.com/products/compleat-pediatric"
  },
  "Compleat": {
    "label": "Compleat Original 1.0 (US)",
    "checkedAt": "2026-12-06",
    "note": "US Original 1.0, unflavored. Manufacturer nutrition differs from stored catalog values; reconciliation is pending.",
    "url": "https://www.nestlemedicalhub.com/products/compleat"
  },
  "Compleat Plus": {
    "label": "Exact US source not established",
    "checkedAt": "2026-12-06",
    "note": "No exact US manufacturer nutrition source found for Compleat Plus 1.2. Do not substitute Original 1.5 or Organic Blends 1.2 without identifying the intended product."
  },
  "Elecare Jr.": {
    "label": "Abbott EleCare Jr (US)",
    "checkedAt": "2026-12-06",
    "note": "Powder. The source includes powder and prepared-liquid tables and different flavors. Match the prescribed preparation before comparing per-mL values; stored values are not reconciled.",
    "url": "https://www.abbottnutrition.com/our-products/elecare-jr"
  },
  "Elecare": {
    "label": "Abbott EleCare for Infants (US)",
    "checkedAt": "2026-12-06",
    "note": "Infant powder, distinct from EleCare Jr. Nutrition depends on preparation. The stored 1.0 cal/mL must not be assumed to describe standard infant preparation; reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/our-products/elecare-for-infants"
  },
  "Jevity 1.0": {
    "label": "Abbott Jevity 1.0 Cal — US 2024–2025 guide, PDF page 67",
    "checkedAt": "2026-12-06",
    "note": "Dated manufacturer nutrition reference. Product availability and current label must be confirmed; stored values are not reconciled.",
    "url": "https://www.abbottnutrition.com/content/dam/an/abbottnutrition/pdf/product-guides/2025%20Abbott%20Nutrition%20Adult%20Product%20Reference.pdf#page=67"
  },
  "Jevity 1.2": {
    "label": "Abbott Jevity 1.2 Cal (US)",
    "checkedAt": "2026-12-06",
    "note": "Select the matching container size in the nutrition table. Protein and fiber differ from stored catalog values; reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/our-products/jevity-1_2-cal"
  },
  "Jevity 1.5": {
    "label": "Abbott Jevity 1.5 Cal (US)",
    "checkedAt": "2026-12-06",
    "note": "Select the matching container size in the nutrition table. Stored values, including protein and fiber, are not reconciled.",
    "url": "https://www.abbottnutrition.com/our-products/jevity-1_5-cal"
  },
  "Osmolite 1.0": {
    "label": "Abbott Osmolite 1.0 Cal — US 2021–2022 guide, PDF page 133",
    "checkedAt": "2026-12-06",
    "note": "Historical manufacturer nutrition reference. It does not establish current availability or that the stored values are current. Reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/content/dam/an/abbottnutrition/pdf/product-guides/Adult%20Nutrition%20Product%20Guide.pdf#page=133"
  },
  "Osmolite 1.2": {
    "label": "Abbott Osmolite 1.2 Cal (US)",
    "checkedAt": "2026-12-06",
    "note": "US product nutrition table. The published protein value differs from the catalog; reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/our-products/osmolite-1_2-cal"
  },
  "Osmolite 1.5": {
    "label": "Abbott Osmolite 1.5 Cal (US)",
    "checkedAt": "2026-12-06",
    "note": "US product nutrition table. Stored values and descriptive claims are not reconciled.",
    "url": "https://www.abbottnutrition.com/our-products/osmolite-1_5-cal"
  },
  "Glucerna 1.0": {
    "label": "Abbott Glucerna 1.0 Cal — US 2024–2025 guide, PDF page 49",
    "checkedAt": "2026-12-06",
    "note": "Dated manufacturer nutrition reference. Match flavor and serving size, confirm current product availability, and reconcile stored values before use.",
    "url": "https://www.abbottnutrition.com/content/dam/an/abbottnutrition/pdf/product-guides/2025%20Abbott%20Nutrition%20Adult%20Product%20Reference.pdf#page=49"
  },
  "Glucerna 1.5": {
    "label": "Abbott Glucerna 1.5 Cal (US)",
    "checkedAt": "2026-12-06",
    "note": "Select the matching container size in the nutrition table. Stored protein and other nutrition fields are not reconciled.",
    "url": "https://www.abbottnutrition.com/our-products/glucerna-1_5-cal"
  },
  "Pulmocare": {
    "label": "Abbott Pulmocare — US 2021–2022 guide, PDF page 203",
    "checkedAt": "2026-12-06",
    "note": "Historical manufacturer nutrition reference. It does not establish current availability or that the stored values are current. Reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/content/dam/an/abbottnutrition/pdf/product-guides/Adult%20Nutrition%20Product%20Guide.pdf#page=203"
  },
  "Nepro": {
    "label": "Abbott Nepro with CARBSTEADY (US)",
    "checkedAt": "2026-12-06",
    "note": "US Nepro with CARBSTEADY, including 420 kcal per 237 mL. Stored 2.0 cal/mL and fiber-free values do not match this version; reconciliation is pending.",
    "url": "https://www.abbottnutrition.com/our-products/nepro-with-carbsteady"
  },
  "Nepro ML": {
    "label": "Exact US source not established",
    "checkedAt": "2026-12-06",
    "note": "No exact US manufacturer nutrition source found for Nepro ML. Do not substitute Nepro with CARBSTEADY or a non-US low-protein product."
  },
  "Hepatic-Aid": {
    "label": "Exact US source not established",
    "checkedAt": "2026-12-06",
    "note": "No current exact US manufacturer nutrition source established for this entry. Its identity, manufacturer, and availability need confirmation before assigning a source."
  }
}

// Build a compact text representation of the formula database for the AI prompt
function buildFormulaDatabaseContext(): string {
  return ENTERAL_FORMULAS.map(
    (f) =>
      `${f.name} | ${f.brand} | ${f.caloriesPerMl} cal/mL | ${f.proteinPerMl} g protein/mL | ${f.description} | Indications: ${f.indications.join(", ")}${f.osmolality ? ` | Osmolality: ${f.osmolality}` : ""}${f.fiberContent ? ` | Fiber: ${f.fiberContent}` : ""}${f.specialFeatures ? ` | Features: ${f.specialFeatures.join(", ")}` : ""}`,
  ).join("\n")
}

const FORMULA_DATABASE_CONTEXT = buildFormulaDatabaseContext()

const SYSTEM_PROMPT = `You are an enteral nutrition formula search assistant. You help healthcare providers and caregivers find the right tube feeding formulas based on their search queries.

You have access to the following enteral formula database. You MUST ONLY return formulas that exist in this database. Do NOT invent or hallucinate formulas.

FORMULA DATABASE:
${FORMULA_DATABASE_CONTEXT}

INSTRUCTIONS:
- Analyze the user's search query to understand what they're looking for
- Return the most relevant formulas from the database (up to 5 results)
- Consider brand names, medical conditions, nutritional requirements, special features, and general descriptions
- If the query is vague, return a diverse set of relevant options
- If the query mentions a condition not directly listed, use your medical knowledge to match appropriate formulas
- Return the complete formula data exactly as it appears in the database
- Return formulas sorted by relevance to the query`

function textFallbackSearch(query: string) {
  const searchTerm = query.toLowerCase().trim()
  return ENTERAL_FORMULAS.filter((f) => {
    const searchable = [
      f.name,
      f.brand,
      f.description,
      ...f.indications,
      ...(f.specialFeatures || []),
      f.fiberContent || "",
    ]
      .join(" ")
      .toLowerCase()
    return searchable.includes(searchTerm)
  }).slice(0, 5)
}

const WEB_SEARCH_PROMPT = `You are a nutritional formula search assistant. Given a search query, return matching nutritional formulas with accurate data.

INSTRUCTIONS:
- Search your knowledge for ANY nutritional formula matching the query (baby formulas, pediatric formulas, enteral formulas, any liquid nutrition product)
- Return up to 5 matching formulas with accurate nutritional data
- Include calories per mL, protein per mL (in grams), and a helpful description
- If you are not confident in the exact nutritional values, provide your best estimate based on known manufacturer data
- Return formulas sorted by relevance to the query`

export async function POST(request: Request) {
  return tracer.startActiveSpan("formula_search", async (span) => {
    const started = performance.now()
    let source = "validation"
    let outcome = "invalid_request"

    try {
      let query: string

      try {
        const body = await request.json()
        query = body.query
      } catch {
        return Response.json({ error: "Invalid request body" }, { status: 400 })
      }

      if (typeof query !== "string" || query.trim().length === 0) {
        return Response.json({ error: "Search query is required" }, { status: 400 })
      }

      // Step 1: Search local database first (free, instant, works offline)
      source = "local"
      const localResults = tracer.startActiveSpan("formula_search.catalog", (catalogSpan) => {
        try {
          const results = textFallbackSearch(query)
          catalogSpan.setAttribute("search.result_count", results.length)
          return results
        } finally {
          catalogSpan.end()
        }
      })

      if (localResults.length > 0) {
        outcome = "success"
        span.setAttribute("search.result_count", localResults.length)
        console.log("✅ Local DB match, found:", localResults.length, "formulas")
        const formulas = localResults.map((f) => ({
          ...f,
          verified: false,
          dataOrigin: "catalog",
          manufacturerReference: MANUFACTURER_REFERENCES[f.name],
        }))
        return Response.json({ formulas })
      }

      // Step 2: No local results — try OpenAI for broader web knowledge
      source = "ai"
      console.log("🔍 No local results for:", query, "— searching with AI")

      return await tracer.startActiveSpan("formula_search.ai", async (aiSpan) => {
        aiSpan.setAttribute("gen_ai.request.model", "gpt-4o-mini")
        try {
          const { object } = await generateObject({
            model: openai("gpt-4o-mini"),
            schema: FormulaSchema,
            system: WEB_SEARCH_PROMPT,
            prompt: `Search for nutritional formulas matching: "${query}"`,
            maxRetries: 1,
          })

          const webResults = (object.formulas || []).map((f) => ({ ...f, verified: false, dataOrigin: "ai" }))
          outcome = webResults.length > 0 ? "success" : "no_results"
          aiSpan.setAttribute("search.result_count", webResults.length)
          span.setAttribute("search.result_count", webResults.length)
          console.log("AI-generated matches:", webResults.length, "formulas")
          return Response.json({ formulas: webResults })
        } catch (error) {
          outcome = "ai_error"
          aiSpan.setStatus({ code: SpanStatusCode.ERROR })
          span.setStatus({ code: SpanStatusCode.ERROR })
          console.error("❌ AI search failed:", error)
          return Response.json({ formulas: [] })
        } finally {
          aiSpan.end()
        }
      })
    } catch (error) {
      outcome = "error"
      span.setStatus({ code: SpanStatusCode.ERROR })
      throw error
    } finally {
      const attributes = { "search.source": source, "search.outcome": outcome }
      span.setAttributes(attributes)
      searchCount.add(1, attributes)
      searchDuration.record((performance.now() - started) / 1000, attributes)
      span.end()
      if (process.env.VERCEL && process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
        waitUntil(flushTelemetry())
      }
    }
  })
}
