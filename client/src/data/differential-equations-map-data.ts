import { ArithmeticNode } from './arithmetic-map-data';

export const differentialEquationsMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: FUNDAMENTOS Y VISIÓN GEOMÉTRICA (Zill Cap. 1 · Boyce Cap. 1)
    // ==========================================
    {
        id: 'ode-d1',
        label: 'Dominio I: Fundamentos y Visión Geométrica',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Bases conceptuales y geométricas de las ecuaciones diferenciales ordinarias: clasificación, verificación de soluciones, existencia-unicidad, campos de direcciones y dinámica autónoma 1D.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-clasificacion-soluciones',
        label: 'Clasificación de EDs y Verificación de Soluciones',
        level: 1.3,
        type: 'basic',
        requires: ['ode-d1'],
        description: 'Tipo (EDO vs. EDP), orden, grado, linealidad, soluciones explícitas e implícitas y familias n-paramétricas de curvas integrales.',
        xOffset: -40,
        subcategoryId: 1023,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-pvi-picard',
        label: 'Problemas de Valor Inicial (PVI) y Existencia-Unicidad',
        level: 1.3,
        type: 'critical',
        requires: ['ode-d1'],
        description: 'Formulación de PVI, intervalo máximo de definición y Teorema de Existencia y Unicidad de Picard-Lindelöf.',
        xOffset: 0,
        subcategoryId: 1024,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-campos-autonomas',
        label: 'Campos de Direcciones y Ecuaciones Autónomas',
        level: 1.3,
        type: 'applied',
        requires: ['ode-d1'],
        description: 'Interpretación geométrica mediante campos de pendientes e isoclinas, línea de fase 1D, puntos de equilibrio y clasificación de estabilidad.',
        xOffset: 40,
        subcategoryId: 220,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: EDOs DE PRIMER ORDEN — MÉTODOS ANALÍTICOS (Zill Cap. 2 · Boyce Cap. 2)
    // ==========================================
    {
        id: 'ode-d2',
        label: 'Dominio II: EDOs de Primer Orden — Métodos Analíticos',
        level: 2.9,
        type: 'basic',
        requires: ['ode-clasificacion-soluciones', 'ode-pvi-picard', 'ode-campos-autonomas'],
        description: 'Técnicas analíticas clásicas para resolver ecuaciones diferenciales de primer orden exactas, separables, lineales y reducibles mediante sustituciones.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-variables-separables',
        label: 'Ecuaciones de Variables Separables',
        level: 3.9,
        type: 'critical',
        requires: ['ode-d2'],
        description: 'Separación de variables, integración explícita e implícita, resolución de PVI y detección de soluciones singulares.',
        xOffset: -55,
        subcategoryId: 216,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-lineales-primer-orden',
        label: 'Ecuaciones Lineales de Primer Orden',
        level: 3.9,
        type: 'critical',
        requires: ['ode-d2'],
        description: 'Forma estándar, cálculo del factor integrante μ(x) = e^(∫P(x)dx), comportamiento asintótico y términos transitorios.',
        xOffset: 55,
        subcategoryId: 217,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-exactas-factores',
        label: 'Ecuaciones Exactas y Factores Integrantes Especiales',
        level: 4.9,
        type: 'basic',
        requires: ['ode-variables-separables', 'ode-lineales-primer-orden'],
        description: 'Criterio de exactitud My = Nx, reconstrucción de la función potencial F(x, y) = C y factores integrantes especiales μ(x) o μ(y).',
        xOffset: -55,
        subcategoryId: 219,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-sustituciones-bernoulli',
        label: 'Sustituciones: Homogéneas, Bernoulli y Reducibles',
        level: 4.9,
        type: 'applied',
        requires: ['ode-variables-separables', 'ode-lineales-primer-orden'],
        description: 'Ecuaciones homogéneas (y = ux), ecuación de Bernoulli (u = y^(1-n)), Riccati y reducciones lineales u = ax + by + c.',
        xOffset: 55,
        subcategoryId: 218,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: MODELADO Y APLICACIONES DE PRIMER ORDEN (Zill Cap. 3 · Boyce §2.3, §2.5)
    // ==========================================
    {
        id: 'ode-d3',
        label: 'Dominio III: Modelado y Aplicaciones de Primer Orden',
        level: 6.1,
        type: 'applied',
        requires: ['ode-exactas-factores', 'ode-sustituciones-bernoulli'],
        description: 'Formulación, resolución e interpretación física de modelos diferenciales clásicos en ciencias, biología e ingeniería.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-crecimiento-enfriamiento',
        label: 'Crecimiento, Decaimiento y Enfriamiento de Newton',
        level: 7.4,
        type: 'applied',
        requires: ['ode-d3'],
        description: 'Desintegración radiactiva, vida media, datación por carbono-14, capitalización continua y Ley de Enfriamiento/Calentamiento de Newton.',
        xOffset: -70,
        subcategoryId: 1025,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-modelo-logistico',
        label: 'Dinámica Poblacional: Modelo Logístico y Cosecha',
        level: 7.4,
        type: 'applied',
        requires: ['ode-d3'],
        description: 'Crecimiento con capacidad de carga K, punto de inflexión, modelos con cosecha constante y análisis de umbral de extinción.',
        xOffset: 0,
        subcategoryId: 1026,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-mezclas-circuitos-ortogonales',
        label: 'Mezclas en Tanques, Circuitos RL/RC y Trayectorias Ortogonales',
        level: 7.4,
        type: 'applied',
        requires: ['ode-d3'],
        description: 'Balance de masa en tanques con flujos, circuitos eléctricos RL y RC en serie, caída con resistencia del aire y familias ortogonales.',
        xOffset: 70,
        subcategoryId: 1027,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: EDOs LINEALES DE SEGUNDO ORDEN Y ORDEN SUPERIOR (Zill Cap. 4 · Boyce Caps. 3-4)
    // ==========================================
    {
        id: 'ode-d4',
        label: 'Dominio IV: EDOs Lineales de 2° Orden y Orden Superior',
        level: 9,
        type: 'critical',
        requires: ['ode-crecimiento-enfriamiento', 'ode-modelo-logistico', 'ode-mezclas-circuitos-ortogonales'],
        description: 'Estructura algebraica de soluciones lineales de orden superior, ecuaciones homogéneas, métodos para no homogéneas y ecuación de Cauchy-Euler.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-teoria-wronskiano',
        label: 'Teoría Fundamental: Superposición y Wronskiano',
        level: 10.3,
        type: 'basic',
        requires: ['ode-d4'],
        description: 'Principio de superposición, independencia lineal, determinante Wronskiano, conjunto fundamental de soluciones e identidad de Abel.',
        xOffset: -70,
        subcategoryId: 223,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-reduccion-constantes-2do',
        label: 'Reducción de Orden y Coeficientes Constantes (2° Orden)',
        level: 10.3,
        type: 'critical',
        requires: ['ode-d4'],
        description: 'Construcción de una segunda solución por reducción de orden; ecuación auxiliar de 2° orden con raíces reales distintas, repetidas y complejas.',
        xOffset: 0,
        subcategoryId: 224,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-homogeneas-orden-superior',
        label: 'EDOs Homogéneas de Orden Superior',
        level: 10.3,
        type: 'basic',
        requires: ['ode-d4'],
        description: 'Polinomio característico de grado n, raíces de multiplicidad k, pares complejos conjugados repetidos y solución general.',
        xOffset: 70,
        subcategoryId: 225,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-coeficientes-indeterminados',
        label: 'Coeficientes Indeterminados y Método del Anulador',
        level: 11.5,
        type: 'critical',
        requires: ['ode-reduccion-constantes-2do', 'ode-homogeneas-orden-superior'],
        description: 'Solución particular yp por superposición, regla de modificación por duplicación con yc y operadores diferenciales anuladores.',
        xOffset: -70,
        subcategoryId: 227,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-variacion-parametros',
        label: 'Variación de Parámetros',
        level: 11.5,
        type: 'critical',
        requires: ['ode-teoria-wronskiano', 'ode-reduccion-constantes-2do'],
        description: 'Método general de variación de parámetros mediante Wronskianos para 2° orden y orden superior cuando falla coeficientes indeterminados.',
        xOffset: 0,
        subcategoryId: 1028,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-cauchy-euler',
        label: 'Ecuación de Cauchy-Euler (Equidimensional)',
        level: 11.5,
        type: 'applied',
        requires: ['ode-reduccion-constantes-2do', 'ode-homogeneas-orden-superior'],
        description: 'Resolución de ax²y\'\' + bxy\' + cy = g(x) mediante y = x^m o sustitución x = e^t para raíces reales, repetidas (ln x) y complejas.',
        xOffset: 70,
        subcategoryId: 1029,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: MODELADO CON EDOs DE SEGUNDO ORDEN — OSCILADORES (Zill Cap. 5 · Boyce §3.7-3.8)
    // ==========================================
    {
        id: 'ode-d5',
        label: 'Dominio V: Modelado con EDOs de 2° Orden (Osciladores)',
        level: 13.1,
        type: 'applied',
        requires: ['ode-coeficientes-indeterminados', 'ode-variacion-parametros', 'ode-cauchy-euler'],
        description: 'Dinámica vibratoria en sistemas masa-resorte-amortiguador, resonancia mecánica y su analogía directa con circuitos eléctricos RLC.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-vibraciones-libres',
        label: 'Vibraciones Libres: Armónicas y Amortiguadas',
        level: 14.4,
        type: 'applied',
        requires: ['ode-d5'],
        description: 'Movimiento armónico simple (amplitud, frecuencia natural, fase) y regímenes amortiguados: subamortiguado, crítico y sobreamortiguado.',
        xOffset: -70,
        subcategoryId: 226,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-vibraciones-forzadas',
        label: 'Vibraciones Forzadas, Batimientos y Resonancia',
        level: 14.4,
        type: 'critical',
        requires: ['ode-d5'],
        description: 'Respuesta transitoria y estado estacionario, pulsaciones (batimientos), factor de amplificación y fenómeno de resonancia pura.',
        xOffset: 0,
        subcategoryId: 228,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-circuitos-rlc',
        label: 'Circuitos Eléctricos RLC y Analogías Electromecánicas',
        level: 14.4,
        type: 'applied',
        requires: ['ode-d5'],
        description: 'Formulación con Ley de Voltajes de Kirchhoff (Lq\'\' + Rq\' + q/C = E(t)), corriente estacionaria, reactancia y analogía masa-resorte.',
        xOffset: 70,
        subcategoryId: 1030,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: TRANSFORMADA DE LAPLACE (Zill Cap. 7 · Boyce Cap. 6 · MIT 18.03)
    // ==========================================
    {
        id: 'ode-d6',
        label: 'Dominio VI: Transformada de Laplace',
        level: 16,
        type: 'critical',
        requires: ['ode-vibraciones-libres', 'ode-vibraciones-forzadas', 'ode-circuitos-rlc'],
        description: 'Resolución operacional de EDOs y sistemas con entradas discontinuas o impulsivas mediante el dominio de la frecuencia compleja s.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-laplace-definicion',
        label: 'Transformada de Laplace: Definición y Fundamentales',
        level: 17.3,
        type: 'basic',
        requires: ['ode-d6'],
        description: 'Integral impropia de Laplace, condiciones suficientes (orden exponencial), linealidad y transformadas de funciones elementales.',
        xOffset: -70,
        subcategoryId: 238,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-laplace-inversa',
        label: 'Transformada Inversa y Técnicas Algebraicas',
        level: 17.3,
        type: 'critical',
        requires: ['ode-d6'],
        description: 'Cálculo de L⁻¹{F(s)} mediante fracciones parciales (factores lineales, repetidos, cuadráticos irreducibles) y completación de cuadrados.',
        xOffset: 0,
        subcategoryId: 1031,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-laplace-traslacion-heaviside',
        label: 'Traslación, Escalón Unitario (Heaviside) y Funciones a Trozos',
        level: 17.3,
        type: 'critical',
        requires: ['ode-d6'],
        description: 'Primer teorema de traslación en el eje s, función escalón unitario u(t - a), segundo teorema de traslación y señales a trozos.',
        xOffset: 70,
        subcategoryId: 1032,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-laplace-dirac-convolucion',
        label: 'Delta de Dirac, Convolución y Funciones Periódicas',
        level: 18.5,
        type: 'applied',
        requires: ['ode-laplace-inversa', 'ode-laplace-traslacion-heaviside'],
        description: 'Impulso unitario δ(t - t₀), teorema de convolución (f * g)(t), ecuaciones integrodiferenciales y transformada de ondas periódicas.',
        xOffset: -55,
        subcategoryId: 1033,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-laplace-pvi-transferencia',
        label: 'Resolución de PVI, Sistemas y Funciones de Transferencia',
        level: 18.5,
        type: 'critical',
        requires: ['ode-laplace-inversa', 'ode-laplace-traslacion-heaviside'],
        description: 'Transformada de derivadas, solución completa de PVI y sistemas acoplados, función de transferencia H(s) y respuesta al impulso.',
        xOffset: 55,
        subcategoryId: 1034,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: SOLUCIONES EN SERIES DE POTENCIAS (Zill Cap. 6 · Boyce Cap. 5 · Simmons)
    // ==========================================
    {
        id: 'ode-d7',
        label: 'Dominio VII: Soluciones en Series de Potencias',
        level: 19.7,
        type: 'basic',
        requires: ['ode-laplace-dirac-convolucion', 'ode-laplace-pvi-transferencia'],
        description: 'Métodos de series infinitas para EDOs lineales con coeficientes variables alrededor de puntos ordinarios y singulares regulares.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-series-ordinarios',
        label: 'Soluciones en Puntos Ordinarios',
        level: 21,
        type: 'basic',
        requires: ['ode-d7'],
        description: 'Repaso de radio de convergencia, corrimiento de índices, obtención de relaciones de recurrencia y ecuación de Airy.',
        xOffset: -70,
        subcategoryId: 239,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-series-frobenius',
        label: 'Puntos Singulares Regulares y Método de Frobenius',
        level: 21,
        type: 'critical',
        requires: ['ode-d7'],
        description: 'Clasificación de puntos singulares regulares/irregulares, ecuación indicial y los tres casos de raíces indiciales en Frobenius.',
        xOffset: 0,
        subcategoryId: 1035,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-bessel-legendre',
        label: 'Ecuaciones y Funciones Especiales: Bessel y Legendre',
        level: 21,
        type: 'applied',
        requires: ['ode-d7'],
        description: 'Ecuación de Bessel y funciones Jν(x), Yν(x); ecuación de Legendre, polinomios Pn(x), ortogonalidad y aplicaciones físicas.',
        xOffset: 70,
        subcategoryId: 1036,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: SISTEMAS DE EDOs LINEALES (Zill Cap. 8 · Boyce Cap. 7 · Blanchard Caps. 3-4)
    // ==========================================
    {
        id: 'ode-d8',
        label: 'Dominio VIII: Sistemas de EDOs Lineales',
        level: 22.6,
        type: 'critical',
        requires: ['ode-series-ordinarios', 'ode-series-frobenius', 'ode-bessel-legendre'],
        description: 'Formulación matricial de sistemas acoplados, análisis espectral mediante eigenvalores, retrato de fase 2D y matriz exponencial.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-sistemas-intro',
        label: 'Sistemas de Primer Orden y Reducción de Orden Superior',
        level: 23.9,
        type: 'basic',
        requires: ['ode-d8'],
        description: 'Forma normal X\' = AX + F(t), conversión de EDOs de orden n a sistemas de 1er orden y modelado de tanques/osciladores acoplados.',
        xOffset: -70,
        subcategoryId: 229,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-sistemas-eigenvalores',
        label: 'Método de Eigenvalores: Reales Distintos y Complejos',
        level: 23.9,
        type: 'critical',
        requires: ['ode-d8'],
        description: 'Cálculo de eigenvalores y eigenvectores, construcción de soluciones fundamentales reales para raíces reales distintas y complejas conjugadas.',
        xOffset: 0,
        subcategoryId: 230,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-sistemas-repetidos',
        label: 'Eigenvalores Repetidos, Defectivos y Vectores Generalizados',
        level: 23.9,
        type: 'critical',
        requires: ['ode-d8'],
        description: 'Multiplicidad algebraica vs. geométrica, casos defectivos y construcción de cadenas de eigenvectores generalizados (A - λI)p = k.',
        xOffset: 70,
        subcategoryId: 233,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-plano-fase-traza-det',
        label: 'Plano Fase 2D y Diagrama Traza-Determinante',
        level: 25.1,
        type: 'applied',
        requires: ['ode-sistemas-eigenvalores', 'ode-sistemas-repetidos'],
        description: 'Clasificación cualitativa de puntos críticos (nodos, sillas, espirales, centros, nodos impropios) y estabilidad mediante traza τ y determinante Δ.',
        xOffset: -55,
        subcategoryId: 231,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-sistemas-no-homogeneos',
        label: 'Sistemas No Homogéneos y Matriz Exponencial',
        level: 25.1,
        type: 'critical',
        requires: ['ode-sistemas-eigenvalores', 'ode-sistemas-repetidos'],
        description: 'Coeficientes indeterminados matriciales, variación de parámetros con matriz fundamental Φ(t) y exponencial matricial e^(At).',
        xOffset: 55,
        subcategoryId: 236,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: SISTEMAS NO LINEALES Y MÉTODOS NUMÉRICOS (Boyce Caps. 8-9 · Zill Caps. 9-10 · Strogatz)
    // ==========================================
    {
        id: 'ode-d9',
        label: 'Dominio IX: Sistemas No Lineales y Métodos Numéricos',
        level: 26.3,
        type: 'evaluation',
        requires: ['ode-plano-fase-traza-det', 'ode-sistemas-no-homogeneos'],
        description: 'Análisis cualitativo de sistemas autónomos no lineales mediante linealización y estabilidad, junto con integración numérica de alta precisión.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ode-sistemas-no-lineales',
        label: 'Sistemas No Lineales, Jacobiano y Linealización',
        level: 27.6,
        type: 'critical',
        requires: ['ode-d9'],
        description: 'Localización de puntos de equilibrio no lineales, matriz Jacobiana, Teorema de Hartman-Grobman y clasificación local de estabilidad.',
        xOffset: -70,
        subcategoryId: 1037,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-modelos-no-lineales-lyapunov',
        label: 'Modelos No Lineales Clásicos y Estabilidad de Lyapunov',
        level: 27.6,
        type: 'applied',
        requires: ['ode-d9'],
        description: 'Modelos depredador-presa (Lotka-Volterra), especies en competencia, péndulo no lineal amortiguado, funciones de Lyapunov y ciclos límite.',
        xOffset: 0,
        subcategoryId: 1038,
        behavior: 'quiz_list'
    },
    {
        id: 'ode-metodos-numericos',
        label: 'Métodos Numéricos: Euler, Heun y Runge-Kutta (RK4)',
        level: 27.6,
        type: 'applied',
        requires: ['ode-d9'],
        description: 'Esquema de Euler, Euler mejorado (Heun), Runge-Kutta clásico de orden 4 (RK4), análisis de error local/global O(h^p) y estabilidad numérica.',
        xOffset: 70,
        subcategoryId: 221,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN ECUACIONES DIFERENCIALES
    // ==========================================
    {
        id: 'ode-mastery',
        label: 'Maestría Integral en Ecuaciones Diferenciales',
        level: 29.2,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Ecuaciones Diferenciales Ordinarias: integra modelado físico, 1er y 2° orden, Cauchy-Euler, Laplace, series de Frobenius, sistemas matriciales, estabilidad no lineal y métodos numéricos.',
        xOffset: 0,
        subcategoryId: 1039,
        behavior: 'quiz_list'
    }
];
