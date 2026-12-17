import { ArithmeticNode } from './arithmetic-map-data';

export const trigonometryMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: MEDICIÓN ANGULAR Y GEOMETRÍA CIRCULAR (10° — FUNDAMENTOS)
    // ==========================================
    {
        id: 'trig-d1',
        label: 'Dominio I: Medición Angular y Geometría Circular',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Fundamentos geométricos de la trigonometría: Pitágoras, triángulos notables, sistemas angular sexagesimal/radianes y cinemática circular.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-pitagoras-notables',
        label: 'Pitágoras y Triángulos Rectángulos Notables',
        level: 1,
        type: 'basic',
        requires: ['trig-d1'],
        description: 'Teorema de Pitágoras, racionalización de radicales y proporciones exactas en triángulos 30°-60°-90° y 45°-45°-90°.',
        xOffset: -30,
        subcategoryId: 1008,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-angulos-conversiones',
        label: 'Ángulos en Posición Estándar, DMS y Radianes',
        level: 1,
        type: 'basic',
        requires: ['trig-d1'],
        description: 'Posición estándar, rotación positiva/negativa, grados-minutos-segundos (DMS), conversión grados ↔ radianes y ángulos coterminales.',
        xOffset: 30,
        subcategoryId: 149,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-arcos-sectores-velocidad',
        label: 'Longitud de Arco, Área de Sector y Cinemática Angular',
        level: 2,
        type: 'applied',
        requires: ['trig-pitagoras-notables', 'trig-angulos-conversiones'],
        description: 'Cálculo de longitud de arco (s = rθ), área de sector circular (A = ½r²θ), velocidad angular (ω) y velocidad lineal (v = rω).',
        xOffset: 0,
        subcategoryId: 1009,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: TRIGONOMETRÍA DEL TRIÁNGULO RECTÁNGULO (10° — NÚCLEO)
    // ==========================================
    {
        id: 'trig-d2',
        label: 'Dominio II: Trigonometría del Triángulo Rectángulo',
        level: 3.6,
        type: 'basic',
        requires: ['trig-arcos-sectores-velocidad'],
        description: 'Las seis razones trigonométricas en el triángulo rectángulo, valores exactos y resolución de problemas reales de medición.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-razones-rectangulo',
        label: 'Las Seis Razones Trigonométricas y Valores Exactos',
        level: 4.6,
        type: 'critical',
        requires: ['trig-d2'],
        description: 'Seno, coseno, tangente y sus recíprocas (csc, sec, cot), cofunciones y valores exactos para ángulos notables (0°, 30°, 45°, 60°, 90°).',
        xOffset: -55,
        subcategoryId: 168,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-aplicaciones-rectangulo',
        label: 'Resolución de Triángulos Rectángulos: Elevación, Depresión y Rumbos',
        level: 4.6,
        type: 'applied',
        requires: ['trig-d2'],
        description: 'Resolución completa de triángulos rectángulos y aplicaciones contextualizadas: ángulos de elevación, depresión, rumbos y navegación.',
        xOffset: 55,
        subcategoryId: 1010,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: EL CÍRCULO UNITARIO Y FUNCIONES CIRCULARES (10° → PRE-CÁLCULO)
    // ==========================================
    {
        id: 'trig-d3',
        label: 'Dominio III: El Círculo Unitario y Funciones Circulares',
        level: 5.8,
        type: 'basic',
        requires: ['trig-razones-rectangulo', 'trig-aplicaciones-rectangulo'],
        description: 'Extensión de las razones trigonométricas a cualquier ángulo real mediante la circunferencia unitaria y el plano cartesiano.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-circulo-unitario',
        label: 'El Círculo Unitario: Seno, Coseno, Cuadrantales y Paridad',
        level: 6.8,
        type: 'critical',
        requires: ['trig-d3'],
        description: 'Coordenadas (x, y) = (cos t, sen t), ángulos cuadrantales, identidad pitagórica fundamental, periodicidad y paridad par/impar.',
        xOffset: -55,
        subcategoryId: 150,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-cualquier-angulo',
        label: 'Ángulos en Cualquier Cuadrante, Signos (ASTC) y Ángulo de Referencia',
        level: 6.8,
        type: 'critical',
        requires: ['trig-d3'],
        description: 'Evaluación trigonométrica para cualquier ángulo en ℝ², regla de signos por cuadrante (ASTC) y reducción al primer cuadrante.',
        xOffset: 55,
        subcategoryId: 1011,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-funciones-secundarias',
        label: 'Funciones Secundarias (tan, cot, sec, csc) y Relaciones Básicas',
        level: 7.8,
        type: 'basic',
        requires: ['trig-circulo-unitario', 'trig-cualquier-angulo'],
        description: 'Definición circular, dominios de validez, identidades recíprocas, de cociente y formas pitagóricas derivadas.',
        xOffset: 0,
        subcategoryId: 151,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: GRÁFICAS Y MODELACIÓN DE FENÓMENOS PERIÓDICOS (10° / AP / FÍSICA)
    // ==========================================
    {
        id: 'trig-d4',
        label: 'Dominio IV: Gráficas y Modelación de Fenómenos Periódicos',
        level: 9.4,
        type: 'basic',
        requires: ['trig-funciones-secundarias'],
        description: 'Representación gráfica de las seis funciones trigonométricas, transformaciones paramétricas y modelación de fenómenos cíclicos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-graficas-sen-cos',
        label: 'Gráficas de Seno y Coseno: Amplitud, Periodo y Desfase',
        level: 10.4,
        type: 'critical',
        requires: ['trig-d4'],
        description: 'Análisis y bosquejo de ondas sinusoidales y = A sen(B(x - C)) + D: amplitud, periodo, desfase, reflexiones y línea media.',
        xOffset: -55,
        subcategoryId: 152,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-graficas-tan-cot-sec-csc',
        label: 'Gráficas y Transformaciones de tan, cot, sec y csc',
        level: 10.4,
        type: 'applied',
        requires: ['trig-d4'],
        description: 'Asíntotas verticales, periodos, rangos y transformaciones avanzadas de tangente, cotangente, secante y cosecante.',
        xOffset: 55,
        subcategoryId: 153,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-modelacion-armonica',
        label: 'Modelación Sinusoidal y Movimiento Armónico Simple',
        level: 11.4,
        type: 'applied',
        requires: ['trig-graficas-sen-cos', 'trig-graficas-tan-cot-sec-csc'],
        description: 'Ajuste de modelos sinusoidales a partir de datos reales: movimiento armónico simple (MAS), mareas, ondas, péndulos y ciclos.',
        xOffset: 0,
        subcategoryId: 1012,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: RESOLUCIÓN DE TRIÁNGULOS OBLICUOS Y TRIANGULACIÓN (10° / IB / INGENIERÍA)
    // ==========================================
    {
        id: 'trig-d5',
        label: 'Dominio V: Resolución de Triángulos Oblicuos y Triangulación',
        level: 13,
        type: 'basic',
        requires: ['trig-modelacion-armonica'],
        description: 'Generalización de la resolución de triángulos a figuras no rectángulas, cálculo de áreas y problemas de triangulación.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-ley-senos',
        label: 'Ley de los Senos y el Caso Ambiguo (LLA)',
        level: 14,
        type: 'critical',
        requires: ['trig-d5'],
        description: 'Aplicación de la Ley de los Senos en casos ALA y AAL, y análisis riguroso del caso ambiguo LLA (0, 1 o 2 triángulos).',
        xOffset: -55,
        subcategoryId: 1013,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-ley-cosenos',
        label: 'Ley de los Cosenos: Casos LAL y LLL',
        level: 14,
        type: 'critical',
        requires: ['trig-d5'],
        description: 'Generalización del Teorema de Pitágoras para hallar lados y ángulos en triángulos oblicuos (casos LAL y LLL).',
        xOffset: 55,
        subcategoryId: 1014,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-oblicuos-areas-heron',
        label: 'Triángulos Oblicuos Integrados, Áreas, Herón y Triangulación',
        level: 15,
        type: 'applied',
        requires: ['trig-ley-senos', 'trig-ley-cosenos'],
        description: 'Selección estratégica entre Ley del Seno y Coseno, área trigonométrica (½ab sen C), Fórmula de Herón y triangulación en topografía y navegación.',
        xOffset: 0,
        subcategoryId: 169,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: TRIGONOMETRÍA ANALÍTICA E IDENTIDADES (10° AVANZADO / PRE-CÁLCULO)
    // ==========================================
    {
        id: 'trig-d6',
        label: 'Dominio VI: Trigonometría Analítica e Identidades',
        level: 16.6,
        type: 'basic',
        requires: ['trig-oblicuos-areas-heron'],
        description: 'Álgebra trigonométrica rigurosa: verificación formal de identidades, fórmulas de ángulos compuestos, reducción de potencias y forma auxiliar.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-identidades-verificacion',
        label: 'Identidades Fundamentales y Verificación Formal',
        level: 17.6,
        type: 'critical',
        requires: ['trig-d6'],
        description: 'Estrategias de simplificación y demostración paso a paso: paso a senos/cosenos, factorización, conjugado y sustituciones pitagóricas.',
        xOffset: -55,
        subcategoryId: 1015,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-suma-diferencia',
        label: 'Fórmulas de Suma y Diferencia de Ángulos',
        level: 17.6,
        type: 'basic',
        requires: ['trig-d6'],
        description: 'Identidades de sen(α ± β), cos(α ± β) y tan(α ± β), valores exactos (15°, 75°, 105°) y demostración de cofunciones.',
        xOffset: 55,
        subcategoryId: 155,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-angulo-doble-mitad',
        label: 'Ángulo Doble, Ángulo Mitad y Reducción de Potencias',
        level: 18.6,
        type: 'critical',
        requires: ['trig-identidades-verificacion', 'trig-suma-diferencia'],
        description: 'Identidades para 2θ y θ/2, fórmulas de reducción de potencias (esenciales para cálculo integral) y simplificación avanzada.',
        xOffset: -55,
        subcategoryId: 156,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-producto-suma-auxiliar',
        label: 'Producto a Suma, Suma a Producto y Forma Auxiliar',
        level: 18.6,
        type: 'applied',
        requires: ['trig-identidades-verificacion', 'trig-suma-diferencia'],
        description: 'Identidades de Prostaféresis (producto ↔ suma) y síntesis armónica a·sen(x) + b·cos(x) = R·sen(x + φ) para física y ondas.',
        xOffset: 55,
        subcategoryId: 157,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: FUNCIONES INVERSAS Y ECUACIONES TRIGONOMÉTRICAS (10° AVANZADO / UNIVERSIDAD)
    // ==========================================
    {
        id: 'trig-d7',
        label: 'Dominio VII: Funciones Inversas y Ecuaciones Trigonométricas',
        level: 19.8,
        type: 'basic',
        requires: ['trig-angulo-doble-mitad', 'trig-producto-suma-auxiliar'],
        description: 'Inversión de funciones trigonométricas con dominios restringidos y resolución sistemática de ecuaciones e inecuaciones trigonométricas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-inversas',
        label: 'Funciones Trigonométricas Inversas y Composiciones Exactas',
        level: 20.8,
        type: 'critical',
        requires: ['trig-d7'],
        description: 'Restricciones de dominio y rango para arcsen, arccos y arctan, evaluación exacta y composiciones cruzadas con triángulo auxiliar.',
        xOffset: -55,
        subcategoryId: 154,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-ecuaciones-basicas',
        label: 'Ecuaciones Trigonométricas Lineales, Cuadráticas y Solución General',
        level: 20.8,
        type: 'critical',
        requires: ['trig-d7'],
        description: 'Resolución en [0, 2π) y soluciones generales (+2kπ, +kπ) aplicando factorización, fórmula cuadrática y simetrías del círculo unitario.',
        xOffset: 55,
        subcategoryId: 1016,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-ecuaciones-avanzadas',
        label: 'Ecuaciones con Identidades, Ángulos Múltiples e Inecuaciones',
        level: 21.8,
        type: 'evaluation',
        requires: ['trig-inversas', 'trig-ecuaciones-basicas'],
        description: 'Ecuaciones con ángulos múltiples (sen(nx) = c), sustitución de identidades, descarte de soluciones extrañas e inecuaciones trigonométricas.',
        xOffset: 0,
        subcategoryId: 1017,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: VECTORES 2D, COORDENADAS POLARES Y PARAMÉTRICAS (PRE-CÁLCULO / UNIVERSIDAD)
    // ==========================================
    {
        id: 'trig-d8',
        label: 'Dominio VIII: Vectores 2D, Coordenadas Polares y Paramétricas',
        level: 23.4,
        type: 'basic',
        requires: ['trig-ecuaciones-avanzadas'],
        description: 'Aplicaciones geométricas y físicas avanzadas: descomposición vectorial, plano polar, curvas clásicas y trayectorias paramétricas.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-vectores-2d',
        label: 'Vectores en el Plano, Descomposición y Producto Punto',
        level: 24.4,
        type: 'applied',
        requires: ['trig-d8'],
        description: 'Magnitud, dirección, componentes rectangulares (|v|cos θ, |v|sen θ), suma de fuerzas, producto escalar, ángulo entre vectores, proyección y trabajo.',
        xOffset: -55,
        subcategoryId: 1018,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-polares-fundamentos',
        label: 'Sistema de Coordenadas Polares y Conversiones',
        level: 24.4,
        type: 'basic',
        requires: ['trig-d8'],
        description: 'Ubicación de puntos (r, θ), representaciones equivalentes, conversión Polar ↔ Cartesiana y transformación de ecuaciones.',
        xOffset: 55,
        subcategoryId: 158,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-polares-graficas',
        label: 'Curvas Polares Clásicas, Simetría y Cónicas Polares',
        level: 25.4,
        type: 'applied',
        requires: ['trig-polares-fundamentos'],
        description: 'Pruebas de simetría, trazado de rosas, cardioides, caracoles (limaçons), lemniscatas, espirales y secciones cónicas en coordenadas polares.',
        xOffset: -55,
        subcategoryId: 159,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-parametricas',
        label: 'Ecuaciones Paramétricas y Cinemática en el Plano',
        level: 25.4,
        type: 'applied',
        requires: ['trig-vectores-2d', 'trig-polares-fundamentos'],
        description: 'Parametrización trigonométrica de curvas (circunferencias, elipses, cicloide), eliminación del parámetro y movimiento de proyectiles.',
        xOffset: 55,
        subcategoryId: 1019,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: COMPLEJOS, FÓRMULA DE EULER Y PUENTE UNIVERSITARIO (UNIVERSIDAD)
    // ==========================================
    {
        id: 'trig-d9',
        label: 'Dominio IX: Complejos, Fórmula de Euler y Puente Universitario',
        level: 26.6,
        type: 'basic',
        requires: ['trig-polares-graficas', 'trig-parametricas'],
        description: 'Trigonometría en el plano complejo, potencias y raíces con De Moivre, conexión exponencial de Euler y puente hacia cálculo e ingeniería.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'trig-complejos-polar',
        label: 'Forma Polar (Trigonométrica) de Números Complejos',
        level: 27.6,
        type: 'basic',
        requires: ['trig-d9'],
        description: 'Plano complejo de Argand, módulo y argumento, forma trigonométrica z = r(cos θ + i·sen θ), producto y cociente en forma polar.',
        xOffset: -55,
        subcategoryId: 160,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-demoivre-euler',
        label: 'Teorema de De Moivre, Raíces n-ésimas y Fórmula de Euler',
        level: 27.6,
        type: 'critical',
        requires: ['trig-d9'],
        description: 'Potencias de complejos con De Moivre, raíces n-ésimas como polígonos regulares, fórmula de Euler e^(iθ) = cos θ + i·sen θ e identidades exponenciales.',
        xOffset: 55,
        subcategoryId: 1020,
        behavior: 'quiz_list'
    },
    {
        id: 'trig-hiperbolicas-puente',
        label: 'Funciones Hiperbólicas y Puente al Cálculo / Fourier',
        level: 28.6,
        type: 'evaluation',
        requires: ['trig-complejos-polar', 'trig-demoivre-euler'],
        description: 'Definición e identidades de senh, cosh y tanh, analogía circunferencia vs. hipérbola unitaria, sustitución trigonométrica conceptual y superposición armónica.',
        xOffset: 0,
        subcategoryId: 1021,
        behavior: 'quiz_list'
    },

    // ==========================================
    // CORONA SUPREMA DE MAESTRÍA EN TRIGONOMETRÍA UNIVERSAL (DESVINCULADA)
    // ==========================================
    {
        id: 'trig-mastery',
        label: 'Pantocrátor de la Trigonometría Universal',
        level: 30.2,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón del pensamiento trigonométrico y periódico. Domina desde la medición angular y resolución de triángulos hasta identidades, ecuaciones, vectores, coordenadas polares, complejos y puente universitario.',
        xOffset: 0,
        subcategoryId: 1022,
        behavior: 'quiz_list'
    }
];
