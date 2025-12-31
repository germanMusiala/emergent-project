
// Real Car Database for Angola Market
// Contains high-quality images for Brands and specific Models

export const CAR_DATABASE = {
  brands: {
    "Toyota": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/1200px-Toyota_carlogo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1629897048514-3dd7211dc753?w=500&h=300&fit=crop", // Hilux
      models: [
        { name: "Hilux", image: "https://images.unsplash.com/photo-1629897048514-3dd7211dc753?w=500&h=300&fit=crop" },
        { name: "Corolla", image: "https://images.unsplash.com/photo-1623869675781-80aa31012a5a?w=500&h=300&fit=crop" },
        { name: "Land Cruiser", image: "https://images.unsplash.com/photo-1594502184342-28efcb7a3a63?w=500&h=300&fit=crop" },
        { name: "Prado", image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=500&h=300&fit=crop" },
        { name: "Yaris", image: "https://images.unsplash.com/photo-1609526381923-38814a160b21?w=500&h=300&fit=crop" }, // Placeholder
        { name: "Hiace", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" },
        { name: "Fortuner", image: "https://images.unsplash.com/photo-1629897048514-3dd7211dc753?w=500&h=300&fit=crop" }
      ]
    },
    "Ford": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Ford_logo_flat.svg/1200px-Ford_logo_flat.svg.png",
      heroImage: "https://images.unsplash.com/photo-1609526381923-38814a160b21?w=500&h=300&fit=crop", // Ranger
      models: [
        { name: "Ranger", image: "https://images.unsplash.com/photo-1609526381923-38814a160b21?w=500&h=300&fit=crop" },
        { name: "F-150", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" },
        { name: "Explorer", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Focus", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "Transit", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" }
      ]
    },
    "Mitsubishi": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Mitsubishi_logo.svg/1200px-Mitsubishi_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1626077778727-482110521e4e?w=500&h=300&fit=crop", // L200
      models: [
        { name: "L200", image: "https://images.unsplash.com/photo-1626077778727-482110521e4e?w=500&h=300&fit=crop" },
        { name: "Pajero", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Outlander", image: "https://images.unsplash.com/photo-1605218427306-0343d613808d?w=500&h=300&fit=crop" },
        { name: "Canter", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Suzuki": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Suzuki_logo_2.svg/1200px-Suzuki_logo_2.svg.png",
      heroImage: "https://images.unsplash.com/photo-1605218427306-0343d613808d?w=500&h=300&fit=crop", // Jimny
      models: [
        { name: "Jimny", image: "https://images.unsplash.com/photo-1605218427306-0343d613808d?w=500&h=300&fit=crop" },
        { name: "Vitara", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Swift", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "Alto", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" }
      ]
    },
    "Hyundai": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_Motor_Company_logo.svg/1200px-Hyundai_Motor_Company_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop", // Tucson
      models: [
        { name: "Tucson", image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop" },
        { name: "Santa Fe", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Elantra", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "H100", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" },
        { name: "i10", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" }
      ]
    },
    "Kia": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Kia_logo.svg/1200px-Kia_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=500&h=300&fit=crop", // Sportage
      models: [
        { name: "Sportage", image: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=500&h=300&fit=crop" },
        { name: "Sorento", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Rio", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "Picanto", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "K2700", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Mercedes-Benz": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Mercedes-Logo.svg/1200px-Mercedes-Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=500&h=300&fit=crop", // C Class
      models: [
        { name: "Classe C", image: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=500&h=300&fit=crop" },
        { name: "Classe E", image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?w=500&h=300&fit=crop" },
        { name: "GLE", image: "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=500&h=300&fit=crop" },
        { name: "Sprinter", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" },
        { name: "Actros", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Nissan": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Nissan_logo.png/1200px-Nissan_logo.png",
      heroImage: "https://images.unsplash.com/photo-1571127236794-81c0bbfe1ce3?w=500&h=300&fit=crop", // Patrol
      models: [
        { name: "Patrol", image: "https://images.unsplash.com/photo-1571127236794-81c0bbfe1ce3?w=500&h=300&fit=crop" },
        { name: "Navara", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" },
        { name: "Qashqai", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Hardbody", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" }
      ]
    },
    "Volkswagen": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Volkswagen_logo_2019.svg/1200px-Volkswagen_logo_2019.svg.png",
      heroImage: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=500&h=300&fit=crop", // Amarok
      models: [
        { name: "Amarok", image: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=500&h=300&fit=crop" },
        { name: "Polo", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "Golf", image: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=500&h=300&fit=crop" },
        { name: "Transporter", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" }
      ]
    },
    "BMW": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/BMW.svg/1200px-BMW.svg.png",
      heroImage: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500&h=300&fit=crop", // 3 Series
      models: [
        { name: "Série 3", image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500&h=300&fit=crop" },
        { name: "Série 5", image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500&h=300&fit=crop" },
        { name: "X5", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "X3", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" }
      ]
    },
    "Chevrolet": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Chevrolet-logo.png/1200px-Chevrolet-logo.png",
      heroImage: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=500&h=300&fit=crop",
      models: [
        { name: "Spark", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" },
        { name: "N300", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" },
        { name: "Captiva", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" }
      ]
    },
    "Honda": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Honda.svg/1200px-Honda.svg.png",
      heroImage: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500&h=300&fit=crop",
      models: [
        { name: "Civic", image: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500&h=300&fit=crop" },
        { name: "CR-V", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Fit", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" }
      ]
    },
    "Land Rover": {
      logo: "https://upload.wikimedia.org/wikipedia/en/thumb/9/9f/Land_Rover_logo_black.svg/1200px-Land_Rover_logo_black.svg.png",
      heroImage: "https://images.unsplash.com/photo-1606220838315-056192d5e927?w=500&h=300&fit=crop",
      models: [
        { name: "Range Rover", image: "https://images.unsplash.com/photo-1606220838315-056192d5e927?w=500&h=300&fit=crop" },
        { name: "Defender", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Discovery", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" }
      ]
    },
    "Volvo Trucks": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Volvo_Trucks_Logo.svg/1200px-Volvo_Trucks_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [
        { name: "FH", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" },
        { name: "FMX", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    // --- NEW BRANDS ADDED BELOW ---
    "Peugeot": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Peugeot_Logo.svg/1200px-Peugeot_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop", // Placeholder
      models: [
        { name: "208", image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop" },
        { name: "3008", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" }
      ]
    },
    "Renault": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Renault_2007_logo.svg/1200px-Renault_2007_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1503376763036-066120622c74?w=500&h=300&fit=crop",
      models: [
        { name: "Clio", image: "https://images.unsplash.com/photo-1503376763036-066120622c74?w=500&h=300&fit=crop" },
        { name: "Duster", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Master", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" }
      ]
    },
    "Fiat": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Fiat_Logo_2006.svg/1200px-Fiat_Logo_2006.svg.png",
      heroImage: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop",
      models: [
        { name: "Ducato", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" },
        { name: "500", image: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=500&h=300&fit=crop" }
      ]
    },
    "Jeep": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Jeep_Logo.svg/1200px-Jeep_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop",
      models: [
        { name: "Wrangler", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&h=300&fit=crop" },
        { name: "Grand Cherokee", image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=500&h=300&fit=crop" }
      ]
    },
    "Isuzu Trucks": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Isuzu_Motors_Logo.svg/1200px-Isuzu_Motors_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop",
      models: [
        { name: "D-Max", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" },
        { name: "N Series", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Chery": {
      logo: "https://upload.wikimedia.org/wikipedia/en/thumb/2/22/Chery_logo.svg/1200px-Chery_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop",
      models: [
        { name: "Tiggo", image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop" }
      ]
    },
    "Geely": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Geely_Logo.svg/1200px-Geely_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop",
      models: [
        { name: "Coolray", image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&h=300&fit=crop" }
      ]
    },
    "JAC": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/JAC_Motors_Logo.svg/1200px-JAC_Motors_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop",
      models: [
        { name: "T6", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" },
        { name: "Sunray", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" }
      ]
    },
    "Foton": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Foton_Motor_Logo.svg/1200px-Foton_Motor_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [
        { name: "Tunland", image: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&h=300&fit=crop" },
        { name: "Auman", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Scania": {
      logo: "https://upload.wikimedia.org/wikipedia/en/thumb/8/87/Scania_Logo_2017.svg/1200px-Scania_Logo_2017.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [{ name: "R Series", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }]
    },
    "MAN": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/MAN_Logo.svg/1200px-MAN_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [{ name: "TGX", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }]
    },
    "Iveco": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Iveco_logo.svg/1200px-Iveco_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [
        { name: "Daily", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop" },
        { name: "Stralis", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }
      ]
    },
    "Dongfeng": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Dongfeng_Motor_logo.svg/1200px-Dongfeng_Motor_logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [{ name: "DFL", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }]
    },
    "Sinotruk": {
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Sinotruk_Logo.svg/1200px-Sinotruk_Logo.svg.png",
      heroImage: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop",
      models: [{ name: "Howo", image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&h=300&fit=crop" }]
    }
  }
};

// Generic fallback for models not in the list
export const GENERIC_CAR_IMAGE = "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=500&h=300&fit=crop";
