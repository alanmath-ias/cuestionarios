import { ArithmeticNode } from './arithmetic-map-data.js';

export const integralCalculusMapNodes: ArithmeticNode[] = [
    // ==========================================
    // NIVEL I0: NOTACIÓN SIGMA Y SUMATORIAS
    // ==========================================
    {
        id: 'i0-sumatorias',
        label: 'NOTACIÓN SIGMA Y SUMATORIAS',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Fundamentos de sumatorias finitas e índice de suma como base para Sumas de Riemann.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i0-conceptos-sigma',
        label: 'Conceptos e Índice de Sumatoria',
        level: 1,
        type: 'basic',
        requires: ['i0-sumatorias'],
        description: 'Definición de notación sigma e índice de sumatoria.',
        xOffset: -40,
        subcategoryId: 501,
        behavior: 'quiz_list'
    },
    {
        id: 'i0-propiedades-sigma',
        label: 'Propiedades de las Sumatorias',
        level: 1,
        type: 'basic',
        requires: ['i0-sumatorias'],
        description: 'Linealidad, constantes y operaciones con sumas.',
        xOffset: 0,
        subcategoryId: 502,
        behavior: 'quiz_list'
    },
    {
        id: 'i0-formulas-sigma',
        label: 'Fórmulas Especiales de Sumas',
        level: 1,
        type: 'basic',
        requires: ['i0-sumatorias'],
        description: 'Fórmulas cerradas para enteros, cuadrados y cubos.',
        xOffset: 40,
        subcategoryId: 503,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I1: ÁREA BAJO LA CURVA
    // ==========================================
    {
        id: 'i0-area-curva',
        label: 'ÁREA BAJO LA CURVA',
        level: 2,
        type: 'basic',
        requires: ['i0-formulas-sigma', 'i0-propiedades-sigma'],
        description: 'Introducción al concepto de área y estimación.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i0-aprox-rect',
        label: 'Aproximaciones con rectángulos',
        level: 3,
        type: 'basic',
        requires: ['i0-area-curva'],
        description: 'Puntos medios, extremos izquierdo y derecho.',
        xOffset: -45,
        subcategoryId: 453,
        behavior: 'quiz_list'
    },
    {
        id: 'i0-riemann',
        label: 'Sumas de Riemann',
        level: 3,
        type: 'basic',
        requires: ['i0-area-curva'],
        description: 'Notación sigma y sumas infinitas.',
        xOffset: 45,
        subcategoryId: 454,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I2: INTEGRAL DEFINIDA
    // ==========================================
    {
        id: 'i1-integral-definida',
        label: 'Integral Definida',
        level: 4,
        type: 'critical',
        requires: ['i0-riemann', 'i0-aprox-rect'],
        description: 'El límite de las sumas de Riemann.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i1-limite-riemann',
        label: 'Límite de sumas de Riemann',
        level: 5,
        type: 'basic',
        requires: ['i1-integral-definida'],
        description: 'Definición formal de la integral.',
        xOffset: -80,
        subcategoryId: 455,
        behavior: 'quiz_list'
    },
    {
        id: 'i1-propiedades',
        label: 'Propiedades',
        level: 5,
        type: 'basic',
        requires: ['i1-integral-definida'],
        description: 'Linealidad, intervalos y comparación.',
        xOffset: -40,
        subcategoryId: 456,
        behavior: 'quiz_list'
    },
    {
        id: 'i1-calculo-def',
        label: 'Cálculo e Introducción',
        level: 5,
        type: 'basic',
        requires: ['i1-integral-definida'],
        description: 'Evaluación de integrales definidas.',
        xOffset: 0,
        subcategoryId: 457,
        behavior: 'quiz_list'
    },
    {
        id: 'i1-tfc',
        label: 'Teorema Fundamental del Cálculo',
        level: 5,
        type: 'critical',
        requires: ['i1-integral-definida'],
        description: 'Relación entre derivada e integral.',
        xOffset: 46,
        subcategoryId: 458,
        behavior: 'quiz_list'
    },
    {
        id: 'i1-area-neta',
        label: 'Área neta',
        level: 5,
        type: 'basic',
        requires: ['i1-integral-definida'],
        description: 'Interpretación geométrica del signo.',
        xOffset: 80,
        subcategoryId: 459,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I3: INTEGRAL INDEFINIDA
    // ==========================================
    {
        id: 'i2-integral-indefinida',
        label: 'INTEGRAL INDEFINIDA',
        level: 6,
        type: 'critical',
        requires: ['i1-tfc'],
        description: 'La antiderivada general.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i2-polinomios',
        label: 'Polinomios y Exponentes Fraccionarios',
        level: 7,
        type: 'basic',
        requires: ['i2-integral-indefinida'],
        description: 'Regla de la potencia, coeficientes fraccionarios, radicales y expansión de productos.',
        xOffset: -75,
        subcategoryId: 460,
        behavior: 'quiz_list'
    },
    {
        id: 'i2-trigo',
        label: 'Integrales trigonométricas',
        level: 7,
        type: 'basic',
        requires: ['i2-integral-indefinida'],
        description: 'Funciones circulares básicas.',
        xOffset: -25,
        subcategoryId: 461,
        behavior: 'quiz_list'
    },
    {
        id: 'i2-explog',
        label: 'Integrales exponenciales y logarítmicas',
        level: 7,
        type: 'basic',
        requires: ['i2-integral-indefinida'],
        description: 'e^x y 1/x.',
        xOffset: 25,
        subcategoryId: 462,
        behavior: 'quiz_list'
    },
    {
        id: 'i2-hiperbolicas',
        label: 'Funciones Hiperbólicas',
        level: 7,
        type: 'basic',
        requires: ['i2-integral-indefinida'],
        description: 'sinh, cosh y sus identidades.',
        xOffset: 75,
        subcategoryId: 463,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I4: TÉCNICAS DE INTEGRACIÓN
    // ==========================================
    {
        id: 'i3-tecnicas',
        label: 'TÉCNICAS DE INTEGRACIÓN',
        level: 8,
        type: 'critical',
        requires: ['i2-integral-indefinida'],
        description: 'Métodos avanzados de resolución.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i3-sustitucion',
        label: 'Sustitución',
        level: 9,
        type: 'basic',
        requires: ['i3-tecnicas'],
        description: 'Regla de la cadena inversa (u-sub).',
        xOffset: -75,
        subcategoryId: 464,
        behavior: 'quiz_list'
    },
    {
        id: 'i3-partes',
        label: 'Integración por partes',
        level: 9,
        type: 'basic',
        requires: ['i3-tecnicas'],
        description: 'Producto de funciones (udv).',
        xOffset: -25,
        subcategoryId: 465,
        behavior: 'quiz_list'
    },
    {
        id: 'i3-fracciones',
        label: 'Integral por fracciones parciales',
        level: 9,
        type: 'basic',
        requires: ['i3-tecnicas'],
        description: 'Descomposición de funciones racionales.',
        xOffset: 25,
        subcategoryId: 466,
        behavior: 'quiz_list'
    },
    {
        id: 'i3-sust-trigo',
        label: 'Integral por sustitución trigonométrica',
        level: 9,
        type: 'basic',
        requires: ['i3-tecnicas'],
        description: 'Uso de identidades para raíces cuadradas.',
        xOffset: 75,
        subcategoryId: 467,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I5: APLICACIONES GEOMÉTRICAS
    // ==========================================
    {
        id: 'i4-aplic-geo',
        label: 'APLICACIONES GEOMÉTRICAS',
        level: 10,
        type: 'applied',
        requires: ['i3-sustitucion', 'i3-partes', 'i3-fracciones', 'i3-sust-trigo'],
        description: 'Cálculo de áreas y volúmenes.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i4-area-curvas',
        label: 'Área entre curvas',
        level: 11,
        type: 'applied',
        requires: ['i4-aplic-geo'],
        description: 'Regiones delimitadas por funciones.',
        xOffset: -50,
        subcategoryId: 468,
        behavior: 'quiz_list'
    },
    {
        id: 'i4-long-area',
        label: 'Longitud y Área Superficial',
        level: 11,
        type: 'applied',
        requires: ['i4-aplic-geo'],
        description: 'Curvas y superficies.',
        xOffset: 0,
        subcategoryId: 472,
        behavior: 'quiz_list'
    },
    {
        id: 'i4-momentos',
        label: 'Momentos y Centro de Masa',
        level: 11,
        type: 'applied',
        requires: ['i4-aplic-geo'],
        description: 'Centroides de láminas.',
        xOffset: 50,
        subcategoryId: 473,
        behavior: 'quiz_list'
    },

    // ==========================================
    // SUB-UNIDAD: VOLÚMENES DE SÓLIDOS (NIVEL 12)
    // ==========================================
    {
        id: 'i4-volumenes',
        label: 'Volúmenes de Sólidos',
        level: 12,
        type: 'applied',
        requires: ['i4-area-curvas', 'i4-long-area', 'i4-momentos'],
        description: 'Rotación alrededor de ejes.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i4-discos',
        label: 'Método de discos',
        level: 13,
        type: 'applied',
        requires: ['i4-volumenes'],
        description: 'Sólidos sin agujeros.',
        xOffset: -48,
        subcategoryId: 469,
        behavior: 'quiz_list'
    },
    {
        id: 'i4-arandelas',
        label: 'Método de arandelas',
        level: 13,
        type: 'applied',
        requires: ['i4-volumenes'],
        description: 'Sólidos con agujeros.',
        xOffset: 0,
        subcategoryId: 470,
        behavior: 'quiz_list'
    },
    {
        id: 'i4-cascarones',
        label: 'Método de cascarones',
        level: 13,
        type: 'applied',
        requires: ['i4-volumenes'],
        description: 'Capas cilíndricas.',
        xOffset: 48,
        subcategoryId: 471,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I6: APLICACIONES FÍSICAS
    // ==========================================
    {
        id: 'i5-aplic-fisicas',
        label: 'APLICACIONES FÍSICAS Y REALES',
        level: 14,
        type: 'applied',
        requires: ['i4-discos', 'i4-arandelas', 'i4-cascarones'],
        description: 'Física y modelos matemáticos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i5-movimiento',
        label: 'Movimiento rectilíneo',
        level: 15,
        type: 'applied',
        requires: ['i5-aplic-fisicas'],
        description: 'Posición, velocidad y aceleración.',
        xOffset: -48,
        subcategoryId: 474,
        behavior: 'quiz_list'
    },
    {
        id: 'i5-trabajo',
        label: 'Trabajo-Fuerza variable',
        level: 15,
        type: 'applied',
        requires: ['i5-aplic-fisicas'],
        description: 'Cálculo de W = ∫ F dx.',
        xOffset: 0,
        subcategoryId: 475,
        behavior: 'quiz_list'
    },
    {
        id: 'i5-promedio',
        label: 'Promedio de una función',
        level: 15,
        type: 'applied',
        requires: ['i5-aplic-fisicas'],
        description: 'Valor medio en un intervalo.',
        xOffset: 48,
        subcategoryId: 476,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I7: INTEGRALES IMPROPIAS
    // ==========================================
    {
        id: 'i6-impropias',
        label: 'INTEGRALES IMPROPIAS',
        level: 16,
        type: 'evaluation',
        requires: ['i5-movimiento', 'i5-trabajo', 'i5-promedio'],
        description: 'Integrales con infinitos o asíntotas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i6-lim-inf',
        label: 'Integrales con límites infinitos',
        level: 17,
        type: 'evaluation',
        requires: ['i6-impropias'],
        description: 'Convergencia y divergencia.',
        xOffset: -40,
        subcategoryId: 477,
        behavior: 'quiz_list'
    },
    {
        id: 'i6-disc',
        label: 'Integrales con discontinuidades',
        level: 17,
        type: 'evaluation',
        requires: ['i6-impropias'],
        description: 'Asíntotas verticales.',
        xOffset: 40,
        subcategoryId: 478,
        behavior: 'quiz_list'
    },
    // ==========================================
    // NIVEL I8: SUCESIONES INFINITAS Y CONVERGENCIA
    // ==========================================
    {
        id: 'i7-sucesiones',
        label: 'SUCESIONES INFINITAS',
        level: 18,
        type: 'critical',
        requires: ['i6-lim-inf', 'i6-disc'],
        description: 'Convergencia al infinito, teoremas de límites, monotonía y acotación.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i7-limites-sucesiones',
        label: 'Límites de Sucesiones',
        level: 19,
        type: 'basic',
        requires: ['i7-sucesiones'],
        description: "Definición de convergencia, leyes de límites, regla de L'Hôpital y teorema del emparedado.",
        xOffset: -50,
        subcategoryId: 996,
        behavior: 'quiz_list'
    },
    {
        id: 'i7-monotonia-acotacion',
        label: 'Monotonía y Acotación',
        level: 19,
        type: 'critical',
        requires: ['i7-sucesiones'],
        description: 'Sucesiones crecientes, decrecientes, cotas y Teorema de la Sucesión Monótona.',
        xOffset: 50,
        subcategoryId: 997,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I9: SERIES INFINITAS Y CRITERIOS DE CONVERGENCIA
    // ==========================================
    {
        id: 'i8-series-infinitas',
        label: 'SERIES INFINITAS Y CONVERGENCIA',
        level: 20,
        type: 'critical',
        requires: ['i7-limites-sucesiones', 'i7-monotonia-acotacion'],
        description: 'Sumas parciales, series notables y criterios formales de convergencia y divergencia.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i8-series-fundamentos',
        label: 'Sumas Parciales y Divergencia',
        level: 21,
        type: 'basic',
        requires: ['i8-series-infinitas'],
        description: 'Definición de serie infinita (lím Sₙ), serie armónica y Criterio del n-ésimo Término para la Divergencia.',
        xOffset: -65,
        subcategoryId: 998,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-series-geometricas-telescopicas',
        label: 'Geométricas y Telescópicas',
        level: 21,
        type: 'basic',
        requires: ['i8-series-infinitas'],
        description: 'Criterio de convergencia geométrica (|r| < 1), suma exacta y análisis telescópico de series infinitas.',
        xOffset: 0,
        subcategoryId: 999,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-criterio-integral-pseries',
        label: 'Criterio Integral y p-Series',
        level: 21,
        type: 'critical',
        requires: ['i8-series-infinitas'],
        description: 'Criterio de la integral mediante integrales impropias, p-series (p > 1) y estimación del residuo.',
        xOffset: 65,
        subcategoryId: 1000,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-series-alternantes',
        label: 'Alternantes y Conv. Absoluta',
        level: 22,
        type: 'critical',
        requires: ['i8-series-fundamentos'],
        description: 'Criterio de Leibniz para series alternantes, estimación de error, convergencia absoluta y condicional.',
        xOffset: -65,
        subcategoryId: 1002,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-criterio-razon-raiz',
        label: 'Criterio de la Razón y Raíz',
        level: 22,
        type: 'critical',
        requires: ['i8-series-geometricas-telescopicas'],
        description: "Criterio del cociente (D'Alembert) y criterio de la raíz n-ésima (Cauchy).",
        xOffset: 0,
        subcategoryId: 1003,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-criterios-comparacion',
        label: 'Criterios de Comparación',
        level: 22,
        type: 'critical',
        requires: ['i8-series-geometricas-telescopicas', 'i8-criterio-integral-pseries'],
        description: 'Comparación directa y comparación en el límite para series de términos positivos.',
        xOffset: 65,
        subcategoryId: 1001,
        behavior: 'quiz_list'
    },
    {
        id: 'i8-estrategia-series',
        label: 'Estrategia General de Series',
        level: 23,
        type: 'evaluation',
        requires: ['i8-series-alternantes', 'i8-criterio-razon-raiz', 'i8-criterios-comparacion'],
        description: 'Selección sistemática del criterio óptimo de convergencia y divergencia.',
        xOffset: 0,
        subcategoryId: 1004,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL I10: SERIES DE POTENCIAS, TAYLOR Y MACLAURIN
    // ==========================================
    {
        id: 'i9-series-potencias',
        label: 'SERIES DE POTENCIAS Y TAYLOR',
        level: 24,
        type: 'evaluation',
        requires: ['i8-estrategia-series'],
        description: 'Representación analítica de funciones mediante series infinitas y aproximaciones polinomiales.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'i9-radio-intervalo',
        label: 'Radio e Intervalo de Conv.',
        level: 25,
        type: 'critical',
        requires: ['i9-series-potencias'],
        description: 'Series de potencias centradas en c, radio R y análisis de extremos.',
        xOffset: -60,
        subcategoryId: 1005,
        behavior: 'quiz_list'
    },
    {
        id: 'i9-rep-deriv-integ',
        label: 'Representación y Operaciones',
        level: 25,
        type: 'applied',
        requires: ['i9-series-potencias'],
        description: 'Funciones como series de potencias, derivación e integración término a término.',
        xOffset: 0,
        subcategoryId: 1006,
        behavior: 'quiz_list'
    },
    {
        id: 'i9-taylor-maclaurin',
        label: 'Series de Taylor y Maclaurin',
        level: 25,
        type: 'evaluation',
        requires: ['i9-series-potencias'],
        description: 'Desarrollos de Taylor/Maclaurin, series notables (eˣ, sen x, cos x) y residuo de Lagrange.',
        xOffset: 60,
        subcategoryId: 1007,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL IP: COORDENADAS POLARES EN CÁLCULO INTEGRAL
    // Prerequisito: Técnicas de integración + Aplicaciones geométricas
    // ==========================================
    {
        id: 'ip-polares',
        label: 'Coordenadas Polares',
        level: 26,
        type: 'applied',
        requires: ['i9-radio-intervalo', 'i9-rep-deriv-integ', 'i9-taylor-maclaurin'],
        description: 'Integración en el sistema de referencia polar.',
        xOffset: 0,
        subcategoryId: 518,
        behavior: 'container'
    },

    // ── Nivel 1: Repaso de curvas polares ──
    {
        id: 'ip-repaso',
        label: 'Repaso: Curvas Polares',
        level: 27,
        type: 'basic',
        requires: ['ip-polares'],
        description: 'r=f(θ), conversión y graficación. Base para integrar.',
        xOffset: 0,
        subcategoryId: 519,
        behavior: 'quiz_list'
    },

    // ── Nivel 2: Área ──
    {
        id: 'ip-area-region',
        label: 'Área de una Región Polar',
        level: 28,
        type: 'critical',
        requires: ['ip-repaso'],
        description: 'A = ½∫r² dθ sobre un arco.',
        xOffset: -50,
        subcategoryId: 520,
        behavior: 'quiz_list'
    },
    {
        id: 'ip-area-dos-curvas',
        label: 'Área entre dos Curvas',
        level: 28,
        type: 'critical',
        requires: ['ip-repaso'],
        description: 'A = ½∫(r₁²−r₂²) dθ. Intersección y límites.',
        xOffset: 50,
        subcategoryId: 521,
        behavior: 'quiz_list'
    },

    // ── Nivel 3: Longitud y superficie ──
    {
        id: 'ip-longitud-arco',
        label: 'Longitud de Arco Polar',
        level: 29,
        type: 'applied',
        requires: ['ip-area-region'],
        description: 'L = ∫√(r²+(dr/dθ)²) dθ.',
        xOffset: -50,
        subcategoryId: 522,
        behavior: 'quiz_list'
    },
    {
        id: 'ip-superficie',
        label: 'Superficie de Revolución',
        level: 29,
        type: 'applied',
        requires: ['ip-area-dos-curvas'],
        description: 'Rotar curva polar alrededor de un eje.',
        xOffset: 50,
        subcategoryId: 523,
        behavior: 'quiz_list'
    },

    // ── Nivel 4: Integrales dobles ──
    {
        id: 'ip-integrales-dobles',
        label: 'Integrales Dobles Polares',
        level: 30,
        type: 'critical',
        requires: ['ip-longitud-arco', 'ip-superficie'],
        description: '∬f(r,θ)·r dr dθ — cambio de variable fundamental.',
        xOffset: -30,
        subcategoryId: 524,
        behavior: 'quiz_list'
    },

    // ── Nivel 5: Centroide y Centro de Masa ──
    {
        id: 'ip-centroide',
        label: 'Centroide y Centro de Masa',
        level: 31,
        type: 'applied',
        requires: ['ip-integrales-dobles'],
        description: 'Cálculo de centroides con integrales polares.',
        xOffset: 30,
        subcategoryId: 525,
        behavior: 'quiz_list'
    },

    // ── Nivel 6: Aplicaciones físicas ──
    {
        id: 'ip-aplicaciones',
        label: 'Aplicaciones Físicas',
        level: 32,
        type: 'evaluation',
        requires: ['ip-centroide'],
        description: 'Momento angular, fuerzas y campos en polares.',
        xOffset: 0,
        subcategoryId: 526,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL FINAL: MAESTRÍA — Nodo independiente
    // ==========================================
    {
        id: 'i-mastery',
        label: 'Maestría en Cálculo Integral',
        level: 33,
        type: 'evaluation',
        requires: [],
        description: 'El desafío definitivo de todo el módulo.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];

