
import { ArithmeticNode } from './arithmetic-map-data.js';

// Reuse the interface, just distinct variable name
export const algebraMapNodes: ArithmeticNode[] = [
    // ==========================================
    // NIVEL A0: TRANSICIÓN A ÁLGEBRA
    // ==========================================
    {
        id: 'a0-transicion',
        label: 'Transición a Álgebra',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Del pensamiento numérico al algebraico.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a0-1-letras',
        label: 'Uso de Letras',
        level: 1,
        type: 'basic',
        requires: ['a0-transicion'],
        description: 'Incógnitas y variables como números generalizados.',
        xOffset: -30,
        subcategoryId: 374,
        behavior: 'quiz_list'
    },
    {
        id: 'a0-2-igualdad',
        label: 'Igualdad y Despeje',
        level: 1,
        type: 'critical',
        requires: ['a0-transicion'],
        description: 'Principio fundamental de la balanza.',
        xOffset: 30,
        subcategoryId: 375,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A1: EXPRESIONES ALGEBRAICAS
    // ==========================================
    {
        id: 'a1-expresiones',
        label: 'Expresiones Algebraicas',
        level: 2,
        type: 'basic',
        requires: ['a0-1-letras', 'a0-2-igualdad'],
        description: 'El lenguaje del álgebra.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a1-1-terminos',
        label: 'Términos',
        level: 3,
        type: 'basic',
        requires: ['a1-expresiones'],
        description: 'Coeficiente, variable y grado.',
        xOffset: -30,
        subcategoryId: 423,
        behavior: 'quiz_list'
    },
    {
        id: 'a1-2-polinomios',
        label: 'Polinomios',
        level: 3,
        type: 'basic',
        requires: ['a1-expresiones'],
        description: 'Monomios, binomios y clasificación.',
        xOffset: 30,
        subcategoryId: 424,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A2: OPERACIONES CON POLINOMIOS
    // ==========================================
    {
        id: 'a2-operaciones',
        label: 'Operaciones Polinomios',
        level: 4,
        type: 'basic',
        requires: ['a1-1-terminos', 'a1-2-polinomios'],
        description: 'Aritmética con letras.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a2-1-suma-resta',
        label: 'Suma y Resta',
        level: 5,
        type: 'basic',
        requires: ['a2-operaciones'],
        description: 'Reducción de términos semejantes.',
        xOffset: -60,
        subcategoryId: 425,
        behavior: 'quiz_list'
    },
    {
        id: 'a2-2-multi',
        label: 'Multiplicación',
        level: 5,
        type: 'basic',
        requires: ['a2-operaciones'],
        description: 'Propiedad distributiva aplicada.',
        xOffset: 0,
        subcategoryId: 426,
        behavior: 'quiz_list'
    },
    {
        id: 'a2-2-div',
        label: 'División',
        level: 5,
        type: 'basic',
        requires: ['a2-operaciones'],
        description: 'División de polinomios algebraicos.',
        xOffset: 60,
        subcategoryId: 482,
        behavior: 'quiz_list'
    },
    {
        id: 'a2-3-mcm-mcd',
        label: 'mcm y MCD Monomios',
        level: 6,
        type: 'basic',
        requires: ['a2-operaciones'],
        description: 'mcm y MCD - Operaciones Polinomios.',
        xOffset: -30,
        subcategoryId: 432,
        behavior: 'quiz_list'
    },
    {
        id: 'a2-4-problemas',
        label: 'Problemas',
        level: 6,
        type: 'applied',
        requires: ['a2-operaciones'],
        description: 'Problemas - Operaciones Polinomios.',
        xOffset: 30,
        subcategoryId: 433,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A3: PRODUCTOS NOTABLES
    // ==========================================
    {
        id: 'a3-notables',
        label: 'Productos Notables',
        level: 7,
        type: 'critical',
        requires: ['a2-2-multi'],
        description: 'Patrones multiplicativos esenciales.',
        xOffset: 0,
        subcategoryId: 382,
        behavior: 'container'
    },
    // Children of Productos Notables
    {
        id: 'a3-1-basicos',
        label: 'Básicos',
        level: 8,
        type: 'basic',
        requires: ['a3-notables'],
        description: 'Binomio al cuadrado y conjugados.',
        xOffset: -50,
        subcategoryId: 383,
        behavior: 'quiz_list'
    },
    {
        id: 'a3-3-avanzados',
        label: 'Avanzados',
        level: 8,
        type: 'basic',
        requires: ['a3-notables'],
        description: 'Identidades complejas.',
        xOffset: 50,
        subcategoryId: 384,
        behavior: 'quiz_list'
    },
    // Grandchild of Productos Notables (Empty content, educational structure)
    {
        id: 'a3-2-pascal',
        label: 'Triángulo Pascal',
        level: 9, // Grandchild level (7 -> 8 -> 9)
        type: 'basic',
        requires: ['a3-1-basicos'], // Parent is now Básicos to make it a grandchild of Notables
        description: 'Coeficientes binomiales (Referencia).',
        xOffset: 0,
        subcategoryId: 427,
        additionalQuizzes: [1465, 1466],
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A4: DIVISIÓN ALGEBRAICA
    // ==========================================
    {
        id: 'a4-division',
        label: 'División Algebraica',
        level: 10, // Shifted down
        type: 'basic',
        requires: ['a3-notables'],
        description: 'Algoritmos de división y Ruffini.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a4-1-cocientes',
        label: 'Cocientes Notables',
        level: 11,
        type: 'basic',
        requires: ['a4-division'],
        description: 'Divisiones exactas especiales.',
        xOffset: 0,
        subcategoryId: 428,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A5: FACTORIZACIÓN (CRITICAL)
    // ==========================================
    {
        id: 'a5-factorizacion',
        label: 'Factorización',
        level: 12,
        type: 'critical',
        requires: ['a4-1-cocientes', 'a3-notables'],
        description: 'El corazón del álgebra.',
        xOffset: 0,
        subcategoryId: 388,
        behavior: 'container'
    },

    // CHILDREN (Level 13)
    {
        id: 'a5-1-mcd',
        label: 'Factor Común',
        level: 13,
        type: 'basic',
        requires: ['a5-factorizacion'],
        description: 'Monomio y Polinomio.',
        xOffset: -75,
        subcategoryId: 389,
        behavior: 'quiz_list'
    },
    {
        id: 'a5-2-diff',
        label: 'Diferencia Cuadrados',
        level: 13,
        type: 'basic',
        requires: ['a5-factorizacion'],
        description: 'a² - b².',
        xOffset: -25,
        subcategoryId: 390,
        behavior: 'quiz_list'
    },
    {
        id: 'a5-3-tcp',
        label: 'Trinomio Cuadrado',
        level: 13,
        type: 'basic',
        requires: ['a5-factorizacion'],
        description: 'Perfecto (TCP).',
        xOffset: 25,
        subcategoryId: 391,
        behavior: 'quiz_list'
    },
    {
        id: 'a5-4-x2',
        label: 'Forma x²+bx+c',
        level: 13,
        type: 'basic',
        requires: ['a5-factorizacion'],
        description: 'Trinomio simple.',
        xOffset: 75,
        subcategoryId: 392,
        behavior: 'quiz_list'
    },

    // GRANDCHILDREN (Level 14) - Special Cases & Mixed
    {
        id: 'a5-5-combinada',
        label: 'Combinada',
        level: 14,
        type: 'applied',
        requires: ['a5-1-mcd', 'a5-2-diff', 'a5-3-tcp', 'a5-4-x2'], // Requires understanding of basics
        description: 'Estrategias mixtas.',
        xOffset: -60,
        subcategoryId: 393,
        behavior: 'quiz_list'
    },
    // Special Cases Group (Listed individually as requested)
    {
        id: 'a5-6-ax2',
        label: 'Forma ax²+bx+c',
        level: 14,
        type: 'basic',
        requires: ['a5-4-x2'], // Extension of x^2
        description: 'Coeficiente principal > 1.',
        xOffset: -20,
        subcategoryId: 394,
        behavior: 'quiz_list'
    },
    {
        id: 'a5-7-cubos',
        label: 'Cubos Perfectos',
        level: 14,
        type: 'basic',
        requires: ['a5-2-diff'], // Related to powers
        description: 'Suma y diferencia de cubos.',
        xOffset: 20,
        subcategoryId: 395,
        behavior: 'quiz_list'
    },
    {
        id: 'a5-8-adicion',
        label: 'Adición/Sustracción',
        level: 14,
        type: 'basic',
        requires: ['a5-3-tcp'], // Variation of TCP
        description: 'Completar cuadrados.',
        xOffset: 60,
        subcategoryId: 396,
        behavior: 'quiz_list'
    },

    // MASTERY (Level 15)
    {
        id: 'a5-9-division',
        label: 'Por División',
        level: 15,
        type: 'basic',
        requires: ['a5-factorizacion'],
        description: 'Método de Ruffini y residuos.',
        xOffset: -30,
        subcategoryId: 422,
        behavior: 'quiz_list'
    },

    {
        id: 'a5-miscelanea',
        label: 'Miscelánea Factorización',
        level: 15,
        type: 'evaluation',
        requires: ['a5-5-combinada', 'a5-6-ax2', 'a5-7-cubos', 'a5-8-adicion'],
        description: 'Prueba de factorización total.',
        xOffset: 30,
        subcategoryId: 397,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A6: FRACCIONES ALGEBRAICAS
    // ==========================================
    // ==========================================
    // NIVEL A6: FRACCIONES ALGEBRAICAS
    // ==========================================
    // ==========================================
    // NIVEL A6: FRACCIONES ALGEBRAICAS
    // ==========================================
    {
        id: 'a6-fracciones',
        label: 'Fracciones Alg.',
        level: 16, // Shifted UP (15 gap 1)
        type: 'basic',
        requires: ['a5-miscelanea'],
        description: 'Simplificación y operaciones racionales.',
        xOffset: 0,
        subcategoryId: 398,
        behavior: 'container'
    },
    {
        id: 'a6-0-mcm-frac',
        label: 'mcm, MCD Polinomios',
        level: 17,
        type: 'basic',
        requires: ['a6-fracciones'],
        description: 'Mínimo común múltiplo y máximo común divisor de polinomios para operar fracciones algebraicas.',
        xOffset: -60,
        subcategoryId: 435,
        behavior: 'quiz_list'
    },
    {
        id: 'a6-1-simple',
        label: 'Simplificación',
        level: 17,
        type: 'basic',
        requires: ['a6-fracciones'],
        description: 'Reducción a mínima expresión.',
        xOffset: 0,
        subcategoryId: 399,
        behavior: 'quiz_list'
    },
    {
        id: 'a6-2-ops',
        label: 'Operaciones',
        level: 17,
        type: 'basic',
        requires: ['a6-fracciones'],
        description: 'Suma, resta, mult, div.',
        xOffset: 60,
        subcategoryId: 400,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A7: ECUACIONES LINEALES
    // ==========================================
    {
        id: 'a6-3-problemas',
        label: 'Problemas de Aplicación',
        level: 18,
        type: 'applied',
        requires: ['a6-1-simple'],
        description: 'En contexto.',
        xOffset: 0,
        subcategoryId: 437,
        behavior: 'quiz_list'
    },
    {
        id: 'a7-ecuaciones',
        label: 'Ecuaciones 1 Var',
        level: 19, // Gap of 1 level (18 -> 19)
        type: 'basic',
        requires: ['a6-fracciones', 'a2-operaciones'],
        description: 'Hallando el valor de x.',
        xOffset: 0, // Centered
        subcategoryId: 401,
        behavior: 'container'
    },
    {
        id: 'a7-1-teoria',
        label: 'Resolución',
        level: 20,
        type: 'basic',
        requires: ['a7-ecuaciones'],
        description: 'Despeje y conjunto solución.',
        xOffset: -40,
        subcategoryId: 402,
        behavior: 'quiz_list'
    },
    {
        id: 'a7-2-problemas',
        label: 'Problemas Verbales',
        level: 21,
        type: 'applied',
        requires: ['a7-ecuaciones'],
        description: 'Planteamiento de ecuaciones.',
        xOffset: 0,
        subcategoryId: 403,
        additionalSubcategories: [404],
        behavior: 'quiz_list'
    },
    {
        id: 'a9-ec-frac',
        label: 'Ec. Fraccionarias',
        level: 20,
        type: 'critical',
        requires: ['a7-ecuaciones', 'a6-fracciones'],
        xOffset: 40,
        description: 'Resolución de ecuaciones lineales con variables y números en el denominador.',
        subcategoryId: 496,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A8: INECUACIONES (Movido inmediatamente después de Ec. 1 Var)
    // ==========================================
    {
        id: 'a8-inecuaciones',
        label: 'Inecuaciones',
        level: 22,
        type: 'basic',
        requires: ['a7-1-teoria', 'a7-2-problemas', 'a9-ec-frac'],
        description: 'Desigualdades y conjuntos solución.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a8-1-lineales',
        label: 'Lineales',
        level: 23,
        type: 'basic',
        requires: ['a8-inecuaciones'],
        description: '1er grado > <',
        xOffset: -65,
        subcategoryId: 409,
        behavior: 'quiz_list'
    },
    {
        id: 'a8-3-simultaneas',
        label: 'Simultáneas',
        level: 23,
        type: 'applied',
        requires: ['a8-inecuaciones'],
        description: 'Sistemas desigualdades.',
        xOffset: 0,
        subcategoryId: 410,
        behavior: 'quiz_list'
    },
    {
        id: 'a8-2-cuadraticas',
        label: 'Cuadráticas',
        level: 23,
        type: 'basic',
        requires: ['a8-inecuaciones'],
        description: '2do grado.',
        xOffset: 65,
        subcategoryId: 429,
        behavior: 'quiz_list'
    },
    {
        id: 'a8-4-miscelanea',
        label: 'Miscelánea',
        level: 24,
        type: 'applied',
        requires: ['a8-1-lineales', 'a8-3-simultaneas'],
        description: 'Mezcla de casos de inecuaciones.',
        xOffset: -32.5,
        subcategoryId: 438,
        behavior: 'quiz_list'
    },
    {
        id: 'a8-5-problemas',
        label: 'Problemas de Aplicación',
        level: 24,
        type: 'applied',
        requires: ['a8-3-simultaneas', 'a8-2-cuadraticas'],
        description: 'Desigualdades en la vida real.',
        xOffset: 32.5,
        subcategoryId: 439,
        behavior: 'quiz_list'
    },
    {
        id: 'a8-6-valor-absoluto',
        label: 'Valor Absoluto',
        level: 25,
        type: 'critical',
        requires: ['a8-4-miscelanea', 'a8-5-problemas'],
        description: 'Ecuaciones e inecuaciones con valor absoluto |ax + b|.',
        xOffset: 0,
        subcategoryId: 537,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A9: ECUACIONES DE DOS VARIABLES (NUEVA UNIDAD)
    // ==========================================
    {
        id: 'a9-ec-dos-var',
        label: 'Ec. 2 Variables',
        level: 26,
        type: 'critical',
        requires: ['a8-6-valor-absoluto'],
        description: 'Análisis, pendiente y formas de la recta.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a9-1-soluciones',
        label: 'Pares Ordenados',
        level: 27,
        type: 'basic',
        requires: ['a9-ec-dos-var'],
        description: 'Verificación de soluciones (x, y) y tablas de valores.',
        xOffset: -75,
        subcategoryId: 491,
        behavior: 'quiz_list'
    },
    {
        id: 'a9-2-grafica-interceptos',
        label: 'Gráfica e Interceptos',
        level: 27,
        type: 'basic',
        requires: ['a9-ec-dos-var'],
        description: 'Cortes con los ejes X e Y (x=0, y=0) y gráfico cartesiano.',
        xOffset: -25,
        subcategoryId: 492,
        behavior: 'quiz_list'
    },
    {
        id: 'a9-3-pendiente-formas',
        label: 'Pendiente y Formas',
        level: 27,
        type: 'critical',
        requires: ['a9-ec-dos-var'],
        description: 'Pendiente m, y=mx+b, Ax+By=C y forma punto-pendiente.',
        xOffset: 25,
        subcategoryId: 493,
        behavior: 'quiz_list'
    },
    {
        id: 'a9-4-dos-puntos-simetrica',
        label: 'Dos Puntos y Simétrica',
        level: 27,
        type: 'basic',
        requires: ['a9-ec-dos-var'],
        description: 'Recta que pasa por 2 puntos y forma simétrica (x/a + y/b = 1).',
        xOffset: 75,
        subcategoryId: 494,
        behavior: 'quiz_list'
    },
    {
        id: 'a9-5-problemas-2var',
        label: 'Problemas de Aplicación',
        level: 28,
        type: 'applied',
        requires: ['a9-1-soluciones', 'a9-2-grafica-interceptos', 'a9-3-pendiente-formas', 'a9-4-dos-puntos-simetrica'],
        description: 'Modelos lineales de 2 variables en situaciones reales.',
        xOffset: 0,
        subcategoryId: 495,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A9.5: ECUACIONES INDETERMINADAS (Reubicado debajo de 2 Var)
    // ==========================================
    {
        id: 'a9-5-indet',
        label: 'Ec. Indeterminadas',
        level: 29,
        type: 'basic',
        requires: ['a9-5-problemas-2var'],
        description: 'Infinitas soluciones y ecuaciones diofánticas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a9-5-res',
        label: 'Resolución',
        level: 30,
        type: 'basic',
        requires: ['a9-5-indet'],
        description: 'Identidades.',
        xOffset: -40,
        subcategoryId: 406,
        behavior: 'quiz_list'
    },
    {
        id: 'a9-5-prob',
        label: 'Problemas',
        level: 30,
        type: 'applied',
        requires: ['a9-5-indet'],
        description: 'En contexto.',
        xOffset: 40,
        subcategoryId: 407,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A10: SISTEMAS DE ECUACIONES 2X2 Y 3X3
    // ==========================================
    {
        id: 'a10-sistemas',
        label: 'Sistemas 2x2',
        level: 31,
        type: 'critical',
        requires: ['a9-5-res', 'a9-5-prob'],
        description: 'Dos variables, dos condiciones.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a10-1-teoria',
        label: 'Teoría Sistemas',
        level: 32,
        type: 'basic',
        requires: ['a10-sistemas'],
        description: 'Compatible, Incompatible.',
        xOffset: -60,
        subcategoryId: 413,
        behavior: 'quiz_list'
    },
    {
        id: 'a10-2-metodos',
        label: 'Métodos Alg.',
        level: 32,
        type: 'basic',
        requires: ['a10-sistemas'],
        description: 'Sustitución, Igualación.',
        xOffset: -20,
        subcategoryId: 414,
        behavior: 'quiz_list'
    },
    {
        id: 'a10-3-grafico',
        label: 'Método Gráfico',
        level: 32,
        type: 'applied',
        requires: ['a10-sistemas'],
        description: 'Intersección de rectas.',
        xOffset: 20,
        subcategoryId: 415,
        behavior: 'quiz_list'
    },
    {
        id: 'a10-4-cramer',
        label: 'Cramer',
        level: 32,
        type: 'critical',
        requires: ['a10-sistemas'],
        description: 'Determinantes.',
        xOffset: 60,
        subcategoryId: 416,
        behavior: 'quiz_list'
    },
    {
        id: 'a10-5-sistemas-3x3',
        label: 'Sistemas 3x3 y Cramer',
        level: 33,
        type: 'applied',
        requires: ['a10-2-metodos', 'a10-4-cramer'],
        description: 'Eliminación gaussiana, Sarrus y determinantes 3x3.',
        xOffset: 0,
        subcategoryId: 991,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A10B: POTENCIAS, RADICALES Y NÚMEROS COMPLEJOS
    // ==========================================
    {
        id: 'a10b-radicales-complejos',
        label: 'Potencias, Radicales y Complejos',
        level: 34,
        type: 'critical',
        requires: ['a10-5-sistemas-3x3'],
        description: 'Exponentes reales, operaciones con radicales, racionalización y números complejos ℂ.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a10b-1-potencias',
        label: 'Potencias Reales',
        level: 35,
        type: 'basic',
        requires: ['a10b-radicales-complejos'],
        description: 'Leyes de exponentes y potencias fraccionarias.',
        xOffset: -60,
        subcategoryId: 538,
        behavior: 'quiz_list'
    },
    {
        id: 'a10b-2-radicales',
        label: 'Radicales y Operaciones',
        level: 35,
        type: 'critical',
        requires: ['a10b-radicales-complejos'],
        description: 'Simplificación, multiplicación y propiedades de raíces.',
        xOffset: 0,
        subcategoryId: 539,
        behavior: 'quiz_list'
    },
    {
        id: 'a10b-3-racionalizacion',
        label: 'Racionalización',
        level: 35,
        type: 'applied',
        requires: ['a10b-radicales-complejos'],
        description: 'Denominadores monomios y binomios conjugados.',
        xOffset: 60,
        subcategoryId: 540,
        behavior: 'quiz_list'
    },
    {
        id: 'a10b-4-complejos',
        label: 'Números Complejos ℂ',
        level: 36,
        type: 'critical',
        requires: ['a10b-1-potencias', 'a10b-2-radicales', 'a10b-3-racionalizacion'],
        description: 'Unidad imaginaria i, forma a + bi, plano de Argand y operaciones en ℂ.',
        xOffset: 0,
        subcategoryId: 990,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A11: ECUACIONES CUADRÁTICAS
    // ==========================================
    {
        id: 'a11-cuadraticas',
        label: 'Ec. Cuadráticas',
        level: 37,
        type: 'critical',
        requires: ['a10b-4-complejos'],
        description: 'Segundo grado.',
        xOffset: 0,
        subcategoryId: 417,
        behavior: 'container'
    },
    {
        id: 'a11-1-solucion',
        label: 'Resolución',
        level: 38,
        type: 'basic',
        requires: ['a11-cuadraticas'],
        description: 'Fórmula general y factores.',
        xOffset: -45,
        subcategoryId: 430,
        behavior: 'quiz_list'
    },
    {
        id: 'a11-3-frac-cuad',
        label: 'Frac. Cuadráticas',
        level: 38,
        type: 'basic',
        requires: ['a11-cuadraticas'],
        description: 'Ecuaciones fraccionarias con variables en el denominador que se reducen a cuadráticas.',
        xOffset: 45,
        subcategoryId: 497,
        behavior: 'quiz_list'
    },
    {
        id: 'a11-2-problemas',
        label: 'Problemas',
        level: 39,
        type: 'applied',
        requires: ['a11-1-solucion', 'a11-3-frac-cuad'],
        description: 'Problemas - Ec. Cuadráticas.',
        xOffset: 0,
        subcategoryId: 440,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A12: ECUACIONES EXPONENCIALES (NUEVA UNIDAD 1)
    // ==========================================
    {
        id: 'a12-exponenciales-container',
        label: 'Ecuaciones Exponenciales',
        level: 40,
        type: 'critical',
        requires: ['a11-2-problemas'],
        description: 'Resolución de ecuaciones y sistemas con potencias y exponentes.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a12-1-exp-monomicas',
        label: 'Ecuaciones Monómicas',
        level: 41,
        type: 'basic',
        requires: ['a12-exponenciales-container'],
        description: 'Igualación de bases y exponentes.',
        xOffset: -60,
        subcategoryId: 527,
        behavior: 'quiz_list'
    },
    {
        id: 'a12-2-exp-trinómicas',
        label: 'Polinómicas y Trinómicas',
        level: 41,
        type: 'basic',
        requires: ['a12-exponenciales-container'],
        description: 'Factor común y cambio de variable u = a^x.',
        xOffset: 0,
        subcategoryId: 528,
        behavior: 'quiz_list'
    },
    {
        id: 'a12-3-sistemas-exp',
        label: 'Sistemas Exponenciales',
        level: 41,
        type: 'critical',
        requires: ['a12-exponenciales-container'],
        description: 'Sistemas de ecuaciones con potencias.',
        xOffset: 60,
        subcategoryId: 529,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A13: ECUACIONES LOGARÍTMICAS (NUEVA UNIDAD 2)
    // ==========================================
    {
        id: 'a13-logaritmos-container',
        label: 'Ecuaciones Logarítmicas',
        level: 42,
        type: 'critical',
        requires: ['a12-1-exp-monomicas', 'a12-2-exp-trinómicas', 'a12-3-sistemas-exp'],
        description: 'Propiedades, ecuaciones y relación con la función exponencial.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a13-1-prop-log',
        label: 'Propiedades de Logaritmos',
        level: 43,
        type: 'basic',
        requires: ['a13-logaritmos-container'],
        description: 'Compresión, expansión y simplificación.',
        xOffset: -60,
        subcategoryId: 530,
        behavior: 'quiz_list'
    },
    {
        id: 'a13-2-ec-log',
        label: 'Ecuaciones Logarítmicas',
        level: 43,
        type: 'basic',
        requires: ['a13-logaritmos-container'],
        description: 'Igualación de argumentos y dominio real.',
        xOffset: 0,
        subcategoryId: 531,
        behavior: 'quiz_list'
    },
    {
        id: 'a13-3-rel-exp-log',
        label: 'Relación Exponencial-Logarítmica',
        level: 43,
        type: 'critical',
        requires: ['a13-logaritmos-container'],
        description: 'Ecuaciones mixtas y cambio de base.',
        xOffset: 60,
        subcategoryId: 532,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A14: FUNCIONES Y OPTIMIZACIÓN
    // ==========================================
    {
        id: 'a14-funciones',
        label: 'Funciones',
        level: 44,
        type: 'evaluation',
        requires: ['a13-1-prop-log', 'a13-2-ec-log', 'a13-3-rel-exp-log'],
        description: 'Relaciones funcionales.',
        xOffset: 0,
        subcategoryId: 419,
        behavior: 'container'
    },
    {
        id: 'a14-2-concepto',
        label: 'Resúmen de Funciones',
        level: 45,
        type: 'critical',
        requires: ['a14-funciones'],
        description: 'Dominio y rango.',
        xOffset: -60,
        subcategoryId: 498,
        behavior: 'quiz_list'
    },
    {
        id: 'a14-1-lineal',
        label: 'Función Lineal',
        level: 45,
        type: 'basic',
        requires: ['a14-funciones'],
        description: 'y = mx + b',
        xOffset: 0,
        subcategoryId: 420,
        behavior: 'quiz_list'
    },
    {
        id: 'a14-3-cuadratica',
        label: 'Función Cuadrática',
        level: 45,
        type: 'critical',
        requires: ['a14-funciones'],
        description: 'Vértice, eje de simetría y análisis de la parábola.',
        xOffset: 60,
        subcategoryId: 541,
        behavior: 'quiz_list'
    },
    {
        id: 'a14-4-inversa',
        label: 'Función Inversa',
        level: 46,
        type: 'applied',
        requires: ['a14-2-concepto'],
        description: 'Biyección, simetría respecto a y = x y despeje de f⁻¹(x).',
        xOffset: -60,
        subcategoryId: 542,
        behavior: 'quiz_list'
    },
    {
        id: 'a14-6-exp-log-grafica',
        label: 'Exp. y Logarítmicas',
        level: 46,
        type: 'applied',
        requires: ['a14-2-concepto', 'a14-1-lineal'],
        description: 'Análisis gráfico de crecimiento, decaimiento y asíntotas.',
        xOffset: 0,
        subcategoryId: 993,
        behavior: 'quiz_list'
    },
    {
        id: 'a14-5-optimizacion-cuad',
        label: 'Optimización Cuadrática',
        level: 46,
        type: 'applied',
        requires: ['a14-3-cuadratica'],
        description: 'Máximos y mínimos en la parábola aplicados a problemas reales.',
        xOffset: 60,
        subcategoryId: 992,
        behavior: 'quiz_list'
    },

    // ==========================================
    // NIVEL A14B: SUCESIONES, SERIES Y FINANZAS
    // ==========================================
    {
        id: 'a14b-sucesiones-finanzas',
        label: 'Sucesiones, Series y Finanzas',
        level: 47,
        type: 'critical',
        requires: ['a14-4-inversa', 'a14-6-exp-log-grafica', 'a14-5-optimizacion-cuad'],
        description: 'Sucesiones generales y recursivas, progresiones, sumatorias, sumas telescópicas y matemática financiera.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'a14b-0-sucesiones-gen',
        label: 'Sucesiones y Recursivas',
        level: 48,
        type: 'basic',
        requires: ['a14b-sucesiones-finanzas'],
        description: 'Término general aₙ no lineal/alternante, fórmulas recursivas (Fibonacci) y gráficas discretas.',
        xOffset: -60,
        subcategoryId: 994,
        behavior: 'quiz_list'
    },
    {
        id: 'a14b-1-sucesiones',
        label: 'Progresiones PA y PG',
        level: 48,
        type: 'critical',
        requires: ['a14b-sucesiones-finanzas'],
        description: 'Progresiones aritméticas y geométricas, interpolación de medios, sumas finitas y serie geométrica infinita.',
        xOffset: 0,
        subcategoryId: 543,
        additionalQuizzes: [384, 385, 386, 387, 388, 389],
        behavior: 'quiz_list'
    },
    {
        id: 'a14b-3-sigma-telescopicas',
        label: 'Sumatorias y Telescópicas',
        level: 48,
        type: 'applied',
        requires: ['a14b-sucesiones-finanzas'],
        description: 'Notación sigma, propiedades algebraicas, sumas parciales Sₙ y propiedad telescópica.',
        xOffset: 60,
        subcategoryId: 995,
        additionalQuizzes: [861, 862],
        behavior: 'quiz_list'
    },
    {
        id: 'a14b-2-finanzas',
        label: 'Variación y Finanzas',
        level: 49,
        type: 'applied',
        requires: ['a14b-0-sucesiones-gen', 'a14b-1-sucesiones', 'a14b-3-sigma-telescopicas'],
        description: 'Variación proporcional y matemática financiera con logaritmos y progresiones.',
        xOffset: 0,
        subcategoryId: 536,
        behavior: 'quiz_list'
    },
    {
        id: 'a15-mastery',
        label: 'Maestría en Álgebra',
        level: 50,
        type: 'evaluation',
        requires: [],
        description: 'El desafío definitivo de todo el módulo.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
