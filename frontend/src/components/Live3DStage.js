import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Comprehensive car brands used in Angola (including trucks, commercial, vans)
export const ANGOLA_CAR_BRANDS = {
  // Popular Passenger Cars
  passenger: [
    { name: "Toyota", logo: "🚗", country: "Japão", popular: true },
    { name: "Honda", logo: "🚗", country: "Japão", popular: true },
    { name: "Nissan", logo: "🚗", country: "Japão", popular: true },
    { name: "Hyundai", logo: "🚗", country: "Coreia do Sul", popular: true },
    { name: "Kia", logo: "🚗", country: "Coreia do Sul", popular: true },
    { name: "Mercedes-Benz", logo: "⭐", country: "Alemanha", popular: true },
    { name: "BMW", logo: "🔵", country: "Alemanha", popular: true },
    { name: "Audi", logo: "⚫", country: "Alemanha", popular: true },
    { name: "Volkswagen", logo: "🔷", country: "Alemanha", popular: true },
    { name: "Ford", logo: "🔵", country: "EUA", popular: true },
    { name: "Chevrolet", logo: "➕", country: "EUA", popular: true },
    { name: "Mazda", logo: "🔴", country: "Japão", popular: false },
    { name: "Mitsubishi", logo: "💎", country: "Japão", popular: true },
    { name: "Suzuki", logo: "🔵", country: "Japão", popular: false },
    { name: "Subaru", logo: "⭐", country: "Japão", popular: false },
    { name: "Peugeot", logo: "🦁", country: "França", popular: true },
    { name: "Renault", logo: "💛", country: "França", popular: true },
    { name: "Citroën", logo: "🔷", country: "França", popular: false },
    { name: "Fiat", logo: "🔴", country: "Itália", popular: false },
    { name: "Jeep", logo: "🟢", country: "EUA", popular: true },
    { name: "Land Rover", logo: "🟢", country: "Reino Unido", popular: true },
    { name: "Range Rover", logo: "🟢", country: "Reino Unido", popular: true },
    { name: "Lexus", logo: "🔷", country: "Japão", popular: false },
    { name: "Porsche", logo: "🔴", country: "Alemanha", popular: false },
    { name: "Volvo", logo: "🔵", country: "Suécia", popular: false },
    { name: "Chery", logo: "🔴", country: "China", popular: true },
    { name: "Geely", logo: "🔵", country: "China", popular: true },
    { name: "BYD", logo: "🔵", country: "China", popular: true },
    { name: "Great Wall", logo: "🔷", country: "China", popular: false },
    { name: "JAC", logo: "🔵", country: "China", popular: true },
  ],
  // Trucks
  trucks: [
    { name: "Volvo Trucks", logo: "🚛", country: "Suécia", popular: true },
    { name: "Scania", logo: "🚛", country: "Suécia", popular: true },
    { name: "MAN", logo: "🚛", country: "Alemanha", popular: true },
    { name: "DAF", logo: "🚛", country: "Holanda", popular: false },
    { name: "Iveco", logo: "🚛", country: "Itália", popular: true },
    { name: "Mercedes-Benz Trucks", logo: "🚛", country: "Alemanha", popular: true },
    { name: "Hino", logo: "🚛", country: "Japão", popular: true },
    { name: "Isuzu Trucks", logo: "🚛", country: "Japão", popular: true },
    { name: "Mitsubishi Fuso", logo: "🚛", country: "Japão", popular: true },
    { name: "Dongfeng", logo: "🚛", country: "China", popular: true },
    { name: "FAW", logo: "🚛", country: "China", popular: true },
    { name: "Sinotruk", logo: "🚛", country: "China", popular: true },
    { name: "Foton", logo: "🚛", country: "China", popular: true },
    { name: "Shacman", logo: "🚛", country: "China", popular: false },
    { name: "CAMC", logo: "🚛", country: "China", popular: false },
  ],
  // Commercial & Vans
  commercial: [
    { name: "Mercedes Sprinter", logo: "🚐", country: "Alemanha", popular: true },
    { name: "Ford Transit", logo: "🚐", country: "EUA", popular: true },
    { name: "Volkswagen Transporter", logo: "🚐", country: "Alemanha", popular: true },
    { name: "Renault Master", logo: "🚐", country: "França", popular: true },
    { name: "Fiat Ducato", logo: "🚐", country: "Itália", popular: true },
    { name: "Peugeot Boxer", logo: "🚐", country: "França", popular: false },
    { name: "Citroën Jumper", logo: "🚐", country: "França", popular: false },
    { name: "Iveco Daily", logo: "🚐", country: "Itália", popular: true },
    { name: "Toyota Hiace", logo: "🚐", country: "Japão", popular: true },
    { name: "Nissan NV", logo: "🚐", country: "Japão", popular: false },
    { name: "Hyundai H350", logo: "🚐", country: "Coreia do Sul", popular: false },
    { name: "JAC Sunray", logo: "🚐", country: "China", popular: true },
    { name: "Foton View", logo: "🚐", country: "China", popular: true },
    { name: "King Long", logo: "🚐", country: "China", popular: true },
    { name: "Golden Dragon", logo: "🚐", country: "China", popular: false },
  ],
  // Pickups
  pickups: [
    { name: "Toyota Hilux", logo: "🛻", country: "Japão", popular: true },
    { name: "Ford Ranger", logo: "🛻", country: "EUA", popular: true },
    { name: "Nissan Navara", logo: "🛻", country: "Japão", popular: true },
    { name: "Mitsubishi L200", logo: "🛻", country: "Japão", popular: true },
    { name: "Isuzu D-Max", logo: "🛻", country: "Japão", popular: true },
    { name: "Volkswagen Amarok", logo: "🛻", country: "Alemanha", popular: true },
    { name: "Chevrolet S10", logo: "🛻", country: "EUA", popular: false },
    { name: "Great Wall Wingle", logo: "🛻", country: "China", popular: true },
    { name: "JAC T6", logo: "🛻", country: "China", popular: true },
    { name: "Foton Tunland", logo: "🛻", country: "China", popular: false },
  ]
};

