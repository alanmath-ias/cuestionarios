import { ArithmeticNode } from './arithmetic-map-data';

export const circuits1MapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: FUNDAMENTOS ELÉCTRICOS (Sadiku Cap. 1 · Nilsson Cap. 1)
    // ==========================================
    {
        id: 'c1-d1',
        label: 'Dominio I: Fundamentos Eléctricos',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Variables fundamentales de la teoría de circuitos: carga, corriente, tensión, potencia, energía, convención pasiva de signos y fuentes independientes y dependientes.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-carga-corriente-tension',
        label: 'Carga Eléctrica, Corriente y Tensión',
        level: 1,
        type: 'basic',
        requires: ['c1-d1'],
        description: 'Sistema Internacional (SI), prefijos métricos, relación i = dq/dt, diferencia de potencial v = dw/dq y sentido de corriente convencional.',
        xOffset: -36,
        subcategoryId: 1135,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-potencia-energia-convencion',
        label: 'Potencia, Energía y Convención Pasiva de Signos',
        level: 1,
        type: 'basic',
        requires: ['c1-d1'],
        description: 'Cálculo de potencia p = vi, energía absorbida o suministrada, balance de potencia (Σp = 0) y aplicación rigurosa de la convención pasiva.',
        xOffset: 36,
        subcategoryId: 1136,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-elementos-fuentes',
        label: 'Elementos de Circuito y Fuentes Independientes y Dependientes',
        level: 2,
        type: 'basic',
        requires: ['c1-carga-corriente-tension', 'c1-potencia-energia-convencion'],
        description: 'Elementos activos y pasivos; identificación y ecuaciones de fuentes independientes y dependientes (VCVS, VCCS, CCVS, CCCS).',
        xOffset: 0,
        subcategoryId: 1137,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: LEYES BÁSICAS Y REDES RESISTIVAS (Sadiku Cap. 2 · Nilsson Cap. 2–3)
    // ==========================================
    {
        id: 'c1-d2',
        label: 'Dominio II: Leyes Básicas y Redes Resistivas',
        level: 3.5,
        type: 'critical',
        requires: ['c1-elementos-fuentes'],
        description: 'Leyes físicas fundamentales y técnicas de reducción para redes resistivas en corriente directa.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-ley-ohm-topologia',
        label: 'Ley de Ohm, Nodos, Ramas y Lazos',
        level: 4.5,
        type: 'basic',
        requires: ['c1-d2'],
        description: 'Relación v = iR, conductancia G = 1/R, cortocircuito, circuito abierto y topología básica de circuitos (b = l + n − 1).',
        xOffset: -36,
        subcategoryId: 1138,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-leyes-kirchhoff',
        label: 'Leyes de Kirchhoff (LCK y LVK)',
        level: 4.5,
        type: 'critical',
        requires: ['c1-d2'],
        description: 'Conservación de carga (LCK en nodos) y conservación de energía (LVK en lazos cerrados) aplicadas a circuitos de uno y varios lazos.',
        xOffset: 36,
        subcategoryId: 1139,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-serie-paralelo-req',
        label: 'Resistores en Serie, Paralelo y Resistencia Equivalente',
        level: 5.5,
        type: 'basic',
        requires: ['c1-ley-ohm-topologia', 'c1-leyes-kirchhoff'],
        description: 'Reducción sistemática de redes mixtas serie–paralelo, simetría y cálculo de resistencia equivalente vista desde dos terminales.',
        xOffset: -55,
        subcategoryId: 1140,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-divisores-v-i',
        label: 'Divisores de Voltaje y de Corriente',
        level: 5.5,
        type: 'critical',
        requires: ['c1-ley-ohm-topologia', 'c1-leyes-kirchhoff'],
        description: 'Cálculo rápido de tensiones en serie y corrientes en paralelo, incluyendo efectos de carga y divisores con múltiples ramas.',
        xOffset: 0,
        subcategoryId: 1141,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-delta-estrella-wheatstone',
        label: 'Transformaciones Delta–Estrella (Δ ↔ Y) y Puente de Wheatstone',
        level: 5.5,
        type: 'critical',
        requires: ['c1-ley-ohm-topologia', 'c1-leyes-kirchhoff'],
        description: 'Redes no reducibles en serie–paralelo, conversión exacta Δ ↔ Y (Π ↔ T) y equilibrio del puente de Wheatstone.',
        xOffset: 55,
        subcategoryId: 1142,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: MÉTODOS SISTEMÁTICOS DE ANÁLISIS (Sadiku Cap. 3 · Nilsson Cap. 4)
    // ==========================================
    {
        id: 'c1-d3',
        label: 'Dominio III: Métodos Sistemáticos de Análisis',
        level: 7,
        type: 'critical',
        requires: ['c1-serie-paralelo-req', 'c1-divisores-v-i', 'c1-delta-estrella-wheatstone'],
        description: 'Formulación algebraica general para resolver cualquier circuito lineal planar o no planar mediante nodos y mallas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-analisis-nodal-basico',
        label: 'Análisis Nodal Básico',
        level: 8,
        type: 'critical',
        requires: ['c1-d3'],
        description: 'Elección del nodo de referencia (tierra), tensiones de nodo y planteamiento sistemático de LCK en circuitos con fuentes de corriente.',
        xOffset: -36,
        subcategoryId: 1143,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-analisis-mallas-basico',
        label: 'Análisis de Mallas Básico',
        level: 8,
        type: 'critical',
        requires: ['c1-d3'],
        description: 'Corrientes de malla en circuitos planares y planteamiento de LVK con fuentes de tensión.',
        xOffset: 36,
        subcategoryId: 1145,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-supernodos-dependientes',
        label: 'Supernodos y Análisis Nodal con Fuentes Dependientes',
        level: 9,
        type: 'critical',
        requires: ['c1-analisis-nodal-basico'],
        description: 'Fuentes de tensión entre dos nodos no referenciados (supernodos), ecuaciones de restricción y variables de control en fuentes dependientes.',
        xOffset: -36,
        subcategoryId: 1144,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-supermallas-matricial',
        label: 'Supermallas, Fuentes Dependientes y Formulación Matricial',
        level: 9,
        type: 'critical',
        requires: ['c1-analisis-mallas-basico'],
        description: 'Fuentes de corriente compartidas (supermallas), fuentes dependientes y construcción por inspección de matrices Gv = i y Ri = v.',
        xOffset: 36,
        subcategoryId: 1146,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: TEOREMAS DE CIRCUITOS (Sadiku Cap. 4 · Nilsson Cap. 4)
    // ==========================================
    {
        id: 'c1-d4',
        label: 'Dominio IV: Teoremas de Circuitos',
        level: 10.5,
        type: 'critical',
        requires: ['c1-supernodos-dependientes', 'c1-supermallas-matricial'],
        description: 'Herramientas de simplificación y equivalencia de redes lineales para diseño, análisis modular y transferencia de potencia.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-linealidad-superposicion',
        label: 'Linealidad y Teorema de Superposición',
        level: 11.5,
        type: 'basic',
        requires: ['c1-d4'],
        description: 'Homogeneidad, aditividad, desactivación correcta de fuentes independientes y cálculo de respuesta total (sin aplicar superposición a potencia).',
        xOffset: -36,
        subcategoryId: 1147,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-transformacion-fuentes',
        label: 'Transformación de Fuentes',
        level: 11.5,
        type: 'basic',
        requires: ['c1-d4'],
        description: 'Equivalencia práctica entre fuente de tensión en serie con R y fuente de corriente en paralelo con R, incluyendo fuentes dependientes.',
        xOffset: 36,
        subcategoryId: 1148,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-thevenin-indep',
        label: 'Teorema de Thévenin (Fuentes Independientes)',
        level: 12.5,
        type: 'critical',
        requires: ['c1-linealidad-superposicion', 'c1-transformacion-fuentes'],
        description: 'Cálculo de tensión de circuito abierto V_Th y resistencia equivalente R_Th reduciendo redes con fuentes independientes.',
        xOffset: -36,
        subcategoryId: 1149,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-norton-dependientes',
        label: 'Teorema de Norton y Equivalentes con Fuentes Dependientes',
        level: 12.5,
        type: 'critical',
        requires: ['c1-linealidad-superposicion', 'c1-transformacion-fuentes'],
        description: 'Corriente de cortocircuito I_N, método de fuente de prueba (v_o/i_o) cuando existen fuentes dependientes y relación V_Th = I_N·R_Th.',
        xOffset: 36,
        subcategoryId: 1150,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-max-transferencia-dc',
        label: 'Teorema de Máxima Transferencia de Potencia en DC',
        level: 13.5,
        type: 'critical',
        requires: ['c1-thevenin-indep', 'c1-norton-dependientes'],
        description: 'Condición R_L = R_Th, potencia máxima P_máx = V_Th² / (4R_Th), eficiencia del 50 % y casos con carga restringida.',
        xOffset: 0,
        subcategoryId: 1151,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: AMPLIFICADORES OPERACIONALES IDEALES (Sadiku Cap. 5 · Nilsson Cap. 5)
    // ==========================================
    {
        id: 'c1-d5',
        label: 'Dominio V: Amplificadores Operacionales Ideales',
        level: 15,
        type: 'critical',
        requires: ['c1-max-transferencia-dc'],
        description: 'Análisis de circuitos activos lineales mediante el modelo del amplificador operacional ideal y realimentación negativa.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-opamp-inversor',
        label: 'Amplificador Operacional Ideal y Configuración Inversora',
        level: 16,
        type: 'basic',
        requires: ['c1-d5'],
        description: 'Reglas ideales (i_+ = i_- = 0 y v_+ = v_-), tierra virtual, ganancia -R_f/R_1 y límites de saturación.',
        xOffset: -36,
        subcategoryId: 1152,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-opamp-no-inversor-seguidor',
        label: 'Amplificador No Inversor y Seguidor de Voltaje',
        level: 16,
        type: 'basic',
        requires: ['c1-d5'],
        description: 'Ganancia 1 + R_f/R_1, alta impedancia de entrada y uso del seguidor (buffer) para evitar efectos de carga.',
        xOffset: 36,
        subcategoryId: 1153,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-opamp-sumador-diferencial',
        label: 'Amplificadores Sumador y Restador (Diferencial)',
        level: 17,
        type: 'critical',
        requires: ['c1-opamp-inversor', 'c1-opamp-no-inversor-seguidor'],
        description: 'Combinación lineal ponderada de señales de entrada (sumador inversor) y amplificación diferencial entre dos tensiones.',
        xOffset: -36,
        subcategoryId: 1154,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-opamp-cascada',
        label: 'Circuitos con Amplificadores Operacionales en Cascada',
        level: 17,
        type: 'critical',
        requires: ['c1-opamp-inversor', 'c1-opamp-no-inversor-seguidor'],
        description: 'Análisis etapa por etapa de múltiples op-amps acoplados, ganancia total y amplificador de instrumentación básico.',
        xOffset: 36,
        subcategoryId: 1155,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: ELEMENTOS ALMACENADORES DE ENERGÍA (Sadiku Cap. 6 · Nilsson Cap. 6)
    // ==========================================
    {
        id: 'c1-d6',
        label: 'Dominio VI: Elementos Almacenadores de Energía',
        level: 18.5,
        type: 'critical',
        requires: ['c1-opamp-sumador-diferencial', 'c1-opamp-cascada'],
        description: 'Fundamentos físicos y matemáticos de capacitores e inductores: relaciones diferenciales e integrales, energía almacenada y régimen DC estable.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-capacitores',
        label: 'Capacitores: Relación i–v, Energía y Asociación Serie–Paralelo',
        level: 19.5,
        type: 'critical',
        requires: ['c1-d6'],
        description: 'i = C·dv/dt, forma integral, energía w = ½Cv², continuidad del voltaje y cálculo de capacitancia equivalente.',
        xOffset: -55,
        subcategoryId: 1156,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-inductores',
        label: 'Inductores: Relación v–i, Energía y Asociación Serie–Paralelo',
        level: 19.5,
        type: 'critical',
        requires: ['c1-d6'],
        description: 'v = L·di/dt, forma integral, energía w = ½Li², continuidad de la corriente y cálculo de inductancia equivalente.',
        xOffset: 0,
        subcategoryId: 1157,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-estado-estable-dc-cl',
        label: 'Comportamiento de Capacitores e Inductores en Estado Estable DC',
        level: 19.5,
        type: 'critical',
        requires: ['c1-d6'],
        description: 'Capacitor como circuito abierto y bobina como cortocircuito en DC permanente; cálculo de condiciones iniciales y energía almacenada.',
        xOffset: 55,
        subcategoryId: 1158,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: CIRCUITOS DE PRIMER ORDEN (RC Y RL) (Sadiku Cap. 7 · Nilsson Cap. 7)
    // ==========================================
    {
        id: 'c1-d7',
        label: 'Dominio VII: Circuitos de Primer Orden (RC y RL)',
        level: 21,
        type: 'critical',
        requires: ['c1-capacitores', 'c1-inductores', 'c1-estado-estable-dc-cl'],
        description: 'Respuesta dinámica transitoria de redes con un solo elemento almacenador equivalente frente a condiciones iniciales y excitaciones escalón.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-rc-sin-fuente',
        label: 'Circuitos RC sin Fuente (Respuesta Natural y Constante τ)',
        level: 22,
        type: 'critical',
        requires: ['c1-d7'],
        description: 'Decaimiento exponencial v(t) = V₀e^(−t/τ), constante de tiempo τ = R_Th·C, tiempo de establecimiento y energía disipada.',
        xOffset: -36,
        subcategoryId: 1159,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-rl-sin-fuente',
        label: 'Circuitos RL sin Fuente (Respuesta Natural y Constante τ)',
        level: 22,
        type: 'critical',
        requires: ['c1-d7'],
        description: 'Decaimiento exponencial i(t) = I₀e^(−t/τ), constante de tiempo τ = L/R_Th y respuesta con fuentes dependientes.',
        xOffset: 36,
        subcategoryId: 1160,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-escalon-rc',
        label: 'Funciones Singulares (Escalón e Impulso) y Respuesta al Escalón RC',
        level: 23,
        type: 'critical',
        requires: ['c1-rc-sin-fuente'],
        description: 'Escalón unitario u(t), impulso δ(t), rampa r(t) y solución completa v(t) = v(∞) + [v(0⁺) − v(∞)]e^(−t/τ) para redes RC.',
        xOffset: -55,
        subcategoryId: 1161,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-escalon-rl',
        label: 'Respuesta al Escalón RL y Método General de Primer Orden',
        level: 23,
        type: 'critical',
        requires: ['c1-rl-sin-fuente'],
        description: 'Respuesta completa de redes RL ante fuentes DC/escalón y determinación directa de i(0⁺), i(∞) y τ mediante Thévenin.',
        xOffset: 0,
        subcategoryId: 1162,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-conmutacion-rc-opamp',
        label: 'Conmutación Secuencial y Circuitos RC con Op-Amps',
        level: 23,
        type: 'critical',
        requires: ['c1-rc-sin-fuente', 'c1-rl-sin-fuente'],
        description: 'Circuitos con múltiples interruptores que operan en distintos instantes, integradores y derivadores ideales con op-amps.',
        xOffset: 55,
        subcategoryId: 1163,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: CIRCUITOS DE SEGUNDO ORDEN (RLC) (Sadiku Cap. 8 · Nilsson Cap. 8)
    // ==========================================
    {
        id: 'c1-d8',
        label: 'Dominio VIII: Circuitos de Segundo Orden (RLC)',
        level: 24.5,
        type: 'evaluation',
        requires: ['c1-escalon-rc', 'c1-escalon-rl', 'c1-conmutacion-rc-opamp'],
        description: 'Dinámica transitoria de circuitos con dos almacenadores independientes: condiciones iniciales, amortiguamiento y respuesta completa.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'c1-valores-iniciales-derivadas',
        label: 'Valores Iniciales y Finales (0⁻, 0⁺ y Derivadas Iniciales)',
        level: 25.5,
        type: 'critical',
        requires: ['c1-d8'],
        description: 'Evaluación rigurosa de v_C(0⁺), i_L(0⁺), dv_C(0⁺)/dt, di_L(0⁺)/dt y valores en estado estable t → ∞.',
        xOffset: -36,
        subcategoryId: 1164,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-rlc-serie-natural',
        label: 'Circuito RLC Serie sin Fuente (Casos de Amortiguamiento)',
        level: 25.5,
        type: 'critical',
        requires: ['c1-d8'],
        description: 'Frecuencia neperiana α = R/(2L), frecuencia resonante ω₀ = 1/√(LC) y regímenes sobreamortiguado, crítico y subamortiguado.',
        xOffset: 36,
        subcategoryId: 1165,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-rlc-paralelo-natural',
        label: 'Circuito RLC Paralelo sin Fuente',
        level: 26.5,
        type: 'critical',
        requires: ['c1-valores-iniciales-derivadas', 'c1-rlc-serie-natural'],
        description: 'Dualidad con el caso serie, α = 1/(2RC), ω₀ = 1/√(LC) y determinación de constantes a partir de condiciones iniciales.',
        xOffset: -55,
        subcategoryId: 1166,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-rlc-escalon',
        label: 'Respuesta al Escalón de Circuitos RLC Serie y Paralelo',
        level: 26.5,
        type: 'critical',
        requires: ['c1-valores-iniciales-derivadas', 'c1-rlc-serie-natural'],
        description: 'Superposición de respuesta transitoria y forzada en redes RLC excitadas por fuentes DC/escalón.',
        xOffset: 0,
        subcategoryId: 1167,
        behavior: 'quiz_list'
    },
    {
        id: 'c1-segundo-orden-general-sintesis',
        label: 'Circuitos Generales de Segundo Orden y Síntesis DC/Transitorios',
        level: 26.5,
        type: 'evaluation',
        requires: ['c1-valores-iniciales-derivadas', 'c1-rlc-serie-natural'],
        description: 'Topologías RLC mixtas, circuitos con fuentes dependientes, dos etapas con op-amps y problemas integradores de Circuitos I.',
        xOffset: 55,
        subcategoryId: 1168,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN CIRCUITOS ELÉCTRICOS I (DESVINCULADA)
    // ==========================================
    {
        id: 'c1-mastery',
        label: 'Maestría Integral en Circuitos Eléctricos I',
        level: 28.1,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Circuitos Eléctricos I: integra leyes de Kirchhoff, análisis nodal y de mallas, Thévenin y Norton, op-amps ideales, almacenadores de energía y transitorios RC, RL y RLC.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
