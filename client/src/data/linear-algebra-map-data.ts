import { ArithmeticNode } from './arithmetic-map-data';

export const linearAlgebraMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: VECTORES Y GEOMETRÍA EN ℝⁿ (Grossman Cap. 4 · Anton Cap. 3 · Strang Cap. 1)
    // ==========================================
    {
        id: 'la-d1',
        label: 'Dominio I: Vectores y Geometría en ℝⁿ',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Puente geométrico y algebraico en ℝ², ℝ³ y ℝⁿ: operaciones vectoriales, combinaciones lineales, producto punto, producto cruz, rectas y planos en el espacio.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-vectores-operaciones',
        label: 'Vectores en ℝ², ℝ³ y ℝⁿ: Operaciones y Combinaciones Lineales',
        level: 1,
        type: 'basic',
        requires: ['la-d1'],
        description: 'Representación algebraica y geométrica de vectores, suma, multiplicación escalar, combinaciones lineales, regla del paralelogramo y puntos medios.',
        xOffset: -30,
        subcategoryId: 1040,
        behavior: 'quiz_list'
    },
    {
        id: 'la-producto-punto-proyeccion',
        label: 'Producto Punto, Norma, Ángulos y Proyección Vectorial',
        level: 1,
        type: 'critical',
        requires: ['la-d1'],
        description: 'Producto escalar euclidiano, norma, distancia, desigualdades de Cauchy-Schwarz y triangular, ángulos, ortogonalidad y proyección vectorial.',
        xOffset: 30,
        subcategoryId: 1041,
        behavior: 'quiz_list'
    },
    {
        id: 'la-producto-cruz-triple',
        label: 'Producto Cruz, Triple Producto Escalar y Geometría en ℝ³',
        level: 2,
        type: 'basic',
        requires: ['la-vectores-operaciones', 'la-producto-punto-proyeccion'],
        description: 'Producto vectorial en ℝ³, regla de la mano derecha, áreas de paralelogramos y triángulos, volumen de paralelepípedos y coplanaridad.',
        xOffset: -32,
        subcategoryId: 1042,
        behavior: 'quiz_list'
    },
    {
        id: 'la-rectas-planos-r3',
        label: 'Rectas y Planos en el Espacio ℝ³',
        level: 2,
        type: 'applied',
        requires: ['la-producto-punto-proyeccion', 'la-producto-cruz-triple'],
        description: 'Ecuaciones vectoriales, paramétricas y simétricas de rectas; ecuación normal y general de planos; intersecciones y distancias punto-recta y punto-plano.',
        xOffset: 32,
        subcategoryId: 1043,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: SISTEMAS DE ECUACIONES LINEALES (Lay Cap. 1 · Strang Cap. 2 · Grossman Cap. 1)
    // ==========================================
    {
        id: 'la-d2',
        label: 'Dominio II: Sistemas de Ecuaciones Lineales',
        level: 3.5,
        type: 'critical',
        requires: ['la-producto-cruz-triple', 'la-rectas-planos-r3'],
        description: 'Motor computacional del álgebra lineal: clasificación geométrica, eliminación gaussiana y Gauss-Jordan, forma paramétrica vectorial y modelado aplicado.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-sistemas-interpretacion',
        label: 'Sistemas Lineales, Interpretación Geométrica y Matriz Aumentada',
        level: 4.5,
        type: 'basic',
        requires: ['la-d2'],
        description: 'Clasificación de sistemas lineales (única, infinitas o sin solución), interpretación geométrica por filas (hiperplanos) y por columnas (Ax = b).',
        xOffset: -55,
        subcategoryId: 201,
        behavior: 'quiz_list'
    },
    {
        id: 'la-gauss-jordan',
        label: 'Eliminación Gaussiana y Reducción de Gauss-Jordan (FER / FERR)',
        level: 4.5,
        type: 'critical',
        requires: ['la-d2'],
        description: 'Operaciones elementales de fila, forma escalonada (FER) y escalonada reducida (FERR), posiciones pivote y sustitución regresiva.',
        xOffset: 55,
        subcategoryId: 202,
        behavior: 'quiz_list'
    },
    {
        id: 'la-sistemas-homogeneos',
        label: 'Sistemas Homogéneos y Forma Paramétrica Vectorial',
        level: 5.5,
        type: 'critical',
        requires: ['la-sistemas-interpretacion', 'la-gauss-jordan'],
        description: 'Solución trivial vs. no trivial, variables libres, estructura x = x_p + x_h y criterios de existencia y unicidad según pivotes.',
        xOffset: -55,
        subcategoryId: 1044,
        behavior: 'quiz_list'
    },
    {
        id: 'la-modelado-sistemas',
        label: 'Modelado y Aplicaciones de Sistemas Lineales',
        level: 5.5,
        type: 'applied',
        requires: ['la-gauss-jordan'],
        description: 'Redes de flujo (tráfico y leyes de Kirchhoff), balanceo de reacciones químicas, interpolación polinómica y modelo económico de Leontief.',
        xOffset: 55,
        subcategoryId: 1045,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: ÁLGEBRA MATRICIAL, INVERSAS Y FACTORIZACIÓN LU (Lay Cap. 2 · Strang Cap. 2)
    // ==========================================
    {
        id: 'la-d3',
        label: 'Dominio III: Álgebra Matricial, Inversas y Factorización LU',
        level: 7,
        type: 'basic',
        requires: ['la-sistemas-homogeneos', 'la-modelado-sistemas'],
        description: 'Operaciones y estructura algebraica de matrices, matrices elementales, cálculo de inversas, Teorema de la Matriz Invertible, bloques y descomposición LU.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-operaciones-matrices',
        label: 'Operaciones Matriciales, Transpuesta y Tipos Especiales',
        level: 8,
        type: 'basic',
        requires: ['la-d3'],
        description: 'Suma, producto escalar, multiplicación matricial (fila-columna, columnas y rango 1), traza, transpuesta, matrices simétricas, antisimétricas y triangulares.',
        xOffset: -55,
        subcategoryId: 209,
        behavior: 'quiz_list'
    },
    {
        id: 'la-inversa-elementales',
        label: 'Matrices Elementales e Inversa de una Matriz',
        level: 8,
        type: 'critical',
        requires: ['la-d3'],
        description: 'Algoritmo de Gauss-Jordan [A | I] → [I | A⁻¹], inversa 2×2, propiedades de la inversa, matrices elementales y factorización de invertibles.',
        xOffset: 55,
        subcategoryId: 1046,
        behavior: 'quiz_list'
    },
    {
        id: 'la-teorema-invertible-bloques',
        label: 'Teorema de la Matriz Invertible y Matrices por Bloques',
        level: 9,
        type: 'critical',
        requires: ['la-operaciones-matrices', 'la-inversa-elementales'],
        description: 'Cadena de equivalencias fundamentales de invertibilidad (pivotes, Ax = 0, independencia, transpuesta) y aritmética de matrices particionadas (complemento de Schur).',
        xOffset: -55,
        subcategoryId: 1047,
        behavior: 'quiz_list'
    },
    {
        id: 'la-factorizacion-lu',
        label: 'Factorización LU y Pivoteo PA = LU',
        level: 9,
        type: 'applied',
        requires: ['la-inversa-elementales'],
        description: 'Descomposición triangular directa y con matriz de permutación P, resolución en dos pasos (Ly = Pb, Ux = y) y eficiencia computacional.',
        xOffset: 55,
        subcategoryId: 1048,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: DETERMINANTES (Lay Cap. 3 · Strang Cap. 5 · Friedberg Cap. 4)
    // ==========================================
    {
        id: 'la-d4',
        label: 'Dominio IV: Determinantes',
        level: 10.5,
        type: 'basic',
        requires: ['la-teorema-invertible-bloques', 'la-factorizacion-lu'],
        description: 'Función multilineal alternante, propiedades de reducción por filas, cofactores, matriz adjunta, Regla de Cramer e interpretación geométrica de área y volumen.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-determinantes-propiedades',
        label: 'Propiedades del Determinante y Cálculo por Reducción de Filas',
        level: 11.8,
        type: 'critical',
        requires: ['la-d4'],
        description: 'Determinantes 2×2 y 3×3, función multilineal alternante, efecto de operaciones elementales, matrices triangulares, det(AB) = det(A)det(B) y det(Aᵀ) = det(A).',
        xOffset: -70,
        subcategoryId: 211,
        behavior: 'quiz_list'
    },
    {
        id: 'la-cofactores-adjunta-cramer',
        label: 'Expansión por Cofactores, Matriz Adjunta y Regla de Cramer',
        level: 11.8,
        type: 'basic',
        requires: ['la-d4'],
        description: 'Menores, cofactores, desarrollo de Laplace, fórmula de la inversa vía matriz adjunta y Regla de Cramer.',
        xOffset: 0,
        subcategoryId: 1049,
        behavior: 'quiz_list'
    },
    {
        id: 'la-geometria-determinantes',
        label: 'Interpretación Geométrica del Determinante',
        level: 11.8,
        type: 'applied',
        requires: ['la-d4'],
        description: 'Áreas en ℝ², volúmenes en ℝ³, factor de escala |det A| bajo transformaciones lineales, orientación y determinante de Vandermonde.',
        xOffset: 70,
        subcategoryId: 212,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: ESPACIOS VECTORIALES Y LOS CUATRO SUBESPACIOS FUNDAMENTALES (Lay Cap. 4 · Strang Cap. 3)
    // ==========================================
    {
        id: 'la-d5',
        label: 'Dominio V: Espacios Vectoriales y los 4 Subespacios Fundamentales',
        level: 13.5,
        type: 'critical',
        requires: ['la-determinantes-propiedades', 'la-cofactores-adjunta-cramer', 'la-geometria-determinantes'],
        description: 'Estructura abstracta de espacios y subespacios vectoriales, independencia lineal, bases, dimensión, coordenadas, los cuatro subespacios de Strang y cambio de base.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-espacios-subespacios',
        label: 'Espacios Vectoriales Abstractos y Subespacios',
        level: 14.8,
        type: 'critical',
        requires: ['la-d5'],
        description: 'Axiomas de espacio vectorial (ℝⁿ, ℂⁿ, Pₙ, Mₘₓₙ, C[a,b]), criterio de subespacio, intersección, suma y suma directa U ⊕ W.',
        xOffset: -70,
        subcategoryId: 204,
        behavior: 'quiz_list'
    },
    {
        id: 'la-span-independencia',
        label: 'Espacio Generado (Span) e Independencia Lineal',
        level: 14.8,
        type: 'critical',
        requires: ['la-d5'],
        description: 'Combinaciones lineales, conjuntos generadores (Span) y criterios de dependencia e independencia lineal en ℝⁿ, polinomios, matrices y funciones.',
        xOffset: 0,
        subcategoryId: 205,
        behavior: 'quiz_list'
    },
    {
        id: 'la-bases-dimension',
        label: 'Bases, Dimensión y Vectores de Coordenadas',
        level: 14.8,
        type: 'critical',
        requires: ['la-d5'],
        description: 'Teorema de la base, extensión y reducción a base, dimensión de espacios clásicos, coordenadas [v]_B y teorema de dimensión de la suma.',
        xOffset: 70,
        subcategoryId: 206,
        behavior: 'quiz_list'
    },
    {
        id: 'la-cuatro-subespacios-rango',
        label: 'Los Cuatro Subespacios Fundamentales y el Teorema del Rango',
        level: 16,
        type: 'critical',
        requires: ['la-espacios-subespacios', 'la-span-independencia', 'la-bases-dimension'],
        description: 'Espacio columna C(A), espacio nulo N(A), espacio fila C(Aᵀ), espacio nulo izquierdo N(Aᵀ), rango, nulidad y Teorema Rango-Nulidad.',
        xOffset: -55,
        subcategoryId: 203,
        behavior: 'quiz_list'
    },
    {
        id: 'la-cambio-base',
        label: 'Matriz de Cambio de Base',
        level: 16,
        type: 'basic',
        requires: ['la-bases-dimension'],
        description: 'Matriz de transición P_{C←B}, transformación de vectores de coordenadas [v]_C = P_{C←B}[v]_B y cálculo directo mediante reducción por filas.',
        xOffset: 55,
        subcategoryId: 1050,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: TRANSFORMACIONES LINEALES Y ESPACIOS DUALES (Axler Cap. 3 · Friedberg Cap. 2)
    // ==========================================
    {
        id: 'la-d6',
        label: 'Dominio VI: Transformaciones Lineales y Espacios Duales',
        level: 17.5,
        type: 'critical',
        requires: ['la-cuatro-subespacios-rango', 'la-cambio-base'],
        description: 'Morfismos que preservan la estructura lineal: geometría en ℝ²/ℝ³, núcleo e imagen, isomorfismos, representación matricial, semejanza y espacio dual.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-transformaciones-geometria',
        label: 'Transformaciones Lineales y Geometría en ℝ² y ℝ³',
        level: 18.8,
        type: 'basic',
        requires: ['la-d6'],
        description: 'Definición, verificación de linealidad, determinación única sobre una base, rotaciones, reflexiones, proyecciones, cizallamientos y escalamientos.',
        xOffset: -70,
        subcategoryId: 208,
        behavior: 'quiz_list'
    },
    {
        id: 'la-nucleo-imagen-isomorfismos',
        label: 'Núcleo, Imagen, Rango-Nulidad e Isomorfismos',
        level: 18.8,
        type: 'critical',
        requires: ['la-d6'],
        description: 'Núcleo ker(T), imagen Im(T), Teorema de la Dimensión para transformaciones lineales, inyectividad, sobreyectividad e isomorfismos.',
        xOffset: 0,
        subcategoryId: 207,
        behavior: 'quiz_list'
    },
    {
        id: 'la-matriz-transformacion',
        label: 'Matriz de una Transformación Lineal y Composición',
        level: 18.8,
        type: 'critical',
        requires: ['la-d6'],
        description: 'Representación matricial [T]_B^C, matriz estándar, composición como producto de matrices e inversa de un operador lineal.',
        xOffset: 70,
        subcategoryId: 1051,
        behavior: 'quiz_list'
    },
    {
        id: 'la-semejanza-operadores',
        label: 'Cambio de Base para Operadores y Matrices Semejantes',
        level: 20,
        type: 'critical',
        requires: ['la-nucleo-imagen-isomorfismos', 'la-matriz-transformacion'],
        description: 'Semejanza B = P⁻¹AP, invariantes por semejanza (traza, determinante, rango, polinomio característico) y operadores de proyección (P² = P).',
        xOffset: -55,
        subcategoryId: 210,
        behavior: 'quiz_list'
    },
    {
        id: 'la-espacio-dual',
        label: 'Funcionales Lineales y Espacio Dual V*',
        level: 20,
        type: 'advanced',
        requires: ['la-nucleo-imagen-isomorfismos', 'la-matriz-transformacion'],
        description: 'Funcionales lineales, base dual, anulador W⁰, isomorfismo canónico con el doble dual V** y operador transpuesto Tᵗ.',
        xOffset: 55,
        subcategoryId: 1052,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: PRODUCTO INTERNO, ORTOGONALIDAD Y MÍNIMOS CUADRADOS (Lay Cap. 6 · Strang Cap. 4)
    // ==========================================
    {
        id: 'la-d7',
        label: 'Dominio VII: Producto Interno, Ortogonalidad y Mínimos Cuadrados',
        level: 21.5,
        type: 'critical',
        requires: ['la-semejanza-operadores', 'la-espacio-dual'],
        description: 'Geometría métrica en dimensión arbitraria: productos internos reales y complejos, bases ortonormales, proyecciones, Gram-Schmidt, factorización QR y regresión.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-producto-interno',
        label: 'Espacios con Producto Interno Real y Complejo',
        level: 22.8,
        type: 'basic',
        requires: ['la-d7'],
        description: 'Axiomas de producto interno real y hermítico, productos ponderados e integrales en L²[a,b], Cauchy-Schwarz y ley del paralelogramo.',
        xOffset: -70,
        subcategoryId: 1053,
        behavior: 'quiz_list'
    },
    {
        id: 'la-ortogonalidad-complementos',
        label: 'Conjuntos Ortogonales y Complementos Ortogonales',
        level: 22.8,
        type: 'critical',
        requires: ['la-d7'],
        description: 'Bases ortonormales, expansión de Fourier finita, complemento ortogonal W⊥ y ortogonalidad de los cuatro subespacios fundamentales.',
        xOffset: 0,
        subcategoryId: 1054,
        behavior: 'quiz_list'
    },
    {
        id: 'la-proyecciones-ortogonales',
        label: 'Proyecciones Ortogonales y Matrices Ortogonales / Unitarias',
        level: 22.8,
        type: 'critical',
        requires: ['la-d7'],
        description: 'Proyección sobre subespacios P = A(AᵀA)⁻¹Aᵀ, teorema de mejor aproximación, isometrías (QᵀQ = I, U*U = I) y reflexiones de Householder.',
        xOffset: 70,
        subcategoryId: 1055,
        behavior: 'quiz_list'
    },
    {
        id: 'la-gram-schmidt-qr',
        label: 'Proceso de Gram-Schmidt y Factorización QR',
        level: 24,
        type: 'critical',
        requires: ['la-ortogonalidad-complementos', 'la-proyecciones-ortogonales'],
        description: 'Ortogonalización paso a paso en ℝⁿ y espacios de polinomios (Legendre), descomposición A = QR y solución de sistemas vía QR.',
        xOffset: -55,
        subcategoryId: 1056,
        behavior: 'quiz_list'
    },
    {
        id: 'la-minimos-cuadrados',
        label: 'Mínimos Cuadrados y Regresión Lineal',
        level: 24,
        type: 'applied',
        requires: ['la-proyecciones-ortogonales', 'la-gram-schmidt-qr'],
        description: 'Ecuaciones normales AᵀA x̂ = Aᵀb, error mínimo ‖b - Ax̂‖, ajuste lineal y polinómico de datos y solución numérica mediante QR.',
        xOffset: 55,
        subcategoryId: 1057,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: VALORES PROPIOS, VECTORES PROPIOS Y DIAGONALIZACIÓN (Lay Cap. 5 · Strang Cap. 6)
    // ==========================================
    {
        id: 'la-d8',
        label: 'Dominio VIII: Valores Propios, Vectores Propios y Diagonalización',
        level: 25.5,
        type: 'critical',
        requires: ['la-gram-schmidt-qr', 'la-minimos-cuadrados'],
        description: 'Análisis espectral de matrices: polinomio característico, diagonalización, potencias Aᵏ, valores propios complejos, cadenas de Markov y sistemas de EDOs.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-eigenvalores-polinomio',
        label: 'Valores Propios, Vectores Propios y Polinomio Característico',
        level: 26.5,
        type: 'critical',
        requires: ['la-d8'],
        description: 'Ecuación Av = λv, polinomio característico det(A - λI) = 0, espacios propios, multiplicidad algebraica vs. geométrica, traza y determinante espectral.',
        xOffset: -55,
        subcategoryId: 213,
        behavior: 'quiz_list'
    },
    {
        id: 'la-diagonalizacion-potencias',
        label: 'Diagonalización de Matrices y Potencias Aᵏ',
        level: 26.5,
        type: 'critical',
        requires: ['la-d8'],
        description: 'Criterio de diagonalización A = PDP⁻¹, cálculo eficiente de potencias Aᵏ, raíces cuadradas matriciales y recurrencias lineales.',
        xOffset: 55,
        subcategoryId: 1058,
        behavior: 'quiz_list'
    },
    {
        id: 'la-eigenvalores-complejos',
        label: 'Valores Propios Complejos y Rotación-Escalamiento',
        level: 27.5,
        type: 'basic',
        requires: ['la-eigenvalores-polinomio', 'la-diagonalizacion-potencias'],
        description: 'Espectro complejo de matrices reales, pares conjugados a ± bi, forma canónica real 2×2 y acción geométrica de rotación-escalamiento.',
        xOffset: -55,
        subcategoryId: 1059,
        behavior: 'quiz_list'
    },
    {
        id: 'la-markov-dinamicos-eat',
        label: 'Cadenas de Markov, Sistemas Dinámicos y Exponencial Matricial',
        level: 27.5,
        type: 'applied',
        requires: ['la-diagonalizacion-potencias'],
        description: 'Matrices estocásticas, vector de estado estacionario (λ = 1), dinámica discreta x_{k+1} = Ax_k y sistemas de EDOs lineales con e^{At}.',
        xOffset: 55,
        subcategoryId: 1060,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: TEOREMA ESPECTRAL, FORMAS CUADRÁTICAS Y SVD (Strang Cap. 6-7 · Lay Cap. 7 · LACSG 2.0)
    // ==========================================
    {
        id: 'la-d9',
        label: 'Dominio IX: Teorema Espectral, Formas Cuadráticas y SVD',
        level: 29,
        type: 'critical',
        requires: ['la-eigenvalores-complejos', 'la-markov-dinamicos-eat'],
        description: 'Cumbre del álgebra lineal moderna aplicada: Teorema Espectral, formas bilineales y cuadráticas, matrices definidas positivas, Cholesky, SVD y PCA.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-teorema-espectral',
        label: 'Matrices Simétricas, Hermíticas y el Teorema Espectral',
        level: 30,
        type: 'critical',
        requires: ['la-d9'],
        description: 'Valores propios reales, ortogonalidad de espacios propios, diagonalización ortogonal A = QΛQᵀ, descomposición espectral y operadores normales.',
        xOffset: -55,
        subcategoryId: 1061,
        behavior: 'quiz_list'
    },
    {
        id: 'la-formas-cuadraticas-sylvester',
        label: 'Formas Bilineales, Formas Cuadráticas y Ley de Inercia de Sylvester',
        level: 30,
        type: 'critical',
        requires: ['la-d9'],
        description: 'Representación q(x) = xᵀAx, congruencia matricial, teorema de ejes principales, clasificación de cónicas/cuádricas rotadas y signatura.',
        xOffset: 55,
        subcategoryId: 1062,
        behavior: 'quiz_list'
    },
    {
        id: 'la-definidas-positivas-cholesky',
        label: 'Matrices Definidas Positivas y Factorización de Cholesky',
        level: 31,
        type: 'applied',
        requires: ['la-teorema-espectral', 'la-formas-cuadraticas-sylvester'],
        description: 'Criterios equivalentes (valores propios, pivotes, menores principales de Sylvester, energía xᵀAx > 0), factorización A = RᵀR y Hessiana.',
        xOffset: -55,
        subcategoryId: 1063,
        behavior: 'quiz_list'
    },
    {
        id: 'la-svd-pseudoinversa',
        label: 'Descomposición en Valores Singulares (SVD) y Pseudoinversa',
        level: 31,
        type: 'critical',
        requires: ['la-teorema-espectral', 'la-definidas-positivas-cholesky'],
        description: 'Construcción de A = UΣVᵀ, bases ortonormales de los 4 subespacios, pseudoinversa de Moore-Penrose A⁺, Eckart-Young y fundamentos de PCA.',
        xOffset: 55,
        subcategoryId: 1064,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO X: TEORÍA AVANZADA DE OPERADORES Y FORMA CANÓNICA DE JORDAN (Axler Cap. 8 · Friedberg Cap. 7)
    // ==========================================
    {
        id: 'la-d10',
        label: 'Dominio X: Teoría Avanzada de Operadores y Forma de Jordan',
        level: 32.5,
        type: 'advanced',
        requires: ['la-definidas-positivas-cholesky', 'la-svd-pseudoinversa'],
        description: 'Estructura completa de operadores no diagonalizables: subespacios invariantes, Cayley-Hamilton, polinomio mínimo, Schur, nilpotencia y Forma Canónica de Jordan.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'la-subespacios-invariantes-minimo',
        label: 'Subespacios Invariantes, Cayley-Hamilton y Polinomio Mínimo',
        level: 33.5,
        type: 'advanced',
        requires: ['la-d10'],
        description: 'T-invariancia, teorema de Cayley-Hamilton, cálculo del polinomio mínimo m_A(λ), criterio de diagonalización y triangularización de Schur.',
        xOffset: -55,
        subcategoryId: 1065,
        behavior: 'quiz_list'
    },
    {
        id: 'la-nilpotentes-generalizados',
        label: 'Operadores Nilpotentes y Vectores Propios Generalizados',
        level: 33.5,
        type: 'advanced',
        requires: ['la-d10'],
        description: 'Operadores nilpotentes (Nᵏ = 0), cadenas de Jordan (bases de cuerdas), núcleos crecientes ker((A - λI)ᵏ) y descomposición primaria.',
        xOffset: 55,
        subcategoryId: 214,
        behavior: 'quiz_list'
    },
    {
        id: 'la-forma-jordan-maestria',
        label: 'Forma Canónica de Jordan y Síntesis Integral',
        level: 34.8,
        type: 'evaluation',
        requires: ['la-subespacios-invariantes-minimo', 'la-nilpotentes-generalizados'],
        description: 'Bloques de Jordan J_k(λ), particiones vía rangos de (A - λI)ᵏ, matriz de paso P (A = PJP⁻¹), exponencial e^{Jt} y síntesis global del Álgebra Lineal universitaria.',
        xOffset: 0,
        subcategoryId: 215,
        behavior: 'quiz_list'
    }
];
