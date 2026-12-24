import { ArithmeticNode } from './arithmetic-map-data';

export const physicsMechanicsMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: MEDICIONES, MODELADO Y ÁLGEBRA VECTORIAL (MIT 8.01 · OpenStax Caps. 1–2 · Sears Caps. 1)
    // ==========================================
    {
        id: 'fm-d1',
        label: 'Dominio I: Mediciones, Modelado y Vectores',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Fundamentos cuantitativos de la física universitaria: Sistema Internacional, análisis dimensional, teoría de errores y álgebra vectorial en 2D y 3D.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-unidades-dimensional',
        label: 'Unidades del SI, Análisis Dimensional y Conversiones',
        level: 1,
        type: 'basic',
        requires: ['fm-d1'],
        description: 'Homogeneidad dimensional, despeje de unidades de constantes físicas, prefijos del Sistema Internacional y factores de conversión.',
        xOffset: -30,
        subcategoryId: 1066,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-cifras-errores',
        label: 'Cifras Significativas, Incertidumbre y Estimación',
        level: 1,
        type: 'basic',
        requires: ['fm-d1'],
        description: 'Exactitud vs. precisión, propagación básica de errores experimentales, cifras significativas y estimación de órdenes de magnitud (problemas de Fermi).',
        xOffset: 30,
        subcategoryId: 1067,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-vectores-2d-3d',
        label: 'Álgebra Vectorial en 2D y 3D: Componentes, Punto y Cruz',
        level: 2,
        type: 'critical',
        requires: ['fm-unidades-dimensional', 'fm-cifras-errores'],
        description: 'Descomposición trigonométrica, vectores unitarios î, ĵ, k̂, suma analítica y gráfica, producto escalar, ángulo entre vectores, producto vectorial y regla de la mano derecha.',
        xOffset: 0,
        subcategoryId: 55,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: CINEMÁTICA UNIDIMENSIONAL (OpenStax Cap. 3 · Sears Cap. 2)
    // ==========================================
    {
        id: 'fm-d2',
        label: 'Dominio II: Cinemática Unidimensional',
        level: 3.5,
        type: 'critical',
        requires: ['fm-vectores-2d-3d'],
        description: 'Descripción del movimiento rectilíneo mediante gráficas, ecuaciones de aceleración constante, caída libre y cálculo diferencial e integral.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-graficas-cinematica',
        label: 'Posición, Velocidad y Aceleración: Gráficas (x-t, v-t, a-t)',
        level: 4.5,
        type: 'critical',
        requires: ['fm-d2'],
        description: 'Desplazamiento vs. distancia recorrida, pendiente instantánea, área bajo las curvas v-t y a-t, cambios de sentido e interpretación física.',
        xOffset: -55,
        subcategoryId: 1068,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-mru-encuentros',
        label: 'Movimiento Rectilíneo Uniforme (MRU) y Encuentros',
        level: 4.5,
        type: 'basic',
        requires: ['fm-d2'],
        description: 'Ecuaciones lineales de posición, persecución, cruces en sentido opuesto, velocidad media vs. rapidez media y movimiento por tramos.',
        xOffset: 55,
        subcategoryId: 1069,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-mrua-caida-libre',
        label: 'MRUA y Caída Libre',
        level: 5.5,
        type: 'critical',
        requires: ['fm-graficas-cinematica', 'fm-mru-encuentros'],
        description: 'Ecuaciones cinemáticas de aceleración constante, frenado, lanzamiento vertical hacia arriba, caída libre y encuentros verticales.',
        xOffset: -55,
        subcategoryId: 56,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-cinematica-1d-calculo',
        label: 'Cinemática 1D con Cálculo: Aceleración Variable a(t), a(v), a(x)',
        level: 5.5,
        type: 'applied',
        requires: ['fm-graficas-cinematica', 'fm-mrua-caida-libre'],
        description: 'Derivación e integración de funciones de posición, velocidad y aceleración, condiciones iniciales y regla de la cadena a = v dv/dx.',
        xOffset: 55,
        subcategoryId: 1070,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: CINEMÁTICA EN DOS Y TRES DIMENSIONES (OpenStax Cap. 4 · Sears Cap. 3)
    // ==========================================
    {
        id: 'fm-d3',
        label: 'Dominio III: Cinemática en 2D y 3D',
        level: 7,
        type: 'critical',
        requires: ['fm-mrua-caida-libre', 'fm-cinematica-1d-calculo'],
        description: 'Movimiento en el plano y el espacio: cálculo vectorial cinemático, proyectiles con obstáculos, movimiento circular, poleas enlazadas y movimiento relativo.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-cinematica-vectorial-2d',
        label: 'Cinemática Vectorial en 2D y 3D con Cálculo',
        level: 8,
        type: 'basic',
        requires: ['fm-d3'],
        description: 'Vectores de posición r(t), velocidad v(t) y aceleración a(t), eliminación del parámetro para ecuación de la trayectoria e integración vectorial.',
        xOffset: -55,
        subcategoryId: 1071,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-proyectiles',
        label: 'Movimiento de Proyectiles: Oblicuo, Acantilados y Rebotes',
        level: 8,
        type: 'critical',
        requires: ['fm-d3'],
        description: 'Alcance, altura máxima, lanzamiento desde acantilados, choque contra paredes, rebotes elásticos y proyectiles sobre planos inclinados.',
        xOffset: 55,
        subcategoryId: 60,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-movimiento-circular',
        label: 'Movimiento Circular (MCU/MCUA), a_t, a_n y Poleas Enlazadas',
        level: 9,
        type: 'critical',
        requires: ['fm-cinematica-vectorial-2d'],
        description: 'Aceleración centrípeta y tangencial, aceleración total, aceleración angular variable α(t) y transmisión de giro por correas o poleas (ω₁D₁ = ω₂D₂).',
        xOffset: -55,
        subcategoryId: 1072,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-movimiento-relativo',
        label: 'Movimiento Relativo y Transformaciones de Galileo',
        level: 9,
        type: 'applied',
        requires: ['fm-cinematica-vectorial-2d', 'fm-proyectiles'],
        description: 'Velocidad y aceleración relativa entre observadores inerciales, cruce de ríos con corriente, navegación aérea con viento cruzado e intercepciones.',
        xOffset: 55,
        subcategoryId: 1073,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: LEYES DE NEWTON Y DINÁMICA DE LA PARTÍCULA (OpenStax Caps. 5–6 · Sears Caps. 4–5)
    // ==========================================
    {
        id: 'fm-d4',
        label: 'Dominio IV: Leyes de Newton y Dinámica de la Partícula',
        level: 10.5,
        type: 'critical',
        requires: ['fm-movimiento-circular', 'fm-movimiento-relativo'],
        description: 'Corazón de la mecánica newtoniana: diagramas de cuerpo libre, equilibrio de partículas, fricción crítica, poleas móviles con ligaduras, dinámica circular y marcos no inerciales.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-leyes-newton-dcl',
        label: 'Leyes de Newton, Fuerzas y Diagramas de Cuerpo Libre (DCL)',
        level: 11.5,
        type: 'critical',
        requires: ['fm-d4'],
        description: 'Inercia, masa vs. peso, pares acción-reacción (3.ª Ley), normal, tensión y construcción rigurosa de diagramas de cuerpo libre en sistemas compuestos.',
        xOffset: -55,
        subcategoryId: 61,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-equilibrio-particula',
        label: 'Equilibrio Traslacional de la Partícula y Cables',
        level: 11.5,
        type: 'basic',
        requires: ['fm-d4'],
        description: 'Primera ley de Newton en 2D y 3D (ΣF = 0), nudos con cuerdas a ángulos asimétricos, soporte de cargas y optimización del ángulo para tensión mínima.',
        xOffset: 55,
        subcategoryId: 1074,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-dinamica-sin-friccion',
        label: 'Dinámica sin Fricción: Planos, Bloques en Contacto y Hooke',
        level: 12.5,
        type: 'basic',
        requires: ['fm-leyes-newton-dcl', 'fm-equilibrio-particula'],
        description: 'Segunda ley de Newton en planos lisos, fuerzas de contacto interno entre bloques empujados, peso aparente en ascensores y ley de Hooke F = -kx.',
        xOffset: -55,
        subcategoryId: 1075,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-friccion-bloques',
        label: 'Fricción Estática y Cinética: Movimiento Inminente y Apilados',
        level: 12.5,
        type: 'critical',
        requires: ['fm-leyes-newton-dcl', 'fm-dinamica-sin-friccion'],
        description: 'Rozamiento estático límite y cinético, rangos de equilibrio (m_mín ≤ m ≤ m_máx), fuerza máxima sin deslizamiento relativo entre bloques y verificación del sentido de movimiento.',
        xOffset: 55,
        subcategoryId: 1076,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-poleas-restricciones',
        label: 'Sistemas Acoplados, Poleas Móviles y Restricciones de Cuerda',
        level: 13.5,
        type: 'critical',
        requires: ['fm-dinamica-sin-friccion', 'fm-friccion-bloques'],
        description: 'Máquinas de Atwood simples y compuestas, poleas móviles (T_B = 2T_A, a_B = a_A/2), ecuaciones de ligadura de cuerda, dobles cuñas y bloques con fricción acoplados.',
        xOffset: -55,
        subcategoryId: 1077,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-dinamica-circular-no-inercial',
        label: 'Dinámica Circular (Peralte, Péndulo Cónico) y Marcos No Inerciales',
        level: 13.5,
        type: 'applied',
        requires: ['fm-friccion-bloques', 'fm-poleas-restricciones'],
        description: 'Péndulo cónico, masa con doble cuerda en varilla giratoria, curvas peraltadas con fricción (positivo y negativo), rizo vertical y fuerzas de inercia en carretones acelerados.',
        xOffset: 55,
        subcategoryId: 1078,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: TRABAJO, ENERGÍA Y POTENCIA (OpenStax Caps. 7–8 · Sears Caps. 6–7)
    // ==========================================
    {
        id: 'fm-d5',
        label: 'Dominio V: Trabajo, Energía y Potencia',
        level: 15,
        type: 'critical',
        requires: ['fm-poleas-restricciones', 'fm-dinamica-circular-no-inercial'],
        description: 'Formulación energética de la mecánica: trabajo de fuerzas variables, energía potencial, diagramas U(x), conservación con fuerzas no conservativas y potencia.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-trabajo-energia-cinetica',
        label: 'Trabajo (Constante y Variable) y Teorema Trabajo–Energía',
        level: 16,
        type: 'basic',
        requires: ['fm-d5'],
        description: 'Trabajo como producto escalar W = F·Δr, integración de fuerzas variables y resortes, área bajo gráficas F(x) y teorema W_neto = ΔK.',
        xOffset: -55,
        subcategoryId: 62,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-energia-potencial-ux',
        label: 'Fuerzas Conservativas, Energía Potencial y Curvas U(x)',
        level: 16,
        type: 'critical',
        requires: ['fm-d5'],
        description: 'Energía potencial gravitacional y elástica, independencia de trayectoria, fuerza como gradiente F_x = -dU/dx, equilibrios estables/inestables y puntos de retorno.',
        xOffset: 55,
        subcategoryId: 1079,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-conservacion-energia',
        label: 'Conservación de Energía Mecánica y Fricción (W_nc)',
        level: 17,
        type: 'critical',
        requires: ['fm-trabajo-energia-cinetica', 'fm-energia-potencial-ux'],
        description: 'Conservación de K + U en pistas curvas, bucles y resortes en planos inclinados, y balance energético con pérdidas térmicas por fricción (W_nc = ΔE_mec).',
        xOffset: -55,
        subcategoryId: 63,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-potencia-eficiencia',
        label: 'Potencia Mecánica, Eficiencia y Sistemas Acoplados',
        level: 17,
        type: 'applied',
        requires: ['fm-conservacion-energia'],
        description: 'Potencia media e instantánea P = dW/dt = F·v, rendimiento de motores, ascensores y resolución energética de sistemas de bloques y poleas.',
        xOffset: 55,
        subcategoryId: 1080,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: SISTEMAS DE PARTÍCULAS, IMPULSO Y MOMENTO LINEAL (OpenStax Cap. 9 · Sears Cap. 8)
    // ==========================================
    {
        id: 'fm-d6',
        label: 'Dominio VI: Sistemas de Partículas, Impulso y Colisiones',
        level: 18.5,
        type: 'critical',
        requires: ['fm-conservacion-energia', 'fm-potencia-eficiencia'],
        description: 'Dinámica colectiva de conjuntos de masa: centro de masa, impulso mecánico, conservación del momento lineal, colisiones 1D/2D y propulsión de masa variable.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-centro-de-masa',
        label: 'Centro de Masa (Discreto y Continuo) y Movimiento del CM',
        level: 19.5,
        type: 'basic',
        requires: ['fm-d6'],
        description: 'Cálculo del centro de masa por suma discreta e integración continua, simetría, láminas con huecos y ecuación global ΣF_ext = M a_cm.',
        xOffset: -55,
        subcategoryId: 1081,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-impulso-momento',
        label: 'Impulso Mecánico, Momento Lineal y Fuerzas de Impacto',
        level: 19.5,
        type: 'basic',
        requires: ['fm-d6'],
        description: 'Teorema impulso–momento lineal J = ∫F dt = Δp, área bajo curvas fuerza–tiempo y cálculo de fuerzas medias en choques y rebotes.',
        xOffset: 55,
        subcategoryId: 1082,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-conservacion-momento-cohetes',
        label: 'Conservación del Momento, Explosiones y Cohetes',
        level: 20.5,
        type: 'critical',
        requires: ['fm-centro-de-masa', 'fm-impulso-momento'],
        description: 'Sistemas aislados, retroceso, fragmentación en 1D y 2D, flujos continuos de masa y propulsión de cohetes (ecuación de Tsiolkovski).',
        xOffset: -55,
        subcategoryId: 1083,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-colisiones-1d-2d',
        label: 'Colisiones Elásticas, Inelásticas y Péndulo Balístico (1D y 2D)',
        level: 20.5,
        type: 'critical',
        requires: ['fm-impulso-momento', 'fm-conservacion-momento-cohetes'],
        description: 'Choques elásticos, inelásticos y perfectamente inelásticos, coeficiente de restitución e, péndulo balístico y dispersión bidimensional.',
        xOffset: 55,
        subcategoryId: 64,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: CINEMÁTICA Y DINÁMICA DEL CUERPO RÍGIDO (OpenStax Cap. 10 · Sears Caps. 9–10)
    // ==========================================
    {
        id: 'fm-d7',
        label: 'Dominio VII: Cinemática y Dinámica del Cuerpo Rígido',
        level: 22,
        type: 'critical',
        requires: ['fm-conservacion-momento-cohetes', 'fm-colisiones-1d-2d'],
        description: 'El espejo rotacional de la mecánica: cinemática angular, momento de inercia, teorema de Steiner, torque, poleas reales con masa y movimiento de rodadura.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-cinematica-rotacional',
        label: 'Cinemática Rotacional (θ, ω, α) y Relación Lineal–Angular',
        level: 23,
        type: 'basic',
        requires: ['fm-d7'],
        description: 'Variables angulares con aceleración constante y variable, número de vueltas, relación v = ωr, a_t = αr, a_c = ω²r y acoplamiento de ejes.',
        xOffset: -55,
        subcategoryId: 65,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-momento-inercia-steiner',
        label: 'Momento de Inercia, Integración y Teorema de Steiner',
        level: 23,
        type: 'critical',
        requires: ['fm-d7'],
        description: 'Cálculo de I = Σm_i r_i² e integrales para varillas, discos, cilindros y esferas, teorema de ejes paralelos (I = I_cm + Md²) y cuerpos compuestos.',
        xOffset: 55,
        subcategoryId: 1084,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-torque-newton-rotacional',
        label: 'Torque y Segunda Ley de Newton para la Rotación (Στ = Iα)',
        level: 24,
        type: 'critical',
        requires: ['fm-cinematica-rotacional', 'fm-momento-inercia-steiner'],
        description: 'Definición vectorial τ = r × F, brazo de palanca, convención de signos y dinámica rotacional alrededor de eje fijo Στ = Iα.',
        xOffset: -55,
        subcategoryId: 1085,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-poleas-reales-energia-rot',
        label: 'Poleas Reales con Masa, Atwood Rotacional y Energía Rotacional',
        level: 24,
        type: 'critical',
        requires: ['fm-momento-inercia-steiner', 'fm-torque-newton-rotacional'],
        description: 'Tensiones distintas T₁ ≠ T₂ en poleas con inercia, sistemas bloque–polea real, energía cinética rotacional K = ½Iω² y trabajo de un torque.',
        xOffset: 55,
        subcategoryId: 1086,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-rodadura-pura-yoyo',
        label: 'Movimiento de Rodadura Pura, con Deslizamiento y Yo-Yo',
        level: 25,
        type: 'applied',
        requires: ['fm-torque-newton-rotacional', 'fm-poleas-reales-energia-rot'],
        description: 'Condición v_cm = ωR, energía combinada traslación + rotación, carrera de sólidos en planos inclinados, fricción estática mínima para no patinar y yo-yo.',
        xOffset: 0,
        subcategoryId: 1087,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: MOMENTO ANGULAR Y CONSERVACIÓN (OpenStax Cap. 11 · Sears Cap. 10)
    // ==========================================
    {
        id: 'fm-d8',
        label: 'Dominio VIII: Momento Angular y Conservación',
        level: 26.5,
        type: 'critical',
        requires: ['fm-rodadura-pura-yoyo'],
        description: 'Naturaleza vectorial del momento angular, conservación en sistemas con inercia variable, colisiones con barras pivotadas y dinámica giroscópica.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-momento-angular-def',
        label: 'Momento Angular de una Partícula y de un Cuerpo Rígido',
        level: 27.5,
        type: 'basic',
        requires: ['fm-d8'],
        description: 'Definición vectorial L = r × p, momento angular axial L = Iω, relación τ_neto = dL/dt y dirección por regla de la mano derecha.',
        xOffset: -55,
        subcategoryId: 1088,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-conservacion-momento-angular',
        label: 'Conservación del Momento Angular y Colisiones Rotacionales',
        level: 27.5,
        type: 'critical',
        requires: ['fm-d8'],
        description: 'Conservación de L con momento de inercia variable (plataforma/patinador), acoplamiento de discos coaxiales y choques de proyectiles contra barras pivotadas.',
        xOffset: 55,
        subcategoryId: 66,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-giroscopios-precesion',
        label: 'Dinámica Giroscópica y Precesión',
        level: 28.5,
        type: 'applied',
        requires: ['fm-momento-angular-def', 'fm-conservacion-momento-angular'],
        description: 'Torque perpendicular al momento angular, cambio de dirección de L, rapidez angular de precesión Ω = Mgr/(Iω) y estabilidad giroscópica.',
        xOffset: 0,
        subcategoryId: 1089,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: EQUILIBRIO ESTÁTICO, MÁQUINAS SIMPLES Y ELASTICIDAD (OpenStax Cap. 12 · Sears Cap. 11 · Hibbeler)
    // ==========================================
    {
        id: 'fm-d9',
        label: 'Dominio IX: Equilibrio Estático, Máquinas Simples y Elasticidad',
        level: 30,
        type: 'critical',
        requires: ['fm-giroscopios-precesion'],
        description: 'Estática de ingeniería: equilibrio de cuerpos rígidos, palancas compuestas, polipastos, tornos, vigas, escaleras, grúas y elasticidad de materiales.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-equilibrio-cuerpo-rigido',
        label: 'Condiciones de Equilibrio de Cuerpo Rígido y Centro de Gravedad',
        level: 31,
        type: 'critical',
        requires: ['fm-d9'],
        description: 'Ecuaciones ΣF = 0 y Στ = 0, elección óptima del eje de momentos, centro de gravedad, estabilidad y vuelco vs. deslizamiento.',
        xOffset: -55,
        subcategoryId: 67,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-maquinas-simples-mecanismos',
        label: 'Máquinas Simples y Mecanismos: Palancas, Polipastos y Tornos',
        level: 31,
        type: 'applied',
        requires: ['fm-d9'],
        description: 'Ley de la palanca (géneros 1, 2 y 3, palancas compuestas con biela), ventaja mecánica en polipastos (P = R/2^N, fuerza en ganchos), tornos (P·m = R·r) y mecanismos combinados.',
        xOffset: 55,
        subcategoryId: 1090,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-estatica-estructuras',
        label: 'Estática de Estructuras: Vigas, Escaleras, Grúas y Barras',
        level: 32,
        type: 'critical',
        requires: ['fm-equilibrio-cuerpo-rigido', 'fm-maquinas-simples-mecanismos'],
        description: 'Reacciones en pasadores y rodillos, equilibrio de escaleras con fricción, grúas con cable tensor, barras apoyadas y análisis básico de estructuras.',
        xOffset: -55,
        subcategoryId: 1091,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-elasticidad-solidos',
        label: 'Elasticidad de Sólidos: Esfuerzo, Deformación y Módulos',
        level: 32,
        type: 'basic',
        requires: ['fm-equilibrio-cuerpo-rigido'],
        description: 'Esfuerzo normal y cortante, deformación unitaria, módulo de Young (Y), módulo de corte (S), módulo de volumen (B), ley de Hooke en sólidos y rotura.',
        xOffset: 55,
        subcategoryId: 1092,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO X: GRAVITACIÓN UNIVERSAL Y MECÁNICA ORBITAL (OpenStax Cap. 13 · Sears Cap. 13)
    // ==========================================
    {
        id: 'fm-d10',
        label: 'Dominio X: Gravitación Universal y Mecánica Orbital',
        level: 33.5,
        type: 'basic',
        requires: ['fm-estatica-estructuras', 'fm-elasticidad-solidos'],
        description: 'Síntesis astronómica de las leyes de Newton, energía y momento angular: gravitación universal, velocidad de escape, satélites y leyes de Kepler.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-gravitacion-universal',
        label: 'Ley de Gravitación Universal y Campo Gravitacional',
        level: 34.5,
        type: 'basic',
        requires: ['fm-d10'],
        description: 'Fuerza gravitacional F = Gm₁m₂/r², superposición vectorial en sistemas de múltiples cuerpos (Tierra-Luna-Sol), variación de g(h) y teorema del cascarón.',
        xOffset: -55,
        subcategoryId: 1093,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-energia-escape-satelites',
        label: 'Energía Potencial Gravitacional, Escape y Satélites',
        level: 34.5,
        type: 'critical',
        requires: ['fm-d10'],
        description: 'Potencial U = -GMm/r, velocidad de escape, velocidad orbital circular, satélites geoestacionarios y energía mecánica total de órbitas ligadas.',
        xOffset: 55,
        subcategoryId: 1094,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-leyes-kepler-orbitas',
        label: 'Leyes de Kepler y Dinámica de Órbitas Elípticas',
        level: 35.5,
        type: 'applied',
        requires: ['fm-gravitacion-universal', 'fm-energia-escape-satelites'],
        description: 'Órbitas elípticas, perihelio y afelio, conservación de energía y momento angular orbital (segunda ley) y tercera ley de Kepler T² = (4π²/GM)a³.',
        xOffset: 0,
        subcategoryId: 1095,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO XI: OSCILACIONES MECÁNICAS (OpenStax Cap. 15 · Sears Cap. 14)
    // ==========================================
    {
        id: 'fm-d11',
        label: 'Dominio XI: Oscilaciones Mecánicas (MAS)',
        level: 37,
        type: 'critical',
        requires: ['fm-leyes-kepler-orbitas'],
        description: 'Cierre maestro de la mecánica clásica y puente hacia Ondas y Ecuaciones Diferenciales: movimiento armónico simple, péndulos físicos y resonancia.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fm-mas-masa-resorte',
        label: 'Movimiento Armónico Simple (MAS): Sistema Masa–Resorte',
        level: 38,
        type: 'critical',
        requires: ['fm-d11'],
        description: 'Ecuación x(t) = A cos(ωt + φ), frecuencia angular ω = √(k/m), energía del oscilador armónico y combinaciones de resortes en serie y paralelo.',
        xOffset: -55,
        subcategoryId: 1096,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-pendulos-simple-fisico',
        label: 'Péndulo Simple, Péndulo Físico y Péndulo de Torsión',
        level: 38,
        type: 'basic',
        requires: ['fm-d11'],
        description: 'Aproximación de ángulos pequeños, período del péndulo simple, péndulo físico compuesto T = 2π√(I/mgd) y péndulo de torsión.',
        xOffset: 55,
        subcategoryId: 1097,
        behavior: 'quiz_list'
    },
    {
        id: 'fm-oscilaciones-amortiguadas-resonancia',
        label: 'Oscilaciones Amortiguadas, Forzadas y Resonancia Mecánica',
        level: 39,
        type: 'applied',
        requires: ['fm-mas-masa-resorte', 'fm-pendulos-simple-fisico'],
        description: 'Regímenes subcrítico, crítico y sobreamortiguado, amplitud estacionaria en osciladores forzados, resonancia mecánica y puente a Ecuaciones Diferenciales.',
        xOffset: 0,
        subcategoryId: 1098,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN FÍSICA MECÁNICA (DESVINCULADA)
    // ==========================================
    {
        id: 'fm-mastery',
        label: 'Maestría Integral en Física Mecánica',
        level: 40.6,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Física Mecánica: integra vectores, cinemática 1D–3D, leyes de Newton, energía, momento lineal, rotación, momento angular, estática, elasticidad, gravitación y oscilaciones.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