// All brands flattened for search
export const ALL_BRANDS = [
  ...ANGOLA_CAR_BRANDS.passenger,
  ...ANGOLA_CAR_BRANDS.trucks,
  ...ANGOLA_CAR_BRANDS.commercial,
  ...ANGOLA_CAR_BRANDS.pickups
];

// Comprehensive car parts list
export const CAR_PARTS_LIST = [
  // Motor & Transmissão
  { id: "motor_completo", name: "Motor Completo", category: "Motor", icon: "⚙️", popular: true },
  { id: "bloco_motor", name: "Bloco do Motor", category: "Motor", icon: "⚙️", popular: false },
  { id: "cabeca_motor", name: "Cabeça do Motor", category: "Motor", icon: "⚙️", popular: true },
  { id: "pistao", name: "Pistão", category: "Motor", icon: "🔩", popular: true },
  { id: "biela", name: "Biela", category: "Motor", icon: "🔩", popular: false },
  { id: "virabrequim", name: "Virabrequim", category: "Motor", icon: "⚙️", popular: false },
  { id: "arvore_cames", name: "Árvore de Cames", category: "Motor", icon: "⚙️", popular: false },
  { id: "valvulas", name: "Válvulas", category: "Motor", icon: "🔩", popular: true },
  { id: "junta_cabeca", name: "Junta da Cabeça", category: "Motor", icon: "📋", popular: true },
  { id: "caixa_cambio", name: "Caixa de Câmbio", category: "Motor", icon: "⚙️", popular: true },
  { id: "embreagem", name: "Kit Embreagem", category: "Motor", icon: "⭕", popular: true },
  { id: "disco_embreagem", name: "Disco de Embreagem", category: "Motor", icon: "⭕", popular: true },
  { id: "plato_embreagem", name: "Platô de Embreagem", category: "Motor", icon: "⭕", popular: false },
  { id: "rolamento_embreagem", name: "Rolamento de Embreagem", category: "Motor", icon: "⭕", popular: false },
  { id: "correia_dentada", name: "Correia Dentada", category: "Motor", icon: "➰", popular: true },
  { id: "tensor_correia", name: "Tensor da Correia", category: "Motor", icon: "🔧", popular: false },
  { id: "bomba_oleo", name: "Bomba de Óleo", category: "Motor", icon: "💧", popular: true },
  { id: "carter", name: "Cárter", category: "Motor", icon: "📦", popular: false },
  { id: "filtro_oleo", name: "Filtro de Óleo", category: "Motor", icon: "🔘", popular: true },
  { id: "filtro_ar", name: "Filtro de Ar", category: "Motor", icon: "🌬️", popular: true },
  { id: "filtro_combustivel", name: "Filtro de Combustível", category: "Motor", icon: "⛽", popular: true },
  { id: "velas_ignicao", name: "Velas de Ignição", category: "Motor", icon: "⚡", popular: true },
  { id: "bobina_ignicao", name: "Bobina de Ignição", category: "Motor", icon: "⚡", popular: true },
  { id: "injetor", name: "Injetor de Combustível", category: "Motor", icon: "💉", popular: true },
  { id: "bomba_combustivel", name: "Bomba de Combustível", category: "Motor", icon: "⛽", popular: true },
  
  // Travagem
  { id: "disco_travao", name: "Disco de Travão", category: "Travagem", icon: "⭕", popular: true },
  { id: "pastilhas_travao", name: "Pastilhas de Travão", category: "Travagem", icon: "🟫", popular: true },
  { id: "pinca_travao", name: "Pinça de Travão", category: "Travagem", icon: "🔧", popular: true },
  { id: "tambor_travao", name: "Tambor de Travão", category: "Travagem", icon: "🥁", popular: false },
  { id: "sapatas_travao", name: "Sapatas de Travão", category: "Travagem", icon: "🟫", popular: true },
  { id: "bomba_travao", name: "Bomba de Travão", category: "Travagem", icon: "💧", popular: true },
  { id: "servo_travao", name: "Servo Freio", category: "Travagem", icon: "⚙️", popular: false },
  { id: "cilindro_roda", name: "Cilindro de Roda", category: "Travagem", icon: "🔘", popular: false },
  { id: "mangueira_travao", name: "Mangueira de Travão", category: "Travagem", icon: "〰️", popular: false },
  { id: "fluido_travao", name: "Fluido de Travão", category: "Travagem", icon: "💧", popular: true },
  { id: "abs_sensor", name: "Sensor ABS", category: "Travagem", icon: "📡", popular: true },
  { id: "modulo_abs", name: "Módulo ABS", category: "Travagem", icon: "🖥️", popular: false },
  { id: "cabo_travao_mao", name: "Cabo Travão de Mão", category: "Travagem", icon: "〰️", popular: false },
  
  // Suspensão e Direção
  { id: "amortecedor", name: "Amortecedor", category: "Suspensao", icon: "📍", popular: true },
  { id: "mola_suspensao", name: "Mola de Suspensão", category: "Suspensao", icon: "🌀", popular: true },
  { id: "braco_suspensao", name: "Braço de Suspensão", category: "Suspensao", icon: "🦾", popular: true },
  { id: "rotula", name: "Rótula", category: "Suspensao", icon: "🔵", popular: true },
  { id: "bieleta", name: "Bieleta", category: "Suspensao", icon: "🔗", popular: true },
  { id: "silent_block", name: "Silent Block", category: "Suspensao", icon: "⬛", popular: true },
  { id: "rolamento_roda", name: "Rolamento de Roda", category: "Suspensao", icon: "⭕", popular: true },
  { id: "cubo_roda", name: "Cubo de Roda", category: "Suspensao", icon: "🔘", popular: false },
  { id: "ponteira_direcao", name: "Ponteira de Direção", category: "Suspensao", icon: "➡️", popular: true },
  { id: "barra_direcao", name: "Barra de Direção", category: "Suspensao", icon: "➖", popular: true },
  { id: "caixa_direcao", name: "Caixa de Direção", category: "Suspensao", icon: "📦", popular: true },
  { id: "bomba_direcao", name: "Bomba de Direção", category: "Suspensao", icon: "💧", popular: true },
  { id: "coifa_homocinetica", name: "Coifa Homocinética", category: "Suspensao", icon: "🔘", popular: true },
  { id: "junta_homocinetica", name: "Junta Homocinética", category: "Suspensao", icon: "⚙️", popular: true },
  { id: "semieixo", name: "Semieixo", category: "Suspensao", icon: "➖", popular: false },
  
  // Sistema Elétrico
  { id: "bateria", name: "Bateria", category: "Eletrico", icon: "🔋", popular: true },
  { id: "alternador", name: "Alternador", category: "Eletrico", icon: "⚡", popular: true },
  { id: "motor_arranque", name: "Motor de Arranque", category: "Eletrico", icon: "🔌", popular: true },
  { id: "farol_dianteiro", name: "Farol Dianteiro", category: "Eletrico", icon: "💡", popular: true },
  { id: "farol_traseiro", name: "Farol Traseiro", category: "Eletrico", icon: "🔴", popular: true },
  { id: "farol_nevoeiro", name: "Farol de Nevoeiro", category: "Eletrico", icon: "💡", popular: false },
  { id: "lampada_farol", name: "Lâmpada de Farol", category: "Eletrico", icon: "💡", popular: true },
  { id: "pisca", name: "Pisca", category: "Eletrico", icon: "🟡", popular: true },
  { id: "interruptor_luz", name: "Interruptor de Luz", category: "Eletrico", icon: "🔘", popular: false },
  { id: "fusivel", name: "Fusível", category: "Eletrico", icon: "⚡", popular: true },
  { id: "rele", name: "Relé", category: "Eletrico", icon: "📦", popular: false },
  { id: "sensor_oxigenio", name: "Sensor de Oxigênio", category: "Eletrico", icon: "📡", popular: true },
  { id: "sensor_temperatura", name: "Sensor de Temperatura", category: "Eletrico", icon: "🌡️", popular: true },
  { id: "sensor_rotacao", name: "Sensor de Rotação", category: "Eletrico", icon: "📡", popular: false },
  { id: "modulo_injecao", name: "Módulo de Injeção (ECU)", category: "Eletrico", icon: "🖥️", popular: false },
  { id: "chicote_eletrico", name: "Chicote Elétrico", category: "Eletrico", icon: "〰️", popular: false },
  { id: "buzina", name: "Buzina", category: "Eletrico", icon: "📯", popular: true },
  { id: "motor_limpador", name: "Motor do Limpador", category: "Eletrico", icon: "⚙️", popular: true },
  { id: "palheta_limpador", name: "Palheta do Limpador", category: "Eletrico", icon: "➖", popular: true },
  
  // Arrefecimento
  { id: "radiador", name: "Radiador", category: "Arrefecimento", icon: "🌡️", popular: true },
  { id: "bomba_agua", name: "Bomba de Água", category: "Arrefecimento", icon: "💧", popular: true },
  { id: "termostato", name: "Termostato", category: "Arrefecimento", icon: "🌡️", popular: true },
  { id: "ventoinha", name: "Ventoinha", category: "Arrefecimento", icon: "🌀", popular: true },
  { id: "motor_ventoinha", name: "Motor da Ventoinha", category: "Arrefecimento", icon: "⚙️", popular: false },
  { id: "mangueira_radiador", name: "Mangueira do Radiador", category: "Arrefecimento", icon: "〰️", popular: true },
  { id: "tampa_radiador", name: "Tampa do Radiador", category: "Arrefecimento", icon: "🔘", popular: true },
  { id: "reservatorio_agua", name: "Reservatório de Água", category: "Arrefecimento", icon: "📦", popular: false },
  { id: "intercooler", name: "Intercooler", category: "Arrefecimento", icon: "❄️", popular: false },
  { id: "aquecedor", name: "Aquecedor", category: "Arrefecimento", icon: "🔥", popular: false },
  
  // Carroçaria
  { id: "parachoque_dianteiro", name: "Pára-choque Dianteiro", category: "Carrocaria", icon: "🚗", popular: true },
  { id: "parachoque_traseiro", name: "Pára-choque Traseiro", category: "Carrocaria", icon: "🚗", popular: true },
  { id: "capo", name: "Capô", category: "Carrocaria", icon: "📋", popular: true },
  { id: "porta", name: "Porta", category: "Carrocaria", icon: "🚪", popular: true },
  { id: "guarda_lamas", name: "Guarda-lamas", category: "Carrocaria", icon: "🛡️", popular: true },
  { id: "espelho_retrovisor", name: "Espelho Retrovisor", category: "Carrocaria", icon: "🪞", popular: true },
  { id: "vidro_porta", name: "Vidro da Porta", category: "Carrocaria", icon: "🪟", popular: true },
  { id: "parabrisa", name: "Pára-brisa", category: "Carrocaria", icon: "🪟", popular: true },
  { id: "vidro_traseiro", name: "Vidro Traseiro", category: "Carrocaria", icon: "🪟", popular: false },
  { id: "grelha", name: "Grelha Frontal", category: "Carrocaria", icon: "▦", popular: true },
  { id: "mala", name: "Tampa da Mala", category: "Carrocaria", icon: "📦", popular: false },
  { id: "fechadura", name: "Fechadura", category: "Carrocaria", icon: "🔒", popular: true },
  { id: "maceneta", name: "Maçaneta", category: "Carrocaria", icon: "🚪", popular: true },
  { id: "elevador_vidro", name: "Elevador de Vidro", category: "Carrocaria", icon: "⬆️", popular: true },
  
  // Interior
  { id: "banco", name: "Banco", category: "Interior", icon: "🪑", popular: true },
  { id: "volante", name: "Volante", category: "Interior", icon: "🎡", popular: true },
  { id: "painel", name: "Painel de Instrumentos", category: "Interior", icon: "📊", popular: false },
  { id: "alavanca_cambio", name: "Alavanca de Câmbio", category: "Interior", icon: "🕹️", popular: false },
  { id: "pedal_acelerador", name: "Pedal Acelerador", category: "Interior", icon: "⬇️", popular: false },
  { id: "pedal_travao", name: "Pedal de Travão", category: "Interior", icon: "⬇️", popular: false },
  { id: "tapete", name: "Tapete", category: "Interior", icon: "🟫", popular: true },
  { id: "forro_teto", name: "Forro do Teto", category: "Interior", icon: "📋", popular: false },
  { id: "forro_porta", name: "Forro da Porta", category: "Interior", icon: "📋", popular: false },
  { id: "airbag", name: "Airbag", category: "Interior", icon: "🎈", popular: false },
  { id: "cinto_seguranca", name: "Cinto de Segurança", category: "Interior", icon: "🔗", popular: true },
  
  // Rodas e Pneus
  { id: "jante", name: "Jante", category: "Rodas", icon: "⭕", popular: true },
  { id: "pneu", name: "Pneu", category: "Rodas", icon: "🛞", popular: true },
  { id: "calota", name: "Calota", category: "Rodas", icon: "⭕", popular: true },
  { id: "parafuso_roda", name: "Parafuso de Roda", category: "Rodas", icon: "🔩", popular: true },
  { id: "valvula_pneu", name: "Válvula de Pneu", category: "Rodas", icon: "📍", popular: false },
  
  // Escape
  { id: "catalisador", name: "Catalisador", category: "Escape", icon: "🔧", popular: true },
  { id: "silenciador", name: "Silenciador", category: "Escape", icon: "🔇", popular: true },
  { id: "tubo_escape", name: "Tubo de Escape", category: "Escape", icon: "〰️", popular: true },
  { id: "coletor_escape", name: "Coletor de Escape", category: "Escape", icon: "⚙️", popular: false },
  { id: "filtro_particulas", name: "Filtro de Partículas (DPF)", category: "Escape", icon: "🔘", popular: false },
  
  // AC e Climatização
  { id: "compressor_ac", name: "Compressor de AC", category: "AC", icon: "❄️", popular: true },
  { id: "condensador_ac", name: "Condensador de AC", category: "AC", icon: "🌡️", popular: false },
  { id: "evaporador_ac", name: "Evaporador de AC", category: "AC", icon: "❄️", popular: false },
  { id: "filtro_cabine", name: "Filtro de Cabine", category: "AC", icon: "🌬️", popular: true },
  { id: "ventilador_ac", name: "Ventilador de AC", category: "AC", icon: "🌀", popular: false },
  { id: "valvula_expansao", name: "Válvula de Expansão", category: "AC", icon: "🔧", popular: false },
];

