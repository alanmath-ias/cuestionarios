import { ArithmeticNode } from './arithmetic-map-data';

export const grade5StatisticsNodes: ArithmeticNode[] = [
    // ==========================================
    // UNIDAD 1: MUESTREO, FRECUENCIAS ACUMULADAS E INTERVALOS
    // ==========================================
    {
        id: 'g5-stat-u1-muestreo-acumuladas-intervalos',
        label: 'Muestreo, Frecuencias Acumuladas e Intervalos',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Planificación estadística sin sesgos, cálculo de frecuencias acumuladas (F, H, %acum) y agrupación de datos en intervalos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g5-stat-muestreo-aleatorio-sesgos',
        label: 'Muestreo Aleatorio Simple y Detección de Sesgos en la Muestra',
        level: 1,
        type: 'basic',
        requires: ['g5-stat-u1-muestreo-acumuladas-intervalos'],
        description: 'Comprende la representatividad de la muestra y evita sesgos de selección en encuestas escolares.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 865,
        additionalQuizzes: [1390]
    },
    {
        id: 'g5-stat-frecuencia-absoluta-acumulada',
        label: 'Frecuencia Absoluta Acumulada (F) en Tablas de Datos',
        level: 1,
        type: 'basic',
        requires: ['g5-stat-u1-muestreo-acumuladas-intervalos'],
        description: 'Calcula e interpreta la acumulación sucesiva de datos para responder cuántos valores son menores o iguales.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 866,
        additionalQuizzes: [1391]
    },
    {
        id: 'g5-stat-frecuencia-relativa-porcentual-acumulada',
        label: 'Frecuencia Relativa Acumulada (H) y Porcentual Acumulada (%acum)',
        level: 2,
        type: 'applied',
        requires: ['g5-stat-muestreo-aleatorio-sesgos', 'g5-stat-frecuencia-absoluta-acumulada'],
        description: 'Construye proporciones acumuladas hasta alcanzar el total de 1.00 o el 100% en tablas estadísticas.',
        xOffset: -35,
        behavior: 'quiz_list',
        subcategoryId: 867,
        additionalQuizzes: [1392]
    },
    {
        id: 'g5-stat-agrupacion-intervalos-marcas',
        label: 'Agrupación de Datos en Intervalos y Marcas de Clase',
        level: 2,
        type: 'applied',
        requires: ['g5-stat-muestreo-aleatorio-sesgos', 'g5-stat-frecuencia-absoluta-acumulada'],
        description: 'Organiza datos continuos en clases de igual amplitud y calcula su punto medio o marca de clase.',
        xOffset: 35,
        behavior: 'quiz_list',
        subcategoryId: 868,
        additionalQuizzes: [1393]
    },

    // ==========================================
    // UNIDAD 2: VISUALIZACIÓN AVANZADA Y LECTURA CRÍTICA
    // ==========================================
    {
        id: 'g5-stat-u2-visualizacion-critica',
        label: 'Visualización Avanzada y Lectura Crítica de Gráficos',
        level: 3,
        type: 'basic',
        requires: ['g5-stat-frecuencia-relativa-porcentual-acumulada', 'g5-stat-agrupacion-intervalos-marcas'],
        description: 'Construcción e interpretación de histogramas, polígonos de frecuencia, líneas múltiples, sectores circulares y escalas engañosas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g5-stat-histogramas-vs-barras',
        label: 'Histogramas de Frecuencia vs. Gráficos de Barras',
        level: 4,
        type: 'basic',
        requires: ['g5-stat-u2-visualizacion-critica'],
        description: 'Diferencia gráficos de barras separadas de histogramas de columnas contiguas para variables continuas.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 869,
        additionalQuizzes: [1394]
    },
    {
        id: 'g5-stat-poligonos-frecuencia',
        label: 'Polígonos de Frecuencia y Análisis de Siluetas',
        level: 4,
        type: 'basic',
        requires: ['g5-stat-u2-visualizacion-critica'],
        description: 'Une marcas de clase superiores para visualizar la silueta de distribución y comparar poblaciones.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 870,
        additionalQuizzes: [1395]
    },
    {
        id: 'g5-stat-graficos-lineas-multiples',
        label: 'Gráficos de Líneas Múltiples (Comparación Temporal)',
        level: 5,
        type: 'applied',
        requires: ['g5-stat-histogramas-vs-barras', 'g5-stat-poligonos-frecuencia'],
        description: 'Interpreta tendencias comparadas de dos o más series cronológicas e identifica puntos de cruce.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 871,
        additionalQuizzes: [1396]
    },
    {
        id: 'g5-stat-construccion-graficos-circulares',
        label: 'Construcción de Gráficos Circulares y Cálculo de Ángulos (360°)',
        level: 5,
        type: 'applied',
        requires: ['g5-stat-histogramas-vs-barras', 'g5-stat-poligonos-frecuencia'],
        description: 'Calcula el ángulo sexagesimal central con la regla α = h × 360° y usa el transportador escolar.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 872,
        additionalQuizzes: [1397]
    },
    {
        id: 'g5-stat-graficos-enganosos-escalas',
        label: 'Análisis Crítico de Gráficos Engañosos y Escalas Truncadas',
        level: 6,
        type: 'applied',
        requires: ['g5-stat-graficos-lineas-multiples', 'g5-stat-construccion-graficos-circulares'],
        description: 'Identifica ejes que no parten de cero y manipulaciones visuales para desarrollar pensamiento crítico.',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 873,
        additionalQuizzes: [1398]
    },

    // ==========================================
    // UNIDAD 3: MEDIDAS PONDERADAS, MEDIANA PAR Y VARIABILIDAD
    // ==========================================
    {
        id: 'g5-stat-u3-resumen-variabilidad',
        label: 'Medidas Ponderadas, Mediana Par y Variabilidad',
        level: 7,
        type: 'basic',
        requires: ['g5-stat-graficos-enganosos-escalas'],
        description: 'Media ponderada en tablas, mediana para conjuntos pares y análisis de homogeneidad mediante el rango.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g5-stat-media-aritmetica-ponderada',
        label: 'Media Aritmética Ponderada a partir de Tablas de Frecuencia',
        level: 8,
        type: 'basic',
        requires: ['g5-stat-u3-resumen-variabilidad'],
        description: 'Calcula promedios multiplicando cada dato por su frecuencia absoluta y dividiendo entre el total n.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 874,
        additionalQuizzes: [1399]
    },
    {
        id: 'g5-stat-mediana-cantidad-par',
        label: 'Cálculo de la Mediana con Cantidad Par de Datos',
        level: 8,
        type: 'basic',
        requires: ['g5-stat-u3-resumen-variabilidad'],
        description: 'Promedia los dos valores centrales contiguos en conjuntos ordenados con número par de elementos.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 875,
        additionalQuizzes: [1400]
    },
    {
        id: 'g5-stat-rango-variabilidad-homogeneidad',
        label: 'El Rango y la Variabilidad: Conjuntos Homogéneos vs. Dispersos',
        level: 9,
        type: 'applied',
        requires: ['g5-stat-media-aritmetica-ponderada', 'g5-stat-mediana-cantidad-par'],
        description: 'Compara la dispersión y consistencia de grupos con idéntico promedio mediante el rango de datos.',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 876,
        additionalQuizzes: [1401]
    },

    // ==========================================
    // UNIDAD 4: PROBABILIDAD COMPUESTA, REGLAS Y ÁRBOLES
    // ==========================================
    {
        id: 'g5-stat-u4-probabilidad-reglas-arbol',
        label: 'Probabilidad Compuesta, Reglas y Diagramas de Árbol',
        level: 10,
        type: 'basic',
        requires: ['g5-stat-rango-variabilidad-homogeneidad'],
        description: 'Espacios muestrales compuestos, regla de la suma en sucesos excluyentes, suceso contrario y regla del producto en árboles.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g5-stat-espacio-muestral-compuesto',
        label: 'Espacio Muestral Compuesto: Experimentos de Dos Etapas',
        level: 11,
        type: 'basic',
        requires: ['g5-stat-u4-probabilidad-reglas-arbol'],
        description: 'Determina todos los pares ordenados posibles al combinar dos experimentos aleatorios sucesivos.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 877,
        additionalQuizzes: [1402]
    },
    {
        id: 'g5-stat-regla-suma-excluyentes',
        label: 'Regla de la Suma: Probabilidad de Sucesos Mutuamente Excluyentes',
        level: 11,
        type: 'basic',
        requires: ['g5-stat-u4-probabilidad-reglas-arbol'],
        description: 'Calcula la probabilidad de la unión de eventos disyuntos que no pueden ocurrir simultáneamente.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 878,
        additionalQuizzes: [1403]
    },
    {
        id: 'g5-stat-sucesos-complementarios',
        label: 'Sucesos Complementarios o Contrarios: P(No A) = 1 - P(A)',
        level: 12,
        type: 'applied',
        requires: ['g5-stat-espacio-muestral-compuesto', 'g5-stat-regla-suma-excluyentes'],
        description: 'Aplica la propiedad del suceso contrario para resolver problemas de probabilidad de forma simplificada.',
        xOffset: -35,
        behavior: 'quiz_list',
        subcategoryId: 879,
        additionalQuizzes: [1404]
    },
    {
        id: 'g5-stat-arbol-probabilidades-fraccionarias',
        label: 'Diagramas de Árbol con Probabilidades Fraccionarias en las Ramas',
        level: 12,
        type: 'applied',
        requires: ['g5-stat-espacio-muestral-compuesto', 'g5-stat-regla-suma-excluyentes'],
        description: 'Multiplica fracciones a lo largo de las ramas del árbol para hallar probabilidades compuestas independientes.',
        xOffset: 35,
        behavior: 'quiz_list',
        subcategoryId: 880,
        additionalQuizzes: [1405]
    },

    // ==========================================
    // UNIDAD 5: PRINCIPIOS DE CONTEO: PERMUTACIONES Y COMBINACIONES
    // ==========================================
    {
        id: 'g5-stat-u5-conteo-permutaciones-combinaciones',
        label: 'Principios de Conteo: Permutaciones y Combinaciones',
        level: 13,
        type: 'advanced',
        requires: ['g5-stat-sucesos-complementarios', 'g5-stat-arbol-probabilidades-fraccionarias'],
        description: 'Distinción fundamental entre ordenar elementos (permutaciones) y seleccionar grupos sin orden (combinaciones).',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g5-stat-permutaciones-simples',
        label: 'Principios de Conteo: Permutaciones Simples (El Orden Sí Importa)',
        level: 14,
        type: 'applied',
        requires: ['g5-stat-u5-conteo-permutaciones-combinaciones'],
        description: 'Calcula de cuántas maneras se pueden ordenar elementos en fila o asignar posiciones jerárquicas.',
        xOffset: -40,
        behavior: 'quiz_list',
        subcategoryId: 881,
        additionalQuizzes: [1406]
    },
    {
        id: 'g5-stat-combinaciones-elementales',
        label: 'Principios de Conteo: Combinaciones Elementales (El Orden No Importa)',
        level: 14,
        type: 'advanced',
        requires: ['g5-stat-u5-conteo-permutaciones-combinaciones'],
        description: 'Cuenta selecciones y grupos donde cambiar el orden no produce un resultado diferente (equipos, ensaladas).',
        xOffset: 40,
        behavior: 'quiz_list',
        subcategoryId: 882,
        additionalQuizzes: [1407]
    }
];
