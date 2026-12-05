import { ArithmeticNode } from './arithmetic-map-data';

export const grade6StatisticsNodes: ArithmeticNode[] = [
    // ==========================================
    // UNIDAD 1: VARIABLES, MUESTREO, TALLO Y HOJAS Y CONTINGENCIA
    // ==========================================
    {
        id: 'g6-stat-u1-variables-recoleccion-tablas',
        label: 'Variables, Muestreo, Tallo y Hojas y Contingencia',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Inicio formal de la secundaria: taxonomía rigurosa de variables, censos vs. muestreo, diagramas de tallo y hojas y tablas bivariadas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g6-stat-taxonomia-variables-estadisticas',
        label: 'Taxonomía Rigurosa de Variables: Nominal, Ordinal, Discreta y Continua',
        level: 1,
        type: 'basic',
        requires: ['g6-stat-u1-variables-recoleccion-tablas'],
        description: 'Clasifica variables estadísticas en cualitativas nominales, cualitativas ordinales, cuantitativas discretas y cuantitativas continuas.',
        xOffset: -28,
        behavior: 'quiz_list',
        subcategoryId: 883,
        additionalQuizzes: [1408]
    },
    {
        id: 'g6-stat-censo-vs-muestreo-sesgos',
        label: 'Censos Poblacionales vs. Muestreo Aleatorio, Sesgos y Preguntas Neutrales',
        level: 1,
        type: 'basic',
        requires: ['g6-stat-u1-variables-recoleccion-tablas'],
        description: 'Diferencia censos de muestreos, parámetros poblacionales de estadísticos muestrales y detecta preguntas sesgadas.',
        xOffset: 28,
        behavior: 'quiz_list',
        subcategoryId: 884,
        additionalQuizzes: [1409]
    },
    {
        id: 'g6-stat-diagramas-tallo-hojas',
        label: 'Diagramas de Tallo y Hojas (Simple y Comparativo Espalda con Espalda)',
        level: 2,
        type: 'applied',
        requires: ['g6-stat-taxonomia-variables-estadisticas', 'g6-stat-censo-vs-muestreo-sesgos'],
        description: 'Construye e interpreta diagramas de tallo y hojas simples y espalda con espalda para hallar mediana, rango y comparar grupos.',
        xOffset: -28,
        behavior: 'quiz_list',
        subcategoryId: 885,
        additionalQuizzes: [1410]
    },
    {
        id: 'g6-stat-tablas-contingencia-condicionadas',
        label: 'Tablas de Contingencia (Doble Entrada) y Frecuencias Condicionadas',
        level: 2,
        type: 'applied',
        requires: ['g6-stat-taxonomia-variables-estadisticas', 'g6-stat-censo-vs-muestreo-sesgos'],
        description: 'Analiza tablas cruzadas bivariadas, completa frecuencias marginales faltantes y calcula porcentajes condicionados por fila o columna.',
        xOffset: 28,
        behavior: 'quiz_list',
        subcategoryId: 886,
        additionalQuizzes: [1411]
    },

    // ==========================================
    // UNIDAD 2: VISUALIZACIÓN CRÍTICA, OUTLIERS Y ELECCIÓN DE MEDIDAS
    // ==========================================
    {
        id: 'g6-stat-u2-visualizacion-outliers-critica',
        label: 'Visualización Crítica, Outliers y Elección de Medidas',
        level: 3,
        type: 'basic',
        requires: ['g6-stat-diagramas-tallo-hojas', 'g6-stat-tablas-contingencia-condicionadas'],
        description: 'Análisis morfológico con gráficos de puntos, impacto de valores atípicos, elección científica de MTC y detección de distorsiones.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g6-stat-graficos-puntos-dot-plots',
        label: 'Gráficos de Puntos (Dot Plots), Cúmulos, Brechas y Simetría',
        level: 4,
        type: 'basic',
        requires: ['g6-stat-u2-visualizacion-outliers-critica'],
        description: 'Analiza la forma de distribuciones mediante gráficos de puntos identificando cúmulos, brechas, picos, simetría y valores aislados.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 887,
        additionalQuizzes: [1412]
    },
    {
        id: 'g6-stat-efecto-outliers-media-mediana',
        label: 'Efecto de Valores Atípicos (Outliers) en la Media, Mediana y Moda',
        level: 4,
        type: 'basic',
        requires: ['g6-stat-u2-visualizacion-outliers-critica'],
        description: 'Evalúa cuantitativamente cómo un valor extremo distorsiona la media aritmética mientras la mediana y la moda permanecen estables.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 888,
        additionalQuizzes: [1413]
    },
    {
        id: 'g6-stat-eleccion-medida-representativa',
        label: 'Elección Científica de la Medida Representativa (Media, Mediana o Moda)',
        level: 5,
        type: 'applied',
        requires: ['g6-stat-graficos-puntos-dot-plots', 'g6-stat-efecto-outliers-media-mediana'],
        description: 'Decide rigurosamente qué medida representa mejor cada contexto según simetría, outliers y tipo de variable.',
        xOffset: -35,
        behavior: 'quiz_list',
        subcategoryId: 889,
        additionalQuizzes: [1414]
    },
    {
        id: 'g6-stat-auditoria-graficos-pictogramas-2d',
        label: 'Auditoría Crítica de Gráficos: Pictogramas 2D/3D y Escalas Manipuladas',
        level: 5,
        type: 'applied',
        requires: ['g6-stat-graficos-puntos-dot-plots', 'g6-stat-efecto-outliers-media-mediana'],
        description: 'Identifica y cuantifica distorsiones en prensa: ampliación bidimensional de área en pictogramas, ejes temporales irregulares y escalas truncadas.',
        xOffset: 35,
        behavior: 'quiz_list',
        subcategoryId: 890,
        additionalQuizzes: [1415]
    },

    // ==========================================
    // UNIDAD 3: TENDENCIA CENTRAL ALGEBRAICA, PESOS Y MAD
    // ==========================================
    {
        id: 'g6-stat-u3-tendencia-central-algebraica-mad',
        label: 'Tendencia Central Algebraica, Pesos y Desviación Media (MAD)',
        level: 6,
        type: 'basic',
        requires: ['g6-stat-eleccion-medida-representativa', 'g6-stat-auditoria-graficos-pictogramas-2d'],
        description: 'Mediana y moda directa desde Fᵢ, media ponderada por porcentajes/créditos, ecuaciones inversas y Desviación Media Absoluta.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g6-stat-mediana-moda-tablas-frecuencia',
        label: 'Mediana y Moda Directamente desde Tablas de Frecuencia (Criterio n/2 en Fᵢ)',
        level: 7,
        type: 'basic',
        requires: ['g6-stat-u3-tendencia-central-algebraica-mad'],
        description: 'Determina la moda y halla la posición exacta de la mediana en tablas no agrupadas usando la columna de frecuencia acumulada Fᵢ.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 891,
        additionalQuizzes: [1416]
    },
    {
        id: 'g6-stat-media-ponderada-pesos-creditos',
        label: 'Media Ponderada con Pesos Porcentuales y Créditos',
        level: 7,
        type: 'basic',
        requires: ['g6-stat-u3-tendencia-central-algebraica-mad'],
        description: 'Calcula promedios ponderados cuando las evaluaciones o materias poseen distinto peso porcentual o número de créditos.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 892,
        additionalQuizzes: [1417]
    },
    {
        id: 'g6-stat-problemas-inversos-promedio',
        label: 'Problemas Inversos de Promedio: Ecuación para Hallar el Dato Faltante',
        level: 8,
        type: 'applied',
        requires: ['g6-stat-mediana-moda-tablas-frecuencia', 'g6-stat-media-ponderada-pesos-creditos'],
        description: 'Plantea y resuelve ecuaciones de primer grado a partir de la media deseada para determinar un dato faltante o analizar su factibilidad.',
        xOffset: -35,
        behavior: 'quiz_list',
        subcategoryId: 893,
        additionalQuizzes: [1418]
    },
    {
        id: 'g6-stat-desviacion-media-absoluta-mad',
        label: 'Introducción a la Desviación Media Absoluta (MAD)',
        level: 8,
        type: 'applied',
        requires: ['g6-stat-mediana-moda-tablas-frecuencia', 'g6-stat-media-ponderada-pesos-creditos'],
        description: 'Mide la dispersión promedio de un conjunto de datos respecto a su media mediante desviaciones absolutas |xᵢ - x̄|.',
        xOffset: 35,
        behavior: 'quiz_list',
        subcategoryId: 894,
        additionalQuizzes: [1419]
    },

    // ==========================================
    // UNIDAD 4: PROBABILIDAD FORMAL, GRANDES NÚMEROS Y COMPATIBILIDAD
    // ==========================================
    {
        id: 'g6-stat-u4-probabilidad-formal-grandes-numeros',
        label: 'Probabilidad Formal, Grandes Números y Sucesos Compatibles',
        level: 9,
        type: 'basic',
        requires: ['g6-stat-problemas-inversos-promedio', 'g6-stat-desviacion-media-absoluta-mad'],
        description: 'Notación de conjuntos S, A y Aᶜ, Ley de los Grandes Números vs. falacia del jugador y detección de la intersección A ∩ B.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g6-stat-notacion-formal-conjuntos-laplace',
        label: 'Notación Formal de Conjuntos en Probabilidad: S, A, Aᶜ y Laplace',
        level: 10,
        type: 'basic',
        requires: ['g6-stat-u4-probabilidad-formal-grandes-numeros'],
        description: 'Expresa experimentos aleatorios con notación formal de conjuntos: espacio muestral S, cardinalidad n(S), suceso A y complemento Aᶜ.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 895,
        additionalQuizzes: [1420]
    },
    {
        id: 'g6-stat-ley-grandes-numeros-falacia',
        label: 'Ley de los Grandes Números y Falacia del Jugador',
        level: 10,
        type: 'basic',
        requires: ['g6-stat-u4-probabilidad-formal-grandes-numeros'],
        description: 'Comprende la convergencia de la frecuencia relativa hacia la probabilidad teórica en muestras grandes y refuta la falacia del jugador.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 896,
        additionalQuizzes: [1421]
    },
    {
        id: 'g6-stat-sucesos-compatibles-incompatibles',
        label: 'Sucesos Compatibles vs. Incompatibles: Detectando A ∩ B',
        level: 11,
        type: 'applied',
        requires: ['g6-stat-notacion-formal-conjuntos-laplace', 'g6-stat-ley-grandes-numeros-falacia'],
        description: 'Distingue sucesos compatibles de mutuamente excluyentes mediante diagramas de Venn y evita la doble suma al calcular P(A ∪ B).',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 897,
        additionalQuizzes: [1422]
    },

    // ==========================================
    // UNIDAD 5: FACTORIAL (n!), PERMUTACIONES Y ÁRBOLES SIN REPOSICIÓN
    // ==========================================
    {
        id: 'g6-stat-u5-factorial-permutaciones-dependientes',
        label: 'El Factorial (n!), Permutaciones y Árboles Sin Reposición',
        level: 12,
        type: 'advanced',
        requires: ['g6-stat-sucesos-compatibles-incompatibles'],
        description: 'Operador factorial n!, permutaciones lineales Pₙ = n! con anagramas y probabilidad compuesta dependiente sin reposición.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g6-stat-operador-factorial-simplificacion',
        label: 'El Operador Factorial (n!), Propiedad 0! = 1 y Simplificación',
        level: 13,
        type: 'basic',
        requires: ['g6-stat-u5-factorial-permutaciones-dependientes'],
        description: 'Evalúa factoriales de enteros positivos, aplica la convención 0! = 1 y simplifica cocientes algebraicos como n! / (n - 2)!.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 898,
        additionalQuizzes: [1423]
    },
    {
        id: 'g6-stat-permutaciones-lineales-anagramas',
        label: 'Permutaciones Lineales (Pₙ = n!) y Anagramas Sin Repetición',
        level: 13,
        type: 'basic',
        requires: ['g6-stat-u5-factorial-permutaciones-dependientes'],
        description: 'Calcula ordenamientos lineales completos de n elementos distintos mediante Pₙ = n!, incluyendo anagramas y elementos con posición fija.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 899,
        additionalQuizzes: [1424]
    },
    {
        id: 'g6-stat-arboles-sin-reposicion-dependientes',
        label: 'Diagramas de Árbol Sin Reposición (Eventos Dependientes Iniciales)',
        level: 14,
        type: 'advanced',
        requires: ['g6-stat-operador-factorial-simplificacion', 'g6-stat-permutaciones-lineales-anagramas'],
        description: 'Calcula probabilidades compuestas en extracciones consecutivas sin reposición actualizando el numerador y el denominador en la segunda etapa.',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 900,
        additionalQuizzes: [1425]
    }
];