// Car component positions for 3D visualization
const CAR_COMPONENTS = {
  Motor: { x: 15, y: 30, scale: 1.2, label: "Motor" },
  Travagem: { x: 85, y: 70, scale: 1.1, label: "Travões" },
  Suspensao: { x: 20, y: 75, scale: 1.1, label: "Suspensão" },
  Eletrico: { x: 50, y: 25, scale: 1.0, label: "Elétrico" },
  Arrefecimento: { x: 25, y: 40, scale: 1.1, label: "Arrefecimento" },
  Carrocaria: { x: 50, y: 50, scale: 0.9, label: "Carroçaria" },
  Interior: { x: 50, y: 45, scale: 1.0, label: "Interior" },
  Rodas: { x: 75, y: 75, scale: 1.1, label: "Rodas" },
  Escape: { x: 80, y: 55, scale: 1.0, label: "Escape" },
  AC: { x: 35, y: 35, scale: 1.0, label: "AC" },
};

// Car images by type
const CAR_IMAGES = {
  sedan: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=500&fit=crop",
  suv: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&h=500&fit=crop",
  pickup: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop",
  truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
  van: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&h=500&fit=crop",
  default: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=500&fit=crop",
};

const Live3DStage = ({ 
  selectedBrand = "Toyota", 
  selectedModel = "Corolla",
  selectedCategory = null,
  vehicleType = "sedan",
  onClose 
}) => {
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [highlightedComponent, setHighlightedComponent] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const stageRef = useRef(null);

  // Auto-rotate
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setRotation(prev => (prev + 0.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Auto-zoom to component when category changes
  useEffect(() => {
    if (selectedCategory && CAR_COMPONENTS[selectedCategory]) {
      setHighlightedComponent(selectedCategory);
      setZoom(CAR_COMPONENTS[selectedCategory].scale);
      setIsPaused(true);
      
      // Resume rotation after 5 seconds
      const timeout = setTimeout(() => {
        setIsPaused(false);
        setHighlightedComponent(null);
        setZoom(1);
      }, 5000);
      
      return () => clearTimeout(timeout);
    }
  }, [selectedCategory]);

  const carImage = CAR_IMAGES[vehicleType] || CAR_IMAGES.default;
  const component = highlightedComponent ? CAR_COMPONENTS[highlightedComponent] : null;

  return (
    <div 
      ref={stageRef}
      className="fixed bottom-4 right-4 w-80 h-64 z-40 rounded-2xl overflow-hidden shadow-2xl border border-white/20"
      style={{
        background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(30,41,59,0.95) 100%)',
        backdropFilter: 'blur(20px)',
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => !highlightedComponent && setIsPaused(false)}
    >
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <span className="text-lg">🚗</span>
            </div>
            <div>
              <p className="text-white font-bold text-sm">{selectedBrand}</p>
              <p className="text-white/60 text-xs">{selectedModel}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs"
            >
              {isPaused ? '▶' : '⏸'}
            </button>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-red-500/50 flex items-center justify-center text-white text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      {/* 3D Car Stage */}
      <div className="relative w-full h-full flex items-center justify-center perspective-1000">
        <div 
          className="relative transition-all duration-500"
          style={{
            transform: `rotateY(${rotation}deg) scale(${zoom})`,
            transformStyle: 'preserve-3d',
          }}
        >
          <img
            src={carImage}
            alt={`${selectedBrand} ${selectedModel}`}
            className="w-64 h-40 object-cover rounded-xl shadow-lg"
            style={{
              filter: highlightedComponent ? 'brightness(0.6)' : 'brightness(1)',
              transition: 'filter 0.3s ease',
            }}
          />
          
          {/* Highlight Pulse on Component */}
          {component && (
            <div 
              className="absolute w-16 h-16 rounded-full animate-ping"
              style={{
                left: `${component.x}%`,
                top: `${component.y}%`,
                transform: 'translate(-50%, -50%)',
                background: 'radial-gradient(circle, rgba(59,130,246,0.6) 0%, rgba(59,130,246,0) 70%)',
              }}
            />
          )}
          
          {/* Component Label */}
          {component && (
            <div 
              className="absolute px-3 py-1 bg-blue-500 text-white text-xs font-bold rounded-full shadow-lg animate-bounce"
              style={{
                left: `${component.x}%`,
                top: `${component.y - 15}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {component.label}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Info */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-3 bg-gradient-to-t from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-white/60 text-xs">Vista 3D</span>
            {highlightedComponent && (
              <span className="px-2 py-0.5 bg-blue-500/30 text-blue-300 text-xs rounded-full">
                🔍 {CAR_COMPONENTS[highlightedComponent]?.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setZoom(z => Math.min(z + 0.2, 1.5))}
              className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              +
            </button>
            <button
              onClick={() => setZoom(z => Math.max(z - 0.2, 0.8))}
              className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              -
            </button>
          </div>
        </div>
      </div>

      {/* Glow Effect */}
      <div className="absolute inset-0 pointer-events-none rounded-2xl" style={{
        boxShadow: highlightedComponent 
          ? 'inset 0 0 30px rgba(59,130,246,0.3), 0 0 30px rgba(59,130,246,0.2)'
          : 'inset 0 0 20px rgba(0,0,0,0.3)',
        transition: 'box-shadow 0.5s ease',
      }} />
    </div>
  );
};

// Searchable Parts List Component
export const SearchablePartsList = ({ onSelectPart, selectedCategory }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filteredParts = CAR_PARTS_LIST.filter(part => {
    const matchesSearch = part.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          part.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || part.category === selectedCategory;
    return matchesSearch && (showAll || matchesCategory);
  });

  const popularParts = CAR_PARTS_LIST.filter(p => p.popular);
  const displayParts = searchQuery ? filteredParts : (showAll ? filteredParts : popularParts.slice(0, 20));

  return (
    <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-white">🔍 Pesquisar Peças</h3>
          <p className="text-white/50 text-sm">Encontre a peça pelo nome</p>
        </div>
        <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
          {CAR_PARTS_LIST.length} peças
        </span>
      </div>

      {/* Search Input */}
      <div className="relative mb-4">
        <Input
          type="text"
          placeholder="Digite o nome da peça... (ex: filtro, amortecedor, pastilhas)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 py-3 bg-white/10 border-white/20 text-white placeholder:text-white/40 rounded-xl"
        />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">🔍</span>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
          >
            ✕
          </button>
        )}
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Button
          variant={showAll ? "default" : "outline"}
          size="sm"
          onClick={() => setShowAll(!showAll)}
          className={showAll ? "bg-blue-500" : "border-white/20 text-white/70"}
        >
          {showAll ? "✓ Todas as Peças" : "Mostrar Todas"}
        </Button>
        {["Motor", "Travagem", "Suspensao", "Eletrico"].map(cat => (
          <Button
            key={cat}
            variant="outline"
            size="sm"
            onClick={() => setSearchQuery(cat)}
            className="border-white/20 text-white/70 hover:bg-white/10"
          >
            {cat}
          </Button>
        ))}
      </div>

      {/* Results Count */}
      {searchQuery && (
        <p className="text-white/50 text-sm mb-3">
          {filteredParts.length} resultados para "{searchQuery}"
        </p>
      )}

      {/* Parts Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
        {displayParts.map((part) => (
          <button
            key={part.id}
            onClick={() => onSelectPart && onSelectPart(part)}
            className="group p-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-blue-500/50 transition-all duration-300 text-left"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{part.icon}</span>
              <span className="text-xs px-1.5 py-0.5 bg-white/10 rounded text-white/50">
                {part.category}
              </span>
            </div>
            <p className="text-white text-sm font-medium line-clamp-2 group-hover:text-blue-300 transition-colors">
              {part.name}
            </p>
          </button>
        ))}
      </div>

      {/* Load More */}
      {!showAll && !searchQuery && (
        <div className="mt-4 text-center">
          <Button
            variant="outline"
            onClick={() => setShowAll(true)}
            className="border-white/20 text-white/70 hover:bg-white/10"
          >
            Ver todas as {CAR_PARTS_LIST.length} peças →
          </Button>
        </div>
      )}
    </div>
  );
};

export default Live3DStage;
