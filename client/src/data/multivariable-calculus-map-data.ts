import { ArithmeticNode } from './arithmetic-map-data';

export const multivariableCalculusMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: GEOMETRÍA ANALÍTICA EN ℝ³ Y SUPERFICIES CUÁDRICAS (Stewart Cap. 12 · Marsden Cap. 1)
    // ==========================================
    {
        id: 'cm-d1',
        label: 'Dominio I: Geometría en ℝ³ y Superficies Cuádricas',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Base geométrica espacial para el cálculo en varias variables: vectores en ℝ³, rectas y planos, cilindros, superficies cuádricas y coordenadas cilíndricas y esféricas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-coordenadas-vectores-r3',
        label: 'Sistema de Coordenadas 3D, Vectores y Productos en ℝ³',
        level: 1,
        type: 'basic',
        requires: ['cm-d1'],
        description: 'Distancia en ℝ³, ecuaciones de esferas, vectores espaciales, producto punto, producto cruz y triple producto escalar (volúmenes y coplanaridad).',
        xOffset: -30,
        subcategoryId: 1099,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-rectas-planos-r3',
        label: 'Rectas, Planos y Distancias en el Espacio ℝ³',
        level: 1,
        type: 'basic',
        requires: ['cm-d1'],
        description: 'Ecuaciones paramétricas y simétricas de rectas, ecuación normal de planos, ángulos, intersecciones y distancias punto–recta y punto–plano.',
        xOffset: 30,
        subcategoryId: 1100,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-cilindros-cuadricas',
        label: 'Cilindros y Superficies Cuádricas (Trazas y Reconocimiento 3D)',
        level: 2,
        type: 'critical',
        requires: ['cm-coordenadas-vectores-r3', 'cm-rectas-planos-r3'],
        description: 'Trazas en planos coordenados; elipsoides, paraboloides (elíptico e hiperbólico/silla), hiperboloides de 1 y 2 hojas, conos y cilindros.',
        xOffset: -32,
        subcategoryId: 1101,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-cilindricas-esfericas',
        label: 'Coordenadas Cilíndricas y Esféricas',
        level: 2,
        type: 'critical',
        requires: ['cm-coordenadas-vectores-r3', 'cm-rectas-planos-r3'],
        description: 'Conversiones algebraicas y geométricas (x,y,z) ↔ (r,θ,z) ↔ (ρ,θ,φ) e identificación de superficies coordenadas clásicas.',
        xOffset: 32,
        subcategoryId: 1102,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: FUNCIONES VECTORIALES Y CURVAS EN EL ESPACIO (Stewart Cap. 13 · OpenStax Cap. 3)
    // ==========================================
    {
        id: 'cm-d2',
        label: 'Dominio II: Funciones Vectoriales y Curvas Espaciales',
        level: 3.5,
        type: 'critical',
        requires: ['cm-cilindros-cuadricas', 'cm-cilindricas-esfericas'],
        description: 'Cálculo diferencial e integral de curvas paramétricas en ℝ² y ℝ³: parametrización, longitud de arco, curvatura, torsión y triedro de Frenet–Serret.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-funciones-vectoriales-curvas',
        label: 'Funciones Vectoriales, Curvas Espaciales y Parametrización',
        level: 4.5,
        type: 'basic',
        requires: ['cm-d2'],
        description: 'Dominio, límites, hélices, curvas de intersección entre superficies y parametrización de trayectorias en ℝ² y ℝ³.',
        xOffset: -55,
        subcategoryId: 1103,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-derivacion-integracion-vectorial',
        label: 'Derivación e Integración de Funciones Vectoriales y Recta Tangente',
        level: 4.5,
        type: 'basic',
        requires: ['cm-d2'],
        description: 'Reglas de derivación (producto punto y cruz), vector tangente, recta tangente en 3D, integrales vectoriales y problemas de valor inicial.',
        xOffset: 55,
        subcategoryId: 1104,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-longitud-arco-natural',
        label: 'Longitud de Arco y Parametrización Natural',
        level: 5.5,
        type: 'applied',
        requires: ['cm-funciones-vectoriales-curvas', 'cm-derivacion-integracion-vectorial'],
        description: 'Función longitud de arco s(t), curvas suaves y reparametrización por longitud de arco r(s).',
        xOffset: -55,
        subcategoryId: 1105,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-curvatura-frenet-cinematica',
        label: 'Curvatura, Triedro de Frenet–Serret (T, N, B) y Cinemática Espacial',
        level: 5.5,
        type: 'critical',
        requires: ['cm-funciones-vectoriales-curvas', 'cm-derivacion-integracion-vectorial'],
        description: 'Vectores T, N, B, curvatura κ, torsión τ, plano osculador y descomposición de la aceleración a = a_T T + a_N N.',
        xOffset: 55,
        subcategoryId: 1106,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: FUNCIONES DE VARIAS VARIABLES, LÍMITES Y CONTINUIDAD (Stewart 14.1–14.2 · Marsden 2.1–2.2)
    // ==========================================
    {
        id: 'cm-d3',
        label: 'Dominio III: Varias Variables, Límites y Continuidad',
        level: 7,
        type: 'critical',
        requires: ['cm-longitud-arco-natural', 'cm-curvatura-frenet-cinematica'],
        description: 'Campos escalares en ℝ² y ℝ³: dominio, mapas de contorno, superficies de nivel, límites por trayectorias y continuidad multivariable.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-funciones-varias-variables',
        label: 'Funciones de Varias Variables: Dominio, Rango y Gráficas',
        level: 8,
        type: 'basic',
        requires: ['cm-d3'],
        description: 'Campos escalares f: ℝⁿ → ℝ, desigualdades de dominio en ℝ² y ℝ³, rango e interpretación geométrica de gráficas.',
        xOffset: -55,
        subcategoryId: 1107,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-curvas-superficies-nivel',
        label: 'Curvas de Nivel, Superficies de Nivel y Mapas de Contorno',
        level: 8,
        type: 'critical',
        requires: ['cm-d3'],
        description: 'Lectura de mapas topográficos, isotermas y equipotenciales, cortes transversales y reconstrucción 3D desde contornos.',
        xOffset: 55,
        subcategoryId: 1108,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-limites-continuidad-multivariable',
        label: 'Límites Multivariables y Continuidad',
        level: 9,
        type: 'critical',
        requires: ['cm-funciones-varias-variables', 'cm-curvas-superficies-nivel'],
        description: 'No existencia por trayectorias (rectas, parábolas, curvas de grado superior), existencia por acotación y polares, y continuidad en ℝⁿ.',
        xOffset: 0,
        subcategoryId: 1109,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: DERIVADAS PARCIALES, DIFERENCIABILIDAD Y CADENA (Stewart 14.3–14.5 · Marsden 2.3–3.5)
    // ==========================================
    {
        id: 'cm-d4',
        label: 'Dominio IV: Derivadas Parciales y Diferenciabilidad',
        level: 10.5,
        type: 'critical',
        requires: ['cm-limites-continuidad-multivariable'],
        description: 'Cálculo diferencial en ℝⁿ: derivadas parciales, teorema de Clairaut, diferenciabilidad, regla de la cadena, derivación implícita y Taylor/Hessiana.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-derivadas-parciales-clairaut',
        label: 'Derivadas Parciales, Orden Superior y Teorema de Clairaut–Schwarz',
        level: 11.5,
        type: 'critical',
        requires: ['cm-d4'],
        description: 'Interpretación geométrica como pendientes en planos constantes, derivadas mixtas y verificación de EDPs (Laplace, calor, onda).',
        xOffset: -55,
        subcategoryId: 1110,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-planos-tangentes-diferenciabilidad',
        label: 'Planos Tangentes, Diferenciabilidad y Aproximación Lineal',
        level: 11.5,
        type: 'critical',
        requires: ['cm-d4'],
        description: 'Diferencial total dz, matriz jacobiana Df, condición suficiente de diferenciabilidad y propagación de errores.',
        xOffset: 55,
        subcategoryId: 1111,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-regla-cadena-multivariable',
        label: 'Regla de la Cadena Multivariable y Diagramas de Árbol',
        level: 12.5,
        type: 'critical',
        requires: ['cm-derivadas-parciales-clairaut', 'cm-planos-tangentes-diferenciabilidad'],
        description: 'Composición de funciones de varias variables, derivadas totales y transformación de derivadas a polares y cilíndricas.',
        xOffset: -55,
        subcategoryId: 1112,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-derivacion-implicita-teorema',
        label: 'Derivación Implícita y Teorema de la Función Implícita',
        level: 12.5,
        type: 'applied',
        requires: ['cm-derivadas-parciales-clairaut', 'cm-planos-tangentes-diferenciabilidad'],
        description: 'Cálculo de ∂z/∂x y derivadas parciales en sistemas de ecuaciones implícitas acopladas mediante jacobianos.',
        xOffset: 55,
        subcategoryId: 1113,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-taylor-multivariable-hessiana',
        label: 'Polinomio de Taylor Multivariable y Matriz Hessiana',
        level: 13.5,
        type: 'applied',
        requires: ['cm-planos-tangentes-diferenciabilidad', 'cm-regla-cadena-multivariable', 'cm-derivacion-implicita-teorema'],
        description: 'Aproximación cuadrática en ℝ², forma cuadrática asociada a la Hessiana y puente conceptual hacia el criterio de extremos locales.',
        xOffset: 0,
        subcategoryId: 1114,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: GRADIENTE, DERIVADAS DIRECCIONALES Y OPTIMIZACIÓN (Stewart 14.6–14.8 · MIT 18.02)
    // ==========================================
    {
        id: 'cm-d5',
        label: 'Dominio V: Gradiente y Optimización Multivariable',
        level: 15,
        type: 'critical',
        requires: ['cm-taylor-multivariable-hessiana'],
        description: 'Geometría del gradiente, razones direccionales, planos tangentes a superficies de nivel, clasificación de puntos críticos y multiplicadores de Lagrange.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-derivada-direccional-gradiente',
        label: 'Derivada Direccional y Vector Gradiente (∇f)',
        level: 16,
        type: 'critical',
        requires: ['cm-d5'],
        description: 'Tasa de cambio en dirección unitaria u, dirección de máximo ascenso/descenso y ortogonalidad a curvas y superficies de nivel.',
        xOffset: -55,
        subcategoryId: 1115,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-planos-normales-nivel',
        label: 'Planos Tangentes y Rectas Normales a Superficies de Nivel',
        level: 16,
        type: 'basic',
        requires: ['cm-d5'],
        description: 'Ecuaciones de planos tangentes y rectas normales mediante ∇F(x,y,z) y ángulo de intersección entre superficies.',
        xOffset: 55,
        subcategoryId: 1116,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-extremos-silla-compactos',
        label: 'Extremos Locales, Puntos de Silla y Extremos en Regiones Compactas',
        level: 17,
        type: 'critical',
        requires: ['cm-derivada-direccional-gradiente', 'cm-planos-normales-nivel'],
        description: 'Puntos críticos, criterio de la segunda derivada (D = f_xx f_yy − f_xy²) y optimización absoluta en interior más frontera.',
        xOffset: -55,
        subcategoryId: 1117,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-multiplicadores-lagrange',
        label: 'Multiplicadores de Lagrange (Una y Dos Restricciones)',
        level: 17,
        type: 'critical',
        requires: ['cm-derivada-direccional-gradiente', 'cm-planos-normales-nivel'],
        description: 'Condición ∇f = λ∇g, dos restricciones (∇f = λ∇g + μ∇h) y problemas geométricos y de ingeniería.',
        xOffset: 55,
        subcategoryId: 1118,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: INTEGRALES DOBLES Y APLICACIONES EN EL PLANO (Stewart 15.1–15.6 · Larson Cap. 14)
    // ==========================================
    {
        id: 'cm-d6',
        label: 'Dominio VI: Integrales Dobles y Aplicaciones en el Plano',
        level: 18.5,
        type: 'critical',
        requires: ['cm-extremos-silla-compactos', 'cm-multiplicadores-lagrange'],
        description: 'Integración múltiple 2D: teorema de Fubini, regiones Tipo I y II, inversión del orden de integración, coordenadas polares y aplicaciones físicas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-integrales-dobles-fubini',
        label: 'Integrales Dobles sobre Rectángulos y Teorema de Fubini',
        level: 19.5,
        type: 'basic',
        requires: ['cm-d6'],
        description: 'Sumas de Riemann 2D, volumen con signo bajo z = f(x,y), integrales iteradas y factorización en productos separables.',
        xOffset: -55,
        subcategoryId: 1119,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-regiones-generales-cambio-orden',
        label: 'Integrales Dobles sobre Regiones Generales (Tipo I y II) y Cambio de Orden',
        level: 19.5,
        type: 'critical',
        requires: ['cm-d6'],
        description: 'Planteamiento de límites en regiones no rectangulares e inversión del orden de integración para integrales no elementales.',
        xOffset: 55,
        subcategoryId: 1120,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-integrales-dobles-polares',
        label: 'Integrales Dobles en Coordenadas Polares',
        level: 20.5,
        type: 'critical',
        requires: ['cm-integrales-dobles-fubini', 'cm-regiones-generales-cambio-orden'],
        description: 'Elemento r dr dθ, sectores, anillos, cardioides/rosas y aplicaciones clásicas (incluyendo la integral gaussiana).',
        xOffset: -55,
        subcategoryId: 1121,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-aplicaciones-integrales-dobles',
        label: 'Aplicaciones de Integrales Dobles: Masa, Centroide, Inercia y Área Superficial',
        level: 20.5,
        type: 'applied',
        requires: ['cm-integrales-dobles-fubini', 'cm-regiones-generales-cambio-orden'],
        description: 'Láminas de densidad variable ρ(x,y), momentos de masa, momentos de inercia y área de gráficas z = f(x,y).',
        xOffset: 55,
        subcategoryId: 1122,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: INTEGRALES TRIPLES Y CAMBIO DE VARIABLES (Stewart 15.7–15.10 · Marsden Caps. 5–6)
    // ==========================================
    {
        id: 'cm-d7',
        label: 'Dominio VII: Integrales Triples y Jacobiano',
        level: 22,
        type: 'critical',
        requires: ['cm-integrales-dobles-polares', 'cm-aplicaciones-integrales-dobles'],
        description: 'Integración en el espacio ℝ³: coordenadas rectangulares, cilíndricas, esféricas y cambio general de variables con determinante Jacobiano.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-integrales-triples-rectangulares',
        label: 'Integrales Triples en Coordenadas Rectangulares',
        level: 23,
        type: 'critical',
        requires: ['cm-d7'],
        description: 'Sólidos proyectados sobre los planos xy, xz, yz, reordenamiento de los 6 órdenes de integración y volumen, masa y centroide 3D.',
        xOffset: -55,
        subcategoryId: 1123,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-integrales-triples-cilindricas',
        label: 'Integrales Triples en Coordenadas Cilíndricas',
        level: 23,
        type: 'critical',
        requires: ['cm-d7'],
        description: 'Elemento r dz dr dθ, sólidos acotados por cilindros, paraboloides y conos, y momentos de inercia axiales.',
        xOffset: 55,
        subcategoryId: 1124,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-integrales-triples-esfericas',
        label: 'Integrales Triples en Coordenadas Esféricas',
        level: 24,
        type: 'critical',
        requires: ['cm-integrales-triples-rectangulares', 'cm-integrales-triples-cilindricas'],
        description: 'Elemento ρ² sen φ dρ dφ dθ, esferas, cascarones, conos ("cono de helado") y problemas con simetría radial.',
        xOffset: -55,
        subcategoryId: 1125,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-cambio-variables-jacobiano',
        label: 'Cambio General de Variables y Determinante Jacobiano',
        level: 24,
        type: 'applied',
        requires: ['cm-integrales-triples-rectangulares', 'cm-integrales-triples-cilindricas'],
        description: 'Transformaciones (u,v) ↦ (x,y) y (u,v,w) ↦ (x,y,z), Jacobiano |∂(x,y)/∂(u,v)|, elipses, paralelogramos y regiones curvilíneas.',
        xOffset: 55,
        subcategoryId: 1126,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: CAMPOS VECTORIALES, LÍNEA Y TEOREMA DE GREEN (Stewart 16.1–16.5 · MIT 18.02)
    // ==========================================
    {
        id: 'cm-d8',
        label: 'Dominio VIII: Campos Vectoriales, Línea y Green',
        level: 25.5,
        type: 'critical',
        requires: ['cm-integrales-triples-esfericas', 'cm-cambio-variables-jacobiano'],
        description: 'Cálculo vectorial en curvas y regiones planas: rotacional, divergencia, integrales de línea, campos conservativos y Teorema de Green.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-campos-rotacional-divergencia',
        label: 'Campos Vectoriales, Rotacional (∇×F) y Divergencia (∇·F)',
        level: 26.5,
        type: 'critical',
        requires: ['cm-d8'],
        description: 'Visualización de campos de fuerzas y velocidad, interpretación física de giro y fuentes/sumideros, laplaciano e identidades vectoriales.',
        xOffset: -55,
        subcategoryId: 1127,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-integrales-linea-trabajo',
        label: 'Integrales de Línea Escalares y Vectoriales (Trabajo y Circulación)',
        level: 26.5,
        type: 'critical',
        requires: ['cm-d8'],
        description: 'Integrales ∫_C f ds (masa de alambres) y ∫_C F·dr (trabajo), sensibilidad a la orientación y forma diferencial P dx + Q dy + R dz.',
        xOffset: 55,
        subcategoryId: 1128,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-campos-conservativos-potencial',
        label: 'Campos Conservativos, Función Potencial e Independencia de Trayectoria',
        level: 27.5,
        type: 'critical',
        requires: ['cm-campos-rotacional-divergencia', 'cm-integrales-linea-trabajo'],
        description: 'Teorema Fundamental de las Integrales de Línea, construcción de potenciales φ, dominios simplemente conexos y el vórtice en el origen.',
        xOffset: -55,
        subcategoryId: 1129,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-teorema-green',
        label: 'Teorema de Green (Circulación, Flujo 2D y Áreas)',
        level: 27.5,
        type: 'critical',
        requires: ['cm-campos-rotacional-divergencia', 'cm-integrales-linea-trabajo'],
        description: 'Formas rotacional y de divergencia en el plano, cálculo de áreas por integral de borde y regiones múltiplemente conexas (con huecos).',
        xOffset: 55,
        subcategoryId: 1130,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: SUPERFICIES PARAMÉTRICAS, FLUJO, STOKES Y GAUSS (Stewart 16.6–16.9 · Marsden Caps. 7–8)
    // ==========================================
    {
        id: 'cm-d9',
        label: 'Dominio IX: Superficies, Flujo, Stokes y Gauss',
        level: 29,
        type: 'critical',
        requires: ['cm-campos-conservativos-potencial', 'cm-teorema-green'],
        description: 'Cumbre del cálculo vectorial: superficies paramétricas, integrales de flujo, Teorema de Stokes y Teorema de la Divergencia de Gauss.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'cm-superficies-parametricas-area',
        label: 'Superficies Paramétricas, Planos Tangentes y Área Superficial',
        level: 30,
        type: 'critical',
        requires: ['cm-d9'],
        description: 'Parametrización r(u,v) de cilindros, conos, esferas y toros; producto fundamental r_u × r_v y elemento diferencial de área dS.',
        xOffset: -55,
        subcategoryId: 1131,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-integrales-superficie-flujo',
        label: 'Integrales de Superficie Escalares y de Flujo Vectorial',
        level: 30,
        type: 'critical',
        requires: ['cm-d9'],
        description: 'Integrales ∬_S f dS, orientación de superficies (normal exterior/superior) y flujo ∬_S F·dS en física e ingeniería.',
        xOffset: 55,
        subcategoryId: 1132,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-teorema-stokes',
        label: 'Teorema de Stokes en ℝ³',
        level: 31,
        type: 'critical',
        requires: ['cm-superficies-parametricas-area', 'cm-integrales-superficie-flujo'],
        description: 'Equivalencia ∮_∂S F·dr = ∬_S (∇×F)·dS, orientación por regla de la mano derecha y cambio de superficie con igual frontera.',
        xOffset: -55,
        subcategoryId: 1133,
        behavior: 'quiz_list'
    },
    {
        id: 'cm-teorema-divergencia-gauss',
        label: 'Teorema de la Divergencia (Gauss) y Síntesis del Cálculo Vectorial',
        level: 31,
        type: 'evaluation',
        requires: ['cm-superficies-parametricas-area', 'cm-integrales-superficie-flujo'],
        description: 'Equivalencia ∬_∂E F·dS = ∭_E (∇·F) dV, cierre de superficies abiertas con tapas auxiliares, ley de Gauss y síntesis de los 4 teoremas.',
        xOffset: 55,
        subcategoryId: 1134,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN CÁLCULO MULTIVARIADO (DESVINCULADA)
    // ==========================================
    {
        id: 'cm-mastery',
        label: 'Maestría Integral en Cálculo Multivariado',
        level: 32.6,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Cálculo Multivariado: integra geometría en ℝ³, cuádricas, funciones vectoriales, derivadas parciales, gradiente, Lagrange, integrales dobles y triples, Jacobiano, campos vectoriales, Green, Stokes y Divergencia de Gauss.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
