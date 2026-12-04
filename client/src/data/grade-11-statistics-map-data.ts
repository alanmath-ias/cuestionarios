import { ArithmeticNode } from './arithmetic-map-data';

export const grade11StatisticsNodes: ArithmeticNode[] = [
    // ==========================================
    // UNIDAD 1: LA DISTRIBUCIÓN NORMAL Y ESTANDARIZACIÓN CON Z
    // ==========================================
    {
        id: 'g11-stat-u1-distribucion-normal-z',
        label: 'La Distribución Normal y Estandarización con Z',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'La reina de las distribuciones continuas: propiedades de la campana de Gauss, regla empírica 68-95-99.7, tipificación Z, lectura directa de áreas y percentiles inversos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-campana-gauss-regla-empirica',
        label: 'Propiedades de la Curva Normal y Regla 68-95-99.7',
        level: 1,
        type: 'basic',
        requires: ['g11-stat-u1-distribucion-normal-z'],
        description: 'Simetría perfecta alrededor de μ: el 68% de los datos cae en [μ±σ], el 95% en [μ±2σ] y el 99.7% en [μ±3σ]. Puntos de inflexión en μ±σ.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 967,
        additionalQuizzes: [1492]
    },
    {
        id: 'g11-stat-tipificacion-puntuaciones-z',
        label: 'Estandarización y Puntuaciones Z: Z = (X - μ) / σ',
        level: 1,
        type: 'basic',
        requires: ['g11-stat-u1-distribucion-normal-z'],
        description: 'Transformación a la normal estándar N(0, 1): Z indica a cuántas desviaciones estándar por encima o por debajo de la media se ubica un dato para comparar escalas distintas.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 968,
        additionalQuizzes: [1493]
    },
    {
        id: 'g11-stat-lectura-tablas-normal-calculo-areas',
        label: 'Cálculo de Probabilidades en la Normal con Tablas Z',
        level: 2,
        type: 'applied',
        requires: ['g11-stat-campana-gauss-regla-empirica', 'g11-stat-tipificacion-puntuaciones-z'],
        description: 'Calcula probabilidades acumuladas P(X < a), colas derechas P(X > b) y áreas centrales P(a ≤ X ≤ b) usando simetría y tabla estándar N(0, 1).',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 969,
        additionalQuizzes: [1494]
    },
    {
        id: 'g11-stat-problema-inverso-normal-percentiles',
        label: 'Problema Inverso en la Normal: Percentiles y Valores Críticos',
        level: 2,
        type: 'applied',
        requires: ['g11-stat-campana-gauss-regla-empirica', 'g11-stat-tipificacion-puntuaciones-z'],
        description: 'Dada una probabilidad objetivo o umbral de admisión (ej. top 10% o percentil 90), identifica z* en la tabla y despeja el valor real X = μ + z*·σ.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 970,
        additionalQuizzes: [1495]
    },

    // ==========================================
    // UNIDAD 2: ANÁLISIS BIVARIADO Y CORRELACIÓN DE PEARSON
    // ==========================================
    {
        id: 'g11-stat-u2-analisis-bivariado-correlacion',
        label: 'Análisis Bivariado y Correlación de Pearson',
        level: 3,
        type: 'basic',
        requires: ['g11-stat-lectura-tablas-normal-calculo-areas', 'g11-stat-problema-inverso-normal-percentiles'],
        description: 'Estudio de la relación conjunta entre dos variables cuantitativas: diagramas de dispersión, fuerza de asociación lineal y análisis crítico de causalidad.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-diagramas-dispersion-nube-puntos',
        label: 'Diagramas de Dispersión y Patrones de Asociación',
        level: 4,
        type: 'basic',
        requires: ['g11-stat-u2-analisis-bivariado-correlacion'],
        description: 'Gráfico bidimensional en el plano cartesiano: distingue asociaciones lineales positivas, negativas, nulas, relaciones no lineales (curvas) y puntos atípicos.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 971,
        additionalQuizzes: [1496]
    },
    {
        id: 'g11-stat-coeficiente-correlacion-pearson-r',
        label: 'Coeficiente de Correlación Lineal de Pearson (r)',
        level: 4,
        type: 'basic',
        requires: ['g11-stat-u2-analisis-bivariado-correlacion'],
        description: 'Propiedades del índice r (-1 ≤ r ≤ +1): interpretación de fuerza y dirección, invariancia frente a cambios de escala e inadecuación ante relaciones curvas.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 972,
        additionalQuizzes: [1497]
    },
    {
        id: 'g11-stat-correlacion-no-implica-causalidad',
        label: 'Principio Crítico: Correlación NO Implica Causalidad',
        level: 5,
        type: 'applied',
        requires: ['g11-stat-diagramas-dispersion-nube-puntos', 'g11-stat-coeficiente-correlacion-pearson-r'],
        description: 'Pensamiento crítico científico: identifica variables confusoras, correlaciones espurias (coincidencias temporales) y causalidad inversa.',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 973,
        additionalQuizzes: [1498]
    },

    // ==========================================
    // UNIDAD 3: REGRESIÓN LINEAL SIMPLE, RESIDUOS Y PREDICCIÓN
    // ==========================================
    {
        id: 'g11-stat-u3-regresion-lineal-prediccion',
        label: 'Regresión Lineal Simple, Residuos y Predicción',
        level: 6,
        type: 'basic',
        requires: ['g11-stat-correlacion-no-implica-causalidad'],
        description: 'Modelación predictiva mediante mínimos cuadrados ordinarios: interpretación de pendiente e intercepto, diagnóstico de residuos, bondad de ajuste R² y límites predictivos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-recta-minimos-cuadrados-ajuste',
        label: 'La Recta de Regresión: ŷ = mx + b e Interpretación de m y b',
        level: 7,
        type: 'basic',
        requires: ['g11-stat-u3-regresion-lineal-prediccion'],
        description: 'Criterio de mínimos cuadrados ∑(yᵢ - ŷᵢ)², paso obligado por (x̄, ȳ) y significado práctico de la pendiente marginal m y el intercepto b.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 974,
        additionalQuizzes: [1499]
    },
    {
        id: 'g11-stat-residuos-puntos-influyentes',
        label: 'Análisis de Residuos (eᵢ = yᵢ - ŷᵢ) y Puntos Influyentes',
        level: 7,
        type: 'basic',
        requires: ['g11-stat-u3-regresion-lineal-prediccion'],
        description: 'Evalúa errores de predicción individuales (sobreestimación vs. subestimación), gráficos de residuos para validar linealidad y efecto palanca de datos extremos.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 975,
        additionalQuizzes: [1500]
    },
    {
        id: 'g11-stat-coeficiente-determinacion-r2',
        label: 'Coeficiente de Determinación (R² = r²) y Bondad de Ajuste',
        level: 8,
        type: 'applied',
        requires: ['g11-stat-recta-minimos-cuadrados-ajuste', 'g11-stat-residuos-puntos-influyentes'],
        description: 'Proporción de la variabilidad de la respuesta Y explicada por el modelo lineal en función de X frente a la variabilidad residual no explicada.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 976,
        additionalQuizzes: [1501]
    },
    {
        id: 'g11-stat-predicciones-interpolacion-extrapolacion',
        label: 'Predicciones con el Modelo: Interpolación vs. Extrapolación',
        level: 8,
        type: 'applied',
        requires: ['g11-stat-recta-minimos-cuadrados-ajuste', 'g11-stat-residuos-puntos-influyentes'],
        description: 'Realiza estimaciones confiables dentro del dominio observado (interpolación) y reconoce los riesgos de extrapolar lejos de los datos registrados.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 977,
        additionalQuizzes: [1502]
    },

    // ==========================================
    // UNIDAD 4: DISEÑO DE ESTUDIOS, MUESTREO Y SESGOS
    // ==========================================
    {
        id: 'g11-stat-u4-muestreo-sesgos-experimentos',
        label: 'Diseño de Estudios, Muestreo y Sesgos',
        level: 9,
        type: 'basic',
        requires: ['g11-stat-coeficiente-determinacion-r2', 'g11-stat-predicciones-interpolacion-extrapolacion'],
        description: 'Arquitectura de la recolección científica de datos: parámetros vs. estadísticos, técnicas de muestreo probabilístico, control de sesgos y experimentos controlados.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-parametros-poblacion-vs-estadisticos',
        label: 'Parámetros Poblacionales (μ, σ, p) vs. Estadísticos (x̄, s, p̂)',
        level: 10,
        type: 'basic',
        requires: ['g11-stat-u4-muestreo-sesgos-experimentos'],
        description: 'Distingue con rigor entre constantes fijas de la población completa (parámetros) y cantidades aleatorias calculadas sobre una muestra (estadísticos).',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 978,
        additionalQuizzes: [1503]
    },
    {
        id: 'g11-stat-tecnicas-muestreo-probabilistico',
        label: 'Técnicas de Muestreo: MAS, Sistemático, Estratificado y Conglomerados',
        level: 10,
        type: 'basic',
        requires: ['g11-stat-u4-muestreo-sesgos-experimentos'],
        description: 'Selecciona el diseño muestral adecuado: Aleatorio Simple (MAS), Sistemático cada k elementos, Estratificado por subgrupos y por Conglomerados.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 979,
        additionalQuizzes: [1504]
    },
    {
        id: 'g11-stat-sesgos-muestreo-representatividad',
        label: 'Sesgos de Muestreo: Selección, No Respuesta y Superviviente',
        level: 11,
        type: 'applied',
        requires: ['g11-stat-parametros-poblacion-vs-estadisticos', 'g11-stat-tecnicas-muestreo-probabilistico'],
        description: 'Detecta fallos graves en encuestas por conveniencia, autoselección en redes sociales, falta de respuesta y sesgo del superviviente.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 980,
        additionalQuizzes: [1505]
    },
    {
        id: 'g11-stat-experimentos-vs-estudios-observacionales',
        label: 'Estudios Observacionales vs. Experimentos Controlados',
        level: 11,
        type: 'applied',
        requires: ['g11-stat-parametros-poblacion-vs-estadisticos', 'g11-stat-tecnicas-muestreo-probabilistico'],
        description: 'Comprende cómo la asignación aleatoria, el grupo control, el placebo y el doble ciego aíslan variables confusoras para establecer relaciones causales.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 981,
        additionalQuizzes: [1506]
    },

    // ==========================================
    // UNIDAD 5: INFERENCIA ESTADÍSTICA: TLC, INTERVALOS Y CONTRASTE DE HIPÓTESIS
    // ==========================================
    {
        id: 'g11-stat-u5-inferencia-intervalos-hipotesis',
        label: 'Inferencia Estadística: TLC, Intervalos y Contraste de Hipótesis',
        level: 12,
        type: 'basic',
        requires: ['g11-stat-sesgos-muestreo-representatividad', 'g11-stat-experimentos-vs-estudios-observacionales'],
        description: 'El corazón de la inferencia moderna: Teorema del Límite Central, intervalos de confianza para medias y proporciones, y toma de decisiones con valor p.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-distribucion-muestral-tlc-error-estandar',
        label: 'Teorema del Límite Central y Error Estándar: SE = σ / √n',
        level: 13,
        type: 'basic',
        requires: ['g11-stat-u5-inferencia-intervalos-hipotesis'],
        description: 'Explica por qué la distribución de las medias muestrales tiende a Normal al aumentar n y cómo el error estándar disminuye con √n.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 982,
        additionalQuizzes: [1507]
    },
    {
        id: 'g11-stat-intervalo-confianza-medias',
        label: 'Intervalos de Confianza para la Media: x̄ ± z*·(σ / √n)',
        level: 13,
        type: 'basic',
        requires: ['g11-stat-u5-inferencia-intervalos-hipotesis'],
        description: 'Construcción e interpretación frecuentista de intervalos al 90%, 95% y 99%, analizando el equilibrio entre precisión y nivel de confianza.',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 983,
        additionalQuizzes: [1508]
    },
    {
        id: 'g11-stat-intervalo-confianza-proporciones-tamano-muestra',
        label: 'Intervalos para Proporciones y Tamaño de Muestra (n)',
        level: 14,
        type: 'applied',
        requires: ['g11-stat-distribucion-muestral-tlc-error-estandar', 'g11-stat-intervalo-confianza-medias'],
        description: 'Estima proporciones poblacionales mediante p̂ ± z*·√(p̂(1-p̂)/n) y calcula cuántas personas encuestar para garantizar un margen de error máximo.',
        xOffset: -45,
        behavior: 'quiz_list',
        subcategoryId: 984,
        additionalQuizzes: [1509]
    },
    {
        id: 'g11-stat-contraste-hipotesis-pvalor-errores',
        label: 'Contraste de Hipótesis, Valor p y Errores Tipo I y II',
        level: 14,
        type: 'applied',
        requires: ['g11-stat-distribucion-muestral-tlc-error-estandar', 'g11-stat-intervalo-confianza-medias'],
        description: 'Formula H₀ frente a H₁, decide mediante la regla p-valor < α y evalúa las consecuencias reales del Error Tipo I (α) y del Error Tipo II (β).',
        xOffset: 45,
        behavior: 'quiz_list',
        subcategoryId: 985,
        additionalQuizzes: [1510]
    },

    // ==========================================
    // UNIDAD 6: MODELACIÓN AVANZADA Y PENSAMIENTO CRÍTICO SABER 11
    // ==========================================
    {
        id: 'g11-stat-u6-modelacion-saber11-proyecto',
        label: 'Modelación Avanzada y Pensamiento Crítico Saber 11',
        level: 15,
        type: 'advanced',
        requires: ['g11-stat-intervalo-confianza-proporciones-tamano-muestra', 'g11-stat-contraste-hipotesis-pvalor-errores'],
        description: 'Culminación de la Educación Media: aproximación normal a la binomial, independencia categórica χ², lectura crítica de medios y proyecto estadístico final.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'g11-stat-aproximacion-normal-binomial',
        label: 'Aproximación de la Distribución Normal a la Binomial (np ≥ 5)',
        level: 16,
        type: 'basic',
        requires: ['g11-stat-u6-modelacion-saber11-proyecto'],
        description: 'Teorema de De Moivre-Laplace: valida condiciones np ≥ 5 y nq ≥ 5 para aproximar B(n, p) con N(np, √(npq)) y corrección de continuidad cuando aplica.',
        xOffset: -60,
        behavior: 'quiz_list',
        subcategoryId: 986,
        additionalQuizzes: [1511]
    },
    {
        id: 'g11-stat-independencia-tablas-contingencia-chi-cuadrado',
        label: 'Tablas de Contingencia, Independencia y Criterio Chi-Cuadrado (χ²)',
        level: 16,
        type: 'applied',
        requires: ['g11-stat-u6-modelacion-saber11-proyecto'],
        description: 'Evalúa asociación entre dos variables categóricas calculando frecuencias esperadas E = (Fila × Columna) / Total y midiendo discrepancias con χ².',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 987,
        additionalQuizzes: [1512]
    },
    {
        id: 'g11-stat-lectura-critica-noticias-encuestas',
        label: 'Lectura Crítica de Medios, Encuestas y Gráficas Engañosas',
        level: 16,
        type: 'applied',
        requires: ['g11-stat-u6-modelacion-saber11-proyecto'],
        description: 'Auditoría ciudadana de fichas técnicas electorales (empates técnicos dentro del margen de error), ejes truncados, áreas manipuladas y titulares tendenciosos.',
        xOffset: 60,
        behavior: 'quiz_list',
        subcategoryId: 988,
        additionalQuizzes: [1513]
    },
    {
        id: 'g11-stat-proyecto-estadistico-completo',
        label: 'El Proyecto Estadístico Integral: Del Diseño a la Decisión Ética',
        level: 17,
        type: 'advanced',
        requires: [
            'g11-stat-aproximacion-normal-binomial',
            'g11-stat-independencia-tablas-contingencia-chi-cuadrado',
            'g11-stat-lectura-critica-noticias-encuestas'
        ],
        description: 'Desafío integrador de 11.°: articula muestreo, normalidad, regresión, intervalo de confianza y comunicación ética sin distorsiones de los resultados.',
        xOffset: 0,
        behavior: 'quiz_list',
        subcategoryId: 989,
        additionalQuizzes: [1514]
    }
];
