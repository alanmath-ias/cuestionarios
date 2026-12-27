import { ArithmeticNode } from './arithmetic-map-data';

export const analyticGeometryMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: SISTEMA COORDENADO CARTESIANO Y SEGMENTOS (Lehmann Cap. I · Kindle Cap. 1)
    // ==========================================
    {
        id: 'ag-d1',
        label: 'Dominio I: Sistema Coordenado Cartesiano y Segmentos',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Fundamentos métricos en ℝ²: distancia euclidiana, clasificación analítica de polígonos, división de segmentos en una razón dada, baricentro y áreas por determinantes.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-distancia-poligonos',
        label: 'Plano Cartesiano, Distancia Euclidiana y Clasificación Analítica de Polígonos',
        level: 1,
        type: 'basic',
        requires: ['ag-d1'],
        description: 'Distancia entre dos puntos, perímetros y demostración analítica de triángulos (isósceles, equiláteros, rectángulos) y cuadriláteros notables.',
        xOffset: -36,
        subcategoryId: 1237,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-division-segmento',
        label: 'División de un Segmento en una Razón Dada, Punto Medio y Baricentro',
        level: 1,
        type: 'basic',
        requires: ['ag-d1'],
        description: 'Razón r = P₁P / PP₂ (interna y externa), trisección de segmentos, punto medio, extremos faltantes y baricentro del triángulo.',
        xOffset: 36,
        subcategoryId: 1238,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-areas-determinantes',
        label: 'Área de Polígonos por Coordenadas (Determinantes) y Colinealidad',
        level: 2,
        type: 'applied',
        requires: ['ag-distancia-poligonos', 'ag-division-segmento'],
        description: 'Fórmula de Gauss (shoelace / determinante) con orientación antihoraria, criterio de colinealidad por área nula y descomposición de polígonos.',
        xOffset: 0,
        subcategoryId: 1239,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: LA LÍNEA RECTA EN ℝ² (Lehmann Cap. III · Fuller Cap. 2 · Crítico)
    // ==========================================
    {
        id: 'ag-d2',
        label: 'Dominio II: La Línea Recta en el Plano ℝ²',
        level: 3.5,
        type: 'critical',
        requires: ['ag-areas-determinantes'],
        description: 'Estudio algebraico completo de la recta: inclinación, ángulo entre rectas, todas sus ecuaciones, forma normal de Hesse, distancias, bisectrices y haces.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-pendiente-angulo',
        label: 'Inclinación, Pendiente y Ángulo entre Dos Rectas',
        level: 4.5,
        type: 'basic',
        requires: ['ag-d2'],
        description: 'Ángulo de inclinación α, pendiente m = tan α, criterios de paralelismo y perpendicularidad, y ángulo dirigido tan θ = (m₂ − m₁)/(1 + m₁m₂).',
        xOffset: -36,
        subcategoryId: 1240,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-ecuaciones-recta',
        label: 'Ecuaciones de la Recta: Punto–Pendiente, Dos Puntos, Simétrica y General',
        level: 4.5,
        type: 'critical',
        requires: ['ag-d2'],
        description: 'Formas punto–pendiente, pendiente–intercepto, dos puntos, simétrica (x/a + y/b = 1) y general Ax + By + C = 0; conversiones e interceptos.',
        xOffset: 36,
        subcategoryId: 1241,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-hesse-distancias',
        label: 'Forma Normal de Hesse, Distancia Punto–Recta y entre Paralelas',
        level: 5.5,
        type: 'critical',
        requires: ['ag-pendiente-angulo', 'ag-ecuaciones-recta'],
        description: 'Forma normal x cos ω + y sin ω − p = 0, distancia dirigida y no dirigida de un punto a una recta y separación entre rectas paralelas.',
        xOffset: -55,
        subcategoryId: 1242,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-notables-bisectrices',
        label: 'Rectas y Puntos Notables del Triángulo (Analítico) y Ecuación de Bisectrices',
        level: 5.5,
        type: 'applied',
        requires: ['ag-pendiente-angulo', 'ag-ecuaciones-recta'],
        description: 'Mediatrices (circuncentro), alturas (ortocentro), medianas (baricentro), recta de Euler y ecuaciones analíticas de las bisectrices de ángulos.',
        xOffset: 0,
        subcategoryId: 1243,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-familias-rectas',
        label: 'Familias (Haces) de Rectas, Concurrencia y Modelado Geométrico',
        level: 5.5,
        type: 'applied',
        requires: ['ag-pendiente-angulo', 'ag-ecuaciones-recta'],
        description: 'Haces de rectas paralelas, concurrentes L₁ + kL₂ = 0, condiciones de concurrencia de tres rectas y modelado lineal geométrico.',
        xOffset: 55,
        subcategoryId: 1244,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: LUGARES GEOMÉTRICOS Y DISCUSIÓN DE CURVAS (Lehmann Cap. II)
    // ==========================================
    {
        id: 'ag-d3',
        label: 'Dominio III: Lugares Geométricos y Discusión de Curvas',
        level: 7.0,
        type: 'basic',
        requires: ['ag-hesse-distancias', 'ag-notables-bisectrices', 'ag-familias-rectas'],
        description: 'Los dos problemas fundamentales de la geometría analítica: traducir condiciones geométricas a ecuaciones y analizar curvas algebraicas antes de graficar.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-lugares-geometricos',
        label: 'Deducción de Ecuaciones de Lugares Geométricos en el Plano',
        level: 8.0,
        type: 'critical',
        requires: ['ag-d3'],
        description: 'Planteamiento algebraico de condiciones de equidistancia, razones de distancias, pendientes y ángulos que originan rectas, circunferencias y cónicas.',
        xOffset: -36,
        subcategoryId: 1245,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-discusion-curvas',
        label: 'Discusión de Curvas: Intersecciones, Simetrías, Extensión y Asíntotas',
        level: 8.0,
        type: 'applied',
        requires: ['ag-d3'],
        description: 'Análisis sistemático de una ecuación f(x, y) = 0: interceptos, simetría respecto a ejes y origen, dominio/rango (extensión) y asíntotas horizontales/verticales.',
        xOffset: 36,
        subcategoryId: 1246,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: LA CIRCUNFERENCIA (Lehmann Cap. IV · Kindle Cap. 4 · Crítico)
    // ==========================================
    {
        id: 'ag-d4',
        label: 'Dominio IV: La Circunferencia',
        level: 9.5,
        type: 'critical',
        requires: ['ag-lugares-geometricos', 'ag-discusion-curvas'],
        description: 'Geometría analítica de la circunferencia: forma ordinaria y general, casos degenerados, tangentes, normales, familias y eje radical.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-circ-canonica-ordinaria',
        label: 'Ecuación Canónica y Ordinaria de la Circunferencia bajo Condiciones Geométricas',
        level: 10.5,
        type: 'basic',
        requires: ['ag-d4'],
        description: 'Ecuaciones x² + y² = r² y (x − h)² + (y − k)² = r² a partir de extremos de diámetro, tangencia a ejes/rectas y paso por tres puntos.',
        xOffset: -36,
        subcategoryId: 1247,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-circ-general-degenerados',
        label: 'Ecuación General de la Circunferencia, Completación de Cuadrados y Casos Degenerados',
        level: 10.5,
        type: 'critical',
        requires: ['ag-d4'],
        description: 'Conversión de x² + y² + Dx + Ey + F = 0 a forma ordinaria, criterio D² + E² − 4F (real, punto o imaginaria) y posiciones relativas de puntos.',
        xOffset: 36,
        subcategoryId: 1248,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-circ-tangente-normal',
        label: 'Posiciones Relativas, Recta Tangente, Normal y Longitud de Tangente',
        level: 11.5,
        type: 'critical',
        requires: ['ag-circ-canonica-ordinaria', 'ag-circ-general-degenerados'],
        description: 'Intersección recta–circunferencia (secante, tangente, exterior), ecuación de tangente y normal, tangentes con pendiente dada y longitud desde punto exterior.',
        xOffset: -36,
        subcategoryId: 1249,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-circ-familias-radical',
        label: 'Familias de Circunferencias, Intersecciones, Ortogonalidad y Eje Radical',
        level: 11.5,
        type: 'applied',
        requires: ['ag-circ-canonica-ordinaria', 'ag-circ-general-degenerados'],
        description: 'Haces C₁ + kC₂ = 0, cuerda común, eje radical (k = −1), centro radical y condición de ortogonalidad entre dos circunferencias.',
        xOffset: 36,
        subcategoryId: 1250,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: LA PARÁBOLA (Lehmann Cap. VI · Stewart 11.1 · Crítico)
    // ==========================================
    {
        id: 'ag-d5',
        label: 'Dominio V: La Parábola',
        level: 13.0,
        type: 'critical',
        requires: ['ag-circ-tangente-normal', 'ag-circ-familias-radical'],
        description: 'Lugar geométrico equidistante del foco y la directriz: las cuatro orientaciones canónicas, ecuación general, tangentes y propiedad reflectora.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-parabola-origen',
        label: 'Parábola con Vértice en el Origen: Foco, Directriz, Lado Recto y Orientaciones',
        level: 14.0,
        type: 'basic',
        requires: ['ag-d5'],
        description: 'Ecuaciones y² = ±4px y x² = ±4py, parámetro focal p, directriz, longitud del lado recto |4p| y determinación geométrica de la ecuación.',
        xOffset: -36,
        subcategoryId: 1251,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-parabola-trasladada',
        label: 'Parábola Trasladada V(h, k) y Ecuación General (Completación de Cuadrados)',
        level: 14.0,
        type: 'critical',
        requires: ['ag-d5'],
        description: 'Ecuaciones ordinarias (y − k)² = 4p(x − h) y (x − h)² = 4p(y − k), paso desde la forma general Ax² + Dx + Ey + F = 0 o Cy² + Dx + Ey + F = 0.',
        xOffset: 36,
        subcategoryId: 1252,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-parabola-tangente-aplicaciones',
        label: 'Recta Tangente, Propiedad Reflectora y Aplicaciones de la Parábola',
        level: 15.0,
        type: 'applied',
        requires: ['ag-parabola-origen', 'ag-parabola-trasladada'],
        description: 'Ecuación de la tangente y normal, cuerda focal, antenas parabólicas, reflectores, puentes colgantes, arcos y trayectorias parabólicas.',
        xOffset: 0,
        subcategoryId: 1253,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: LA ELIPSE (Lehmann Cap. VII · Stewart 11.2 · Crítico)
    // ==========================================
    {
        id: 'ag-d6',
        label: 'Dominio VI: La Elipse',
        level: 16.5,
        type: 'critical',
        requires: ['ag-parabola-tangente-aplicaciones'],
        description: 'Lugar geométrico de suma constante de distancias a dos focos: semiejes, excentricidad, forma general, tangentes y aplicaciones orbitales y acústicas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-elipse-origen',
        label: 'Elipse con Centro en el Origen: Semiejes, Focos, Excentricidad y Lado Recto',
        level: 17.5,
        type: 'basic',
        requires: ['ag-d6'],
        description: 'Ecuación x²/a² + y²/b² = 1 (horizontal y vertical), relación a² = b² + c², excentricidad e = c/a ∈ (0, 1) y lado recto 2b²/a.',
        xOffset: -36,
        subcategoryId: 1254,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-elipse-trasladada',
        label: 'Elipse Trasladada C(h, k) y Ecuación General (Completación de Cuadrados)',
        level: 17.5,
        type: 'critical',
        requires: ['ag-d6'],
        description: 'Forma ordinaria con centro (h, k), conversión desde Ax² + Cy² + Dx + Ey + F = 0 (AC > 0) y casos degenerados (punto o conjunto vacío).',
        xOffset: 36,
        subcategoryId: 1255,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-elipse-tangente-aplicaciones',
        label: 'Tangentes, Propiedad Focal y Aplicaciones de la Elipse',
        level: 18.5,
        type: 'applied',
        requires: ['ag-elipse-origen', 'ag-elipse-trasladada'],
        description: 'Recta tangente en un punto o con pendiente dada, propiedad óptica/acústica focal, órbitas de Kepler (perihelio/afelio), litotricia y arcos semielípticos.',
        xOffset: 0,
        subcategoryId: 1256,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: LA HIPÉRBOLA (Lehmann Cap. VIII · Stewart 11.3 · Crítico)
    // ==========================================
    {
        id: 'ag-d7',
        label: 'Dominio VII: La Hipérbola',
        level: 20.0,
        type: 'critical',
        requires: ['ag-elipse-tangente-aplicaciones'],
        description: 'Lugar geométrico de diferencia constante de distancias a dos focos: asíntotas, hipérbola equilátera, conjugadas, forma general y triangulación hiperbólica.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-hiperbola-origen',
        label: 'Hipérbola con Centro en el Origen: Vértices, Focos, Asíntotas y Equilátera',
        level: 21.0,
        type: 'basic',
        requires: ['ag-d7'],
        description: 'Ecuación x²/a² − y²/b² = 1 (y vertical), relación c² = a² + b², e = c/a > 1, lado recto 2b²/a, asíntotas y hipérbola equilátera (x² − y² = a², xy = k).',
        xOffset: -36,
        subcategoryId: 1257,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-hiperbola-trasladada',
        label: 'Hipérbola Trasladada C(h, k), Ecuación General e Hipérbolas Conjugadas',
        level: 21.0,
        type: 'critical',
        requires: ['ag-d7'],
        description: 'Conversión de Ax² + Cy² + Dx + Ey + F = 0 (AC < 0), identificación de ejes transverso/conjugado, asíntotas trasladadas e hipérbolas conjugadas.',
        xOffset: 36,
        subcategoryId: 1258,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-hiperbola-tangente-aplicaciones',
        label: 'Tangentes, Propiedad Reflectora y Aplicaciones de la Hipérbola',
        level: 22.0,
        type: 'applied',
        requires: ['ag-hiperbola-origen', 'ag-hiperbola-trasladada'],
        description: 'Tangentes y asíntotas como límites, propiedad reflectora (telescopio Cassegrain), navegación hiperbólica LORAN, torres de enfriamiento y ondas sónicas.',
        xOffset: 0,
        subcategoryId: 1259,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: TRANSFORMACIONES, ECUACIÓN GENERAL DE 2.º GRADO Y UNIFICACIÓN (Lehmann Caps. V, IX–XI)
    // ==========================================
    {
        id: 'ag-d8',
        label: 'Dominio VIII: Ecuación General de 2.º Grado y Unificación',
        level: 23.5,
        type: 'critical',
        requires: ['ag-hiperbola-tangente-aplicaciones'],
        description: 'Síntesis suprema de la geometría plana: traslación y rotación de ejes, eliminación de Bxy, discriminante B² − 4AC, cónicas polares y paramétricas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-traslacion-ejes',
        label: 'Traslación de Ejes y Simplificación de Ecuaciones Algebraicas',
        level: 24.5,
        type: 'basic',
        requires: ['ag-d8'],
        description: 'Ecuaciones de transformación x = x\' + h, y = y\' + k para eliminar términos lineales y simplificar curvas y polinomios en el plano.',
        xOffset: -36,
        subcategoryId: 1260,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-rotacion-ejes',
        label: 'Rotación de Ejes y Eliminación del Término Mixto Bxy',
        level: 24.5,
        type: 'critical',
        requires: ['ag-d8'],
        description: 'Transformación ortogonal (x, y) ↔ (x\', y\') con ángulo θ, condición cot 2θ = (A − C)/B, ángulos exactos (30°, 45°, 60°) y fórmulas de ángulo medio.',
        xOffset: 36,
        subcategoryId: 1261,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-discriminante-invariantes',
        label: 'Clasificación General de Cónicas: Discriminante (B² − 4AC), Invariantes y Degeneradas',
        level: 25.5,
        type: 'critical',
        requires: ['ag-traslacion-ejes', 'ag-rotacion-ejes'],
        description: 'Invariantes A + C y B² − 4AC bajo rotación, clasificación género elíptico/parabólico/hiperbólico y detección de cónicas degeneradas (rectas, punto, vacío).',
        xOffset: -36,
        subcategoryId: 1262,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-unificada-polares-parametricas',
        label: 'Definición Unificada Foco–Directriz y Cónicas en Polares y Paramétricas',
        level: 25.5,
        type: 'applied',
        requires: ['ag-traslacion-ejes', 'ag-rotacion-ejes'],
        description: 'Propiedad universal PF/PD = e, ecuación polar r = ed/(1 ± e cos θ) / sin θ, parametrizaciones clásicas de cónicas y eliminación del parámetro.',
        xOffset: 36,
        subcategoryId: 1263,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: GEOMETRÍA ANALÍTICA DEL ESPACIO ℝ³ (Lehmann Caps. XIII–XVI)
    // ==========================================
    {
        id: 'ag-d9',
        label: 'Dominio IX: Geometría Analítica del Espacio ℝ³',
        level: 27.0,
        type: 'applied',
        requires: ['ag-discriminante-invariantes', 'ag-unificada-polares-parametricas'],
        description: 'Puente formal hacia Cálculo Multivariado y Álgebra Lineal: coordenadas 3D, cosenos directores, plano, recta espacial, esfera, cilindros y cuádricas por trazas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'ag-r3-distancia-cosenos',
        label: 'Sistema Coordenado en ℝ³, Distancia, Punto Medio y Cosenos Directores',
        level: 28.0,
        type: 'basic',
        requires: ['ag-d9'],
        description: 'Octantes en ℝ³, distancia y división de segmentos espaciales, números y cosenos directores (cos²α + cos²β + cos²γ = 1) y ángulo entre dos rectas.',
        xOffset: -55,
        subcategoryId: 1264,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-r3-plano-recta',
        label: 'El Plano y la Recta en el Espacio ℝ³: Ecuaciones, Ángulos y Distancias',
        level: 28.0,
        type: 'critical',
        requires: ['ag-d9'],
        description: 'Ecuación general Ax + By + Cz + D = 0, forma normal, formas paramétrica y simétrica de la recta en ℝ³, intersecciones y distancia punto–plano.',
        xOffset: 0,
        subcategoryId: 1265,
        behavior: 'quiz_list'
    },
    {
        id: 'ag-r3-esfera-cuadricas',
        label: 'La Esfera, Superficies Cilíndricas y Cuádricas Elementales por Trazas',
        level: 28.0,
        type: 'evaluation',
        requires: ['ag-d9'],
        description: 'Ecuación ordinaria y general de la esfera, planos tangentes, cilindros, superficies de revolución y reconocimiento de cuádricas por sus trazas 2D.',
        xOffset: 55,
        subcategoryId: 1266,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN GEOMETRÍA ANALÍTICA (DESVINCULADA)
    // ==========================================
    {
        id: 'ag-mastery',
        label: 'Maestría Integral en Geometría Analítica',
        level: 29.6,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Geometría Analítica: integra segmentos, recta y forma normal de Hesse, lugares geométricos, circunferencia, parábola, elipse, hipérbola, rotación de ejes, discriminante B² − 4AC, cónicas polares y espacio ℝ³.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
