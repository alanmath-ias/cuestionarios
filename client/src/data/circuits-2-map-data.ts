import { ArithmeticNode } from './arithmetic-map-data';

export const circuits2MapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: SENOIDES, FASORES E IMPEDANCIA (Sadiku Cap. 9 · Nilsson Cap. 9)
    // ==========================================
    {
        id: 'c2-d1',
        label: 'Dominio I: Senoides, Fasores e Impedancia',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Transición del dominio del tiempo al dominio fasorial complejo para circuitos lineales excitados por señales senoidales.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-senoides-desfase',
        label: 'Señales Senoidales, Frecuencia Angular y Desfase',
        level: 1,
        type: 'basic',
        requires: ['c2-d1'],
        description: 'Amplitud, período, frecuencia f, frecuencia angular ω = 2πf, conversión seno–coseno y adelanto o atraso de fase.',
        xOffset: -36,
        subcategoryId: 1169,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-fasores-complejos',
        label: 'Fasores y Representación Compleja de Señales AC',
        level: 1,
        type: 'critical',
        requires: ['c2-d1'],
        description: 'Aritmética compleja en forma rectangular y polar (usando j = √−1), transformada fasorial, diagramas fasoriales y derivación/integración.',
        xOffset: 36,
        subcategoryId: 1170,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-impedancia-admitancia',
        label: 'Impedancia (Z) y Admitancia (Y) de R, L y C',
        level: 2,
        type: 'critical',
        requires: ['c2-senoides-desfase', 'c2-fasores-complejos'],
        description: 'Modelos Z_R = R, Z_L = jωL, Z_C = 1/(jωC), reactancia, susceptancia y conductancia en régimen permanente senoidal.',
        xOffset: -36,
        subcategoryId: 1171,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-combinaciones-divisores-ac',
        label: 'Combinaciones de Impedancias, Divisores y Δ ↔ Y en AC',
        level: 2,
        type: 'critical',
        requires: ['c2-senoides-desfase', 'c2-fasores-complejos'],
        description: 'Impedancia equivalente serie–paralelo, divisores de voltaje/corriente complejos y transformaciones Δ ↔ Y en AC.',
        xOffset: 36,
        subcategoryId: 1172,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: ANÁLISIS EN ESTADO ESTABLE AC (Sadiku Cap. 10 · Nilsson Cap. 9)
    // ==========================================
    {
        id: 'c2-d2',
        label: 'Dominio II: Análisis en Estado Estable AC',
        level: 3.5,
        type: 'critical',
        requires: ['c2-impedancia-admitancia', 'c2-combinaciones-divisores-ac'],
        description: 'Extensión completa de los métodos sistemáticos y teoremas de redes al dominio fasorial complejo.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-nodal-fasorial',
        label: 'Análisis Nodal y Supernodos en el Dominio Fasorial',
        level: 4.5,
        type: 'critical',
        requires: ['c2-d2'],
        description: 'LCK fasorial, sistemas lineales complejos, supernodos y redes con fuentes dependientes en AC.',
        xOffset: -36,
        subcategoryId: 1173,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-mallas-fasorial',
        label: 'Análisis de Mallas y Supermallas en el Dominio Fasorial',
        level: 4.5,
        type: 'critical',
        requires: ['c2-d2'],
        description: 'LVK fasorial, corrientes de malla complejas, supermallas y formulación matricial de impedancias.',
        xOffset: 36,
        subcategoryId: 1174,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-superposicion-transf-ac',
        label: 'Superposición (Frecuencias Múltiples) y Transformación de Fuentes AC',
        level: 5.5,
        type: 'critical',
        requires: ['c2-nodal-fasorial', 'c2-mallas-fasorial'],
        description: 'Suma obligatoria en el dominio del tiempo cuando las fuentes tienen distintas frecuencias y transformación de fuentes fasoriales.',
        xOffset: -36,
        subcategoryId: 1175,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-thevenin-norton-opamps-ac',
        label: 'Teoremas de Thévenin, Norton y Op-Amps en AC',
        level: 5.5,
        type: 'critical',
        requires: ['c2-nodal-fasorial', 'c2-mallas-fasorial'],
        description: 'Equivalentes complejos V_Th, Z_Th e I_N (con fuentes independientes/dependientes) y circuitos activos con op-amps en estado senoidal.',
        xOffset: 36,
        subcategoryId: 1176,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: ANÁLISIS DE POTENCIA EN AC (Sadiku Cap. 11 · Nilsson Cap. 10)
    // ==========================================
    {
        id: 'c2-d3',
        label: 'Dominio III: Análisis de Potencia en AC',
        level: 7,
        type: 'critical',
        requires: ['c2-superposicion-transf-ac', 'c2-thevenin-norton-opamps-ac'],
        description: 'Cálculo energético en corriente alterna: potencia media, valores eficaces, potencia compleja, factor de potencia y su corrección.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-potencia-instantanea-activa',
        label: 'Potencia Instantánea y Potencia Activa Promedio (P)',
        level: 8,
        type: 'basic',
        requires: ['c2-d3'],
        description: 'Componente constante y oscilatoria a 2ω de p(t), potencia media P = ½V_m I_m cos(θ_v − θ_i) y potencia absorbida por R, L y C.',
        xOffset: -36,
        subcategoryId: 1177,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-rms-max-transferencia-ac',
        label: 'Valores Eficaces (RMS) y Máxima Transferencia de Potencia AC',
        level: 8,
        type: 'critical',
        requires: ['c2-d3'],
        description: 'Cálculo de valor RMS para ondas periódicas (senoidales, triangulares, cuadradas) y condición de conjugado Z_L = Z_Th*.',
        xOffset: 36,
        subcategoryId: 1178,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-potencia-compleja-triangulo',
        label: 'Potencia Aparente, Reactiva, Compleja (S = P + jQ) y Triángulo de Potencias',
        level: 9,
        type: 'critical',
        requires: ['c2-potencia-instantanea-activa', 'c2-rms-max-transferencia-ac'],
        description: 'Fórmula S = V_rms I_rms* = P + jQ, unidades (W, var, VA), ángulo de potencia y factor de potencia en atraso/adelanto.',
        xOffset: -36,
        subcategoryId: 1179,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-conservacion-correccion-fp',
        label: 'Conservación de Potencia AC y Corrección del Factor de Potencia',
        level: 9,
        type: 'critical',
        requires: ['c2-potencia-instantanea-activa', 'c2-rms-max-transferencia-ac'],
        description: 'Balance de potencias compleja/activa/reactiva y dimensionamiento de bancos de capacitores en paralelo para corregir el FP.',
        xOffset: 36,
        subcategoryId: 1180,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: SISTEMAS TRIFÁSICOS (Sadiku Cap. 12 · Nilsson Cap. 11)
    // ==========================================
    {
        id: 'c2-d4',
        label: 'Dominio IV: Sistemas Trifásicos',
        level: 10.5,
        type: 'critical',
        requires: ['c2-potencia-compleja-triangulo', 'c2-conservacion-correccion-fp'],
        description: 'Generación, distribución y análisis energético de sistemas eléctricos polifásicos balanceados y desbalanceados.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-trifasico-yy',
        label: 'Tensiones Trifásicas Balanceadas y Conexión Estrella–Estrella (Y–Y)',
        level: 11.5,
        type: 'critical',
        requires: ['c2-d4'],
        description: 'Secuencia de fase positiva (abc) y negativa (acb), relaciones entre tensiones de línea y fase (√3∠±30°) y circuito monofásico.',
        xOffset: -36,
        subcategoryId: 1181,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-trifasico-yd-dd-dy',
        label: 'Conexiones Y–Δ, Δ–Δ y Δ–Y (Equivalente Monofásico)',
        level: 11.5,
        type: 'critical',
        requires: ['c2-d4'],
        description: 'Conversiones Z_Y = Z_Δ/3, corrientes de línea vs. fase en delta y análisis mediante equivalente monofásico por fase.',
        xOffset: 36,
        subcategoryId: 1182,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-potencia-trifasica',
        label: 'Potencia en Sistemas Trifásicos y Corrección de Factor de Potencia',
        level: 12.5,
        type: 'critical',
        requires: ['c2-trifasico-yy', 'c2-trifasico-yd-dd-dy'],
        description: 'Cálculo de P_3φ = √3 V_L I_L cosθ, Q_3φ, S_3φ, bancos de capacitores en Y o Δ y método de los dos wattímetros.',
        xOffset: -36,
        subcategoryId: 1183,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-trifasico-desbalanceado',
        label: 'Introducción a Sistemas Trifásicos Desbalanceados',
        level: 12.5,
        type: 'critical',
        requires: ['c2-trifasico-yy', 'c2-trifasico-yd-dd-dy'],
        description: 'Análisis nodal/de mallas sin simetría, corriente por el neutro en Y de 4 hilos y potencia total por fase.',
        xOffset: 36,
        subcategoryId: 1184,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: ACOPLAMIENTO MAGNÉTICO Y TRANSFORMADORES (Sadiku Cap. 13 · Nilsson Cap. 9)
    // ==========================================
    {
        id: 'c2-d5',
        label: 'Dominio V: Acoplamiento Magnético y Transformadores',
        level: 14,
        type: 'critical',
        requires: ['c2-potencia-trifasica', 'c2-trifasico-desbalanceado'],
        description: 'Inductancia mutua, convención de puntos, transformadores lineales e ideales e impedancia reflejada.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-inductancia-mutua-puntos',
        label: 'Inductancia Mutua (M) y Convención de Puntos',
        level: 15,
        type: 'critical',
        requires: ['c2-d5'],
        description: 'Signo del voltaje inducido mutuo mediante la regla de los puntos y planteamiento de ecuaciones de malla con acoplamiento.',
        xOffset: -36,
        subcategoryId: 1185,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-energia-acoplamiento-k',
        label: 'Energía en Circuitos Acoplados y Coeficiente de Acoplamiento (k)',
        level: 15,
        type: 'basic',
        requires: ['c2-d5'],
        description: 'Energía instantánea almacenada w = ½L₁i₁² + ½L₂i₂² ± Mi₁i₂ y límite físico k = M/√(L₁L₂) ≤ 1.',
        xOffset: 36,
        subcategoryId: 1186,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-transformador-lineal-t-pi',
        label: 'Transformadores Lineales y Circuitos Equivalentes T y Π',
        level: 16,
        type: 'critical',
        requires: ['c2-inductancia-mutua-puntos', 'c2-energia-acoplamiento-k'],
        description: 'Impedancia de entrada y reflejada en transformadores lineales y equivalentes desacoplados en T y Π.',
        xOffset: -36,
        subcategoryId: 1187,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-transformador-ideal',
        label: 'Transformador Ideal, Impedancia Reflejada y Autotransformadores',
        level: 16,
        type: 'critical',
        requires: ['c2-inductancia-mutua-puntos', 'c2-energia-acoplamiento-k'],
        description: 'Relación de vueltas n = N₂/N₁, reflexión de impedancias Z_in = Z_L/n², acoplamiento de cargas y autotransformadores.',
        xOffset: 36,
        subcategoryId: 1188,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: RESPUESTA EN FRECUENCIA, RESONANCIA Y FILTROS (Sadiku Cap. 14 · Nilsson Cap. 14–15)
    // ==========================================
    {
        id: 'c2-d6',
        label: 'Dominio VI: Respuesta en Frecuencia, Resonancia y Filtros',
        level: 17.5,
        type: 'critical',
        requires: ['c2-transformador-lineal-t-pi', 'c2-transformador-ideal'],
        description: 'Análisis del comportamiento de redes ante barridos de frecuencia: funciones de transferencia, Bode, resonancia y filtrado selectivo.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-transferencia-db',
        label: 'Funciones de Transferencia H(jω) y Escala de Decibelios (dB)',
        level: 18.5,
        type: 'basic',
        requires: ['c2-d6'],
        description: 'Ganancia en voltaje/corriente, impedancia/admitancia de transferencia, forma estándar, polos, ceros y ganancia en decibelios (20 log₁₀|H|).',
        xOffset: -36,
        subcategoryId: 1189,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-bode-asintotico',
        label: 'Diagramas de Bode Asintóticos (Magnitud y Fase)',
        level: 18.5,
        type: 'critical',
        requires: ['c2-d6'],
        description: 'Trazado de pendientes (±20, ±40 dB/década), frecuencias de esquina, factores reales y cuadráticos y fases asintóticas.',
        xOffset: 36,
        subcategoryId: 1190,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-resonancia-rlc',
        label: 'Resonancia Serie y Paralelo (ω₀, Factor de Calidad Q y Ancho de Banda)',
        level: 19.5,
        type: 'critical',
        requires: ['c2-transferencia-db', 'c2-bode-asintotico'],
        description: 'Frecuencia de resonancia ω₀ = 1/√(LC), frecuencias de media potencia ω₁ y ω₂, ancho de banda B = ω₀/Q y selectividad.',
        xOffset: -55,
        subcategoryId: 1191,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-filtros-pasivos',
        label: 'Filtros Pasivos (Pasa-Bajas, Pasa-Altas, Pasa-Banda y Rechaza-Banda)',
        level: 19.5,
        type: 'critical',
        requires: ['c2-transferencia-db', 'c2-bode-asintotico'],
        description: 'Identificación y diseño básico de filtros RC, RL y RLC por frecuencia de corte ω_c, banda de paso y atenuación.',
        xOffset: 0,
        subcategoryId: 1192,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-filtros-activos-escalamiento',
        label: 'Filtros Activos con Op-Amps y Escalamiento en Magnitud y Frecuencia',
        level: 19.5,
        type: 'critical',
        requires: ['c2-transferencia-db', 'c2-bode-asintotico'],
        description: 'Filtros activos de primer orden, topologías en cascada y escalamiento de impedancia K_m y frecuencia K_f.',
        xOffset: 55,
        subcategoryId: 1193,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: ANÁLISIS EN EL DOMINIO DE LAPLACE (s) (Sadiku Cap. 15–16 · Nilsson Cap. 12–13)
    // ==========================================
    {
        id: 'c2-d7',
        label: 'Dominio VII: Análisis en el Dominio de Laplace (s)',
        level: 21,
        type: 'critical',
        requires: ['c2-resonancia-rlc', 'c2-filtros-pasivos', 'c2-filtros-activos-escalamiento'],
        description: 'Resolución algebraica unificada de redes lineales con múltiples almacenadores, condiciones iniciales y excitaciones arbitrarias.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-modelos-s-rlc',
        label: 'Modelos de R, L y C en Dominio s con Condiciones Iniciales',
        level: 22,
        type: 'critical',
        requires: ['c2-d7'],
        description: 'Impedancias sL y 1/(sC) y fuentes equivalentes de condición inicial en serie y paralelo para capacitores e inductores.',
        xOffset: -36,
        subcategoryId: 1194,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-analisis-s-multiples',
        label: 'Análisis Completo de Circuitos con Múltiples Almacenadores en Dominio s',
        level: 22,
        type: 'critical',
        requires: ['c2-d7'],
        description: 'Nodos, mallas, Thévenin y expansión en fracciones parciales para obtener la respuesta temporal completa v(t) e i(t).',
        xOffset: 36,
        subcategoryId: 1195,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-funciones-red-polos-ceros',
        label: 'Funciones de Red H(s), Polos, Ceros y Estabilidad',
        level: 23,
        type: 'critical',
        requires: ['c2-modelos-s-rlc', 'c2-analisis-s-multiples'],
        description: 'Diagrama de polos y ceros en el plano complejo s, criterio de estabilidad BIBO (Re(p) < 0) y teoremas de valor inicial/final.',
        xOffset: -36,
        subcategoryId: 1196,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-impulso-convolucion-estado',
        label: 'Respuesta al Impulso, Convolución y Variables de Estado',
        level: 23,
        type: 'critical',
        requires: ['c2-modelos-s-rlc', 'c2-analisis-s-multiples'],
        description: 'Respuesta al impulso h(t) = L⁻¹{H(s)}, integral de convolución y planteamiento matricial dx/dt = Ax + Bu.',
        xOffset: 36,
        subcategoryId: 1197,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: REDES DE DOS PUERTOS (CUADRIPOLOS) (Sadiku Cap. 19 · Nilsson Cap. 18)
    // ==========================================
    {
        id: 'c2-d8',
        label: 'Dominio VIII: Redes de Dos Puertos (Cuadripolos)',
        level: 24.5,
        type: 'evaluation',
        requires: ['c2-funciones-red-polos-ceros', 'c2-impulso-convolucion-estado'],
        description: 'Caracterización de caja negra de redes lineales mediante matrices de parámetros y sus interconexiones modulares.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c2-parametros-z-y',
        label: 'Parámetros de Impedancia (Z) y Admitancia (Y)',
        level: 25.5,
        type: 'critical',
        requires: ['c2-d8'],
        description: 'Obtención de matrices [Z] en circuito abierto y [Y] en cortocircuito para redes pasivas y con fuentes dependientes.',
        xOffset: -36,
        subcategoryId: 1198,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-parametros-h-g',
        label: 'Parámetros Híbridos (h) e Híbridos Inversos (g)',
        level: 25.5,
        type: 'critical',
        requires: ['c2-d8'],
        description: 'Cálculo e interpretación de parámetros híbridos (h₁₁, h₁₂, h₂₁, h₂₂) e inversos [g], fundamentales para modelar transistores.',
        xOffset: 36,
        subcategoryId: 1199,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-parametros-abcd',
        label: 'Parámetros de Transmisión (ABCD) y Reciprocidad/Simetría',
        level: 26.5,
        type: 'critical',
        requires: ['c2-parametros-z-y', 'c2-parametros-h-g'],
        description: 'Matriz de cadena [ABCD] para líneas de transmisión, condición de reciprocidad (AD − BC = 1) y simetría (A = D).',
        xOffset: -55,
        subcategoryId: 1200,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-conversion-interconexiones',
        label: 'Conversión entre Parámetros e Interconexiones Serie, Paralelo y Cascada',
        level: 26.5,
        type: 'critical',
        requires: ['c2-parametros-z-y', 'c2-parametros-h-g'],
        description: 'Conversión algebraica entre [Z], [Y], [h], [g] y [ABCD], suma en serie/paralelo y producto matricial en cascada.',
        xOffset: 0,
        subcategoryId: 1201,
        behavior: 'quiz_list'
    },
    {
        id: 'c2-cuadripolos-terminados-sintesis',
        label: 'Redes de Dos Puertos Terminadas y Síntesis de Circuitos AC/Laplace',
        level: 26.5,
        type: 'evaluation',
        requires: ['c2-parametros-z-y', 'c2-parametros-h-g'],
        description: 'Ganancia de tensión/corriente e impedancias de entrada/salida con fuente y carga, más problemas integradores de Circuitos II.',
        xOffset: 55,
        subcategoryId: 1202,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN CIRCUITOS ELÉCTRICOS II (DESVINCULADA)
    // ==========================================
    {
        id: 'c2-mastery',
        label: 'Maestría Integral en Circuitos Eléctricos II',
        level: 28.1,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Circuitos Eléctricos II: integra fasores, potencia compleja, sistemas trifásicos, transformadores, resonancia, diagramas de Bode, filtros, análisis de Laplace y cuadripolos.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
