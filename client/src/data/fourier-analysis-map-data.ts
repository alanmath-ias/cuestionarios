import { ArithmeticNode } from './arithmetic-map-data';

export const fourierAnalysisMapNodes: ArithmeticNode[] = [
    // ==========================================
    // DOMINIO I: BASES PREVIAS, SEÑALES Y ORTOGONALIDAD (James 4.2/4.7 · Zill 12.1 · Oppenheim Cap. 1)
    // ==========================================
    {
        id: 'fourier-d1',
        label: 'Dominio I: Bases Previas, Señales y Ortogonalidad',
        level: 0,
        type: 'basic',
        requires: [],
        description: 'Fundamentos previos de señales periódicas, exponencial compleja, fórmula de Euler y geometría de espacios de funciones ortogonales en L².',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-senales-simetria',
        label: 'Funciones Periódicas, Señales Elementales y Simetría',
        level: 1,
        type: 'basic',
        requires: ['fourier-d1'],
        description: 'Período fundamental T, frecuencia angular ω₀ = 2π/T, funciones definidas a trozos, escalón, pulso rectangular, rampa y descomposición par/impar.',
        xOffset: -36,
        subcategoryId: 1203,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-euler-integrales',
        label: 'Integrales Trigonométricas, Exponencial Compleja y Fórmula de Euler',
        level: 1,
        type: 'basic',
        requires: ['fourier-d1'],
        description: 'Identidades de producto-a-suma, integración por partes tabular, fórmula de Euler e^{jθ} = cos θ + j sin θ y potencias/raíces de e^{j2πk/N}.',
        xOffset: 36,
        subcategoryId: 1204,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-ortogonalidad-l2',
        label: 'Producto Interno Funcional y Ortogonalidad en L²',
        level: 2,
        type: 'critical',
        requires: ['fourier-senales-simetria', 'fourier-euler-integrales'],
        description: 'Producto interno ⟨f, g⟩, norma cuadrática, sistemas trigonométricos y exponenciales ortogonales y proyección de mejor aproximación en L².',
        xOffset: 0,
        subcategoryId: 1205,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO II: SERIE TRIGONOMÉTRICA DE FOURIER (James 4.2–4.3 · Kreyszig 11.1–11.2 · Sadiku 17.2–17.3)
    // ==========================================
    {
        id: 'fourier-d2',
        label: 'Dominio II: Serie Trigonométrica de Fourier',
        level: 3.5,
        type: 'critical',
        requires: ['fourier-ortogonalidad-l2'],
        description: 'Expansión de funciones periódicas en senos y cosenos: coeficientes de Euler–Fourier, aprovechamiento de simetrías, medio rango y convergencia.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-coeficientes-euler',
        label: 'Coeficientes de Euler–Fourier (Período 2π y Período General T = 2L)',
        level: 4.5,
        type: 'critical',
        requires: ['fourier-d2'],
        description: 'Cálculo sistemático de a₀, aₙ y bₙ para ondas cuadradas, triangulares, diente de sierra y funciones seccionalmente continuas de período arbitrario.',
        xOffset: -36,
        subcategoryId: 1206,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-simetrias-onda',
        label: 'Simetrías de Onda: Par, Impar, Media Onda y Cuarto de Onda',
        level: 4.5,
        type: 'critical',
        requires: ['fourier-d2'],
        description: 'Anulación de términos por simetría par, impar, de media onda (solo armónicos impares) y de cuarto de onda para simplificar integrales.',
        xOffset: 36,
        subcategoryId: 1207,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-amplitud-fase-mediorango',
        label: 'Forma Amplitud–Fase y Expansiones de Medio Rango (Seno y Coseno)',
        level: 5.5,
        type: 'critical',
        requires: ['fourier-coeficientes-euler', 'fourier-simetrias-onda'],
        description: 'Representación compacta A₀ + ∑ Aₙ cos(nω₀t + φₙ), extensión periódica par/impar sobre [0, L] y series de medio rango en coseno y en seno.',
        xOffset: -36,
        subcategoryId: 1208,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-convergencia-gibbs',
        label: 'Convergencia, Condiciones de Dirichlet y Fenómeno de Gibbs',
        level: 5.5,
        type: 'critical',
        requires: ['fourier-coeficientes-euler', 'fourier-simetrias-onda'],
        description: 'Condiciones suficientes de Dirichlet, valor en discontinuidades de salto, tasa de decaimiento 1/nᵏ y sobreimpulso del 8.95 % (fenómeno de Gibbs).',
        xOffset: 36,
        subcategoryId: 1209,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO III: FORMA COMPLEJA, ESPECTROS DISCRETOS Y POTENCIA (James 4.4/4.6 · Sadiku 17.5–17.6 · Hsu Caps. 2–3)
    // ==========================================
    {
        id: 'fourier-d3',
        label: 'Dominio III: Forma Compleja, Espectros Discretos y Potencia',
        level: 7.0,
        type: 'critical',
        requires: ['fourier-amplitud-fase-mediorango', 'fourier-convergencia-gibbs'],
        description: 'Unificación exponencial compleja de la serie de Fourier, representación espectral de líneas, teoremas de energía y cálculo acelerado por impulsos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-serie-compleja',
        label: 'Serie Exponencial Compleja de Fourier (cₙ) y Conversión entre Formas',
        level: 8.0,
        type: 'critical',
        requires: ['fourier-d3'],
        description: 'Cálculo directo de coeficientes complejos cₙ, simetría conjugada c₋ₙ = cₙ* para señales reales y equivalencia exacta con aₙ, bₙ y Aₙ∠φₙ.',
        xOffset: -36,
        subcategoryId: 1210,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-espectros-discretos',
        label: 'Espectros Discretos de Amplitud y Fase (Unilateral y Bilateral)',
        level: 8.0,
        type: 'critical',
        requires: ['fourier-d3'],
        description: 'Trazado e interpretación de diagramas de líneas |cₙ| y ∠cₙ, paridad del espectro de magnitud, imparidad de fase y reconstrucción temporal.',
        xOffset: 36,
        subcategoryId: 1211,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-bessel-parseval-series',
        label: 'Aproximación en Mínimos Cuadrados, Desigualdad de Bessel e Identidad de Parseval',
        level: 9.0,
        type: 'critical',
        requires: ['fourier-serie-compleja', 'fourier-espectros-discretos'],
        description: 'Error cuadrático medio mínimo, desigualdad de Bessel, identidad de Parseval para potencia media y evaluación exacta de series numéricas (∑ 1/n²).',
        xOffset: -36,
        subcategoryId: 1212,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-derivacion-integracion-impulsos',
        label: 'Derivación, Integración de Series y Cálculo Rápido por Impulsos',
        level: 9.0,
        type: 'critical',
        requires: ['fourier-serie-compleja', 'fourier-espectros-discretos'],
        description: 'Validez de derivar e integrar término a término, derivadas generalizadas con deltas de Dirac en saltos y obtención ultrarrápida de cₙ y aₙ, bₙ.',
        xOffset: 36,
        subcategoryId: 1213,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IV: APLICACIONES DE SERIES DE FOURIER A CIRCUITOS Y SISTEMAS (Sadiku 17.4–17.5 · James 4.5 · Kreyszig 11.3)
    // ==========================================
    {
        id: 'fourier-d4',
        label: 'Dominio IV: Aplicaciones de Series de Fourier a Circuitos y Sistemas',
        level: 10.5,
        type: 'applied',
        requires: ['fourier-bessel-parseval-series', 'fourier-derivacion-integracion-impulsos'],
        description: 'Superposición armónica en redes eléctricas, cálculo de potencia media/RMS, distorsión armónica y respuesta periódica de osciladores mecánicos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-circuitos-rlc-periodicos',
        label: 'Circuitos RLC en Estado Estable con Entradas Periódicas No Senoidales',
        level: 11.5,
        type: 'applied',
        requires: ['fourier-d4'],
        description: 'Análisis armónico a armónico mediante impedancias Z(jnω₀) y principio de superposición para señales cuadradas, triangulares y rectificadas.',
        xOffset: -36,
        subcategoryId: 1214,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-potencia-rms-thd',
        label: 'Potencia Promedio, Valor RMS Efectivo y Distorsión Armónica Total (THD)',
        level: 11.5,
        type: 'applied',
        requires: ['fourier-d4'],
        description: 'Ortogonalidad de armónicos en potencia activa P = ∑ Vₙ Iₙ cos θₙ, cálculo de valor eficaz total RMS y distorsión armónica total (THD).',
        xOffset: 36,
        subcategoryId: 1215,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-oscilaciones-resonancia-edo',
        label: 'Oscilaciones Forzadas, Resonancia Armónica y EDOs con Entrada Periódica',
        level: 12.5,
        type: 'applied',
        requires: ['fourier-circuitos-rlc-periodicos', 'fourier-potencia-rms-thd'],
        description: 'Solución particular estacionaria de EDOs lineales con excitación periódica, identificación de armónico dominante y fenómeno de resonancia armónica.',
        xOffset: 0,
        subcategoryId: 1216,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO V: DE LA SERIE A LA INTEGRAL Y TRANSFORMADA DE FOURIER (CTFT) (James 5.2 · Kreyszig 11.7–11.8 · Sadiku 18.2)
    // ==========================================
    {
        id: 'fourier-d5',
        label: 'Dominio V: De la Serie a la Integral y Transformada de Fourier (CTFT)',
        level: 14.0,
        type: 'critical',
        requires: ['fourier-oscilaciones-resonancia-edo'],
        description: 'Generalización de señales periódicas a aperiódicas mediante el paso al límite T → ∞, pares canónicos, seno/coseno y espectros continuos.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-integral-paso-limite',
        label: 'Integral de Fourier y Paso al Límite (T → ∞)',
        level: 15.0,
        type: 'critical',
        requires: ['fourier-d5'],
        description: 'Transición de cₙ a la densidad espectral X(ω), teorema integral de Fourier, condiciones de existencia en L¹ y par directo/inverso CTFT.',
        xOffset: -36,
        subcategoryId: 1217,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-pares-canonicos',
        label: 'Transformadas de Fourier de Señales Canónicas (Pulso, Sinc, Exponencial y Gaussiana)',
        level: 15.0,
        type: 'critical',
        requires: ['fourier-d5'],
        description: 'Deducción y dominio de los pares fundamentales: rect(t), tri(t), sinc(t), exponencial causal e^{-at}u(t), bilateral e^{-a|t|} y gaussiana.',
        xOffset: 36,
        subcategoryId: 1218,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-seno-coseno-tf',
        label: 'Transformadas de Fourier en Seno y en Coseno',
        level: 16.0,
        type: 'critical',
        requires: ['fourier-integral-paso-limite', 'fourier-pares-canonicos'],
        description: 'Definición e inversión de ℱ_c y ℱ_s para funciones definidas en [0, ∞), relación con simetría par/impar y evaluación de integrales impropias.',
        xOffset: -36,
        subcategoryId: 1219,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-espectros-incertidumbre',
        label: 'Espectros Continuos, Simetría Hermítica y Principio de Incertidumbre',
        level: 16.0,
        type: 'critical',
        requires: ['fourier-integral-paso-limite', 'fourier-pares-canonicos'],
        description: 'Espectros de magnitud y fase continuos, simetría conjugada X(−ω) = X*(ω) para señales reales y compromiso ancho temporal–espectral (Δt·Δω ≥ 1/2).',
        xOffset: 36,
        subcategoryId: 1220,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VI: PROPIEDADES OPERACIONALES, CONVOLUCIÓN Y ENERGÍA (CTFT) (James 5.3/5.6 · Sadiku 18.3/18.5 · Oppenheim Cap. 4)
    // ==========================================
    {
        id: 'fourier-d6',
        label: 'Dominio VI: Propiedades Operacionales, Convolución y Energía (CTFT)',
        level: 17.5,
        type: 'critical',
        requires: ['fourier-seno-coseno-tf', 'fourier-espectros-incertidumbre'],
        description: 'Álgebra operacional completa en el dominio de la frecuencia: transformaciones de eje, dualidad, derivación, convolución, correlación y Parseval.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-propiedades-basicas',
        label: 'Linealidad, Escalamiento, Desplazamiento Temporal y Modulación',
        level: 18.5,
        type: 'critical',
        requires: ['fourier-d6'],
        description: 'Aplicación combinada de linealidad, compresión/dilatación (1/|a|)X(ω/a), retardo temporal e^{-jωt₀} y desplazamiento en frecuencia.',
        xOffset: -36,
        subcategoryId: 1221,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-dualidad-derivacion',
        label: 'Dualidad Tiempo–Frecuencia, Derivación e Integración en el Dominio ω',
        level: 18.5,
        type: 'critical',
        requires: ['fourier-d6'],
        description: 'Propiedad de dualidad x(t)↔X(ω) ⇒ X(t)↔2πx(−ω), derivación temporal (jω)ⁿX(ω), multiplicación por tⁿ e integración temporal.',
        xOffset: 36,
        subcategoryId: 1222,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-convolucion-correlacion',
        label: 'Teorema de Convolución y Correlación (Auto e Intercorrelación)',
        level: 19.5,
        type: 'critical',
        requires: ['fourier-propiedades-basicas', 'fourier-dualidad-derivacion'],
        description: 'Convolución temporal y frecuencial (factor 1/(2π)), teorema de Wiener–Khinchin, autocorrelación, correlación cruzada y detección de retardos.',
        xOffset: -36,
        subcategoryId: 1223,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-parseval-energia',
        label: 'Teorema de Parseval/Plancherel y Energía en Bandas de Frecuencia',
        level: 19.5,
        type: 'critical',
        requires: ['fourier-propiedades-basicas', 'fourier-dualidad-derivacion'],
        description: 'Densidad espectral de energía |X(ω)|², conservación de energía entre dominios y cálculo del porcentaje de energía en un ancho de banda dado.',
        xOffset: 36,
        subcategoryId: 1224,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VII: DISTRIBUCIONES, SEÑALES PERIÓDICAS Y RELACIÓN CON LAPLACE (Stanford EE261 · Hsu Cap. 5 · James 5.5/5.7 · Sadiku 18.6)
    // ==========================================
    {
        id: 'fourier-d7',
        label: 'Dominio VII: Distribuciones, Señales Periódicas y Relación con Laplace',
        level: 21.0,
        type: 'critical',
        requires: ['fourier-convolucion-correlacion', 'fourier-parseval-energia'],
        description: 'Extensión rigurosa a funciones generalizadas de Dirac, unificación de series y transformadas periódicas, puente con Laplace e inversión.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-dirac-sgn-escalon',
        label: 'Delta de Dirac δ(t), Signo sgn(t) y Escalón Unitario u(t) en Fourier',
        level: 22.0,
        type: 'critical',
        requires: ['fourier-d7'],
        description: 'Propiedad de muestreo de δ(t), transformadas generalizadas de 1, δ(t−t₀), sgn(t) = 2/(jω) y u(t) = πδ(ω) + 1/(jω) y valor principal.',
        xOffset: -36,
        subcategoryId: 1225,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-periodicas-peine-dirac',
        label: 'Transformada de Fourier de Señales Periódicas y Peine de Dirac (III_T)',
        level: 22.0,
        type: 'critical',
        requires: ['fourier-d7'],
        description: 'Transformadas de cos(ω₀t) y sin(ω₀t), tren de impulsos shah III_T(t), fórmula de suma de Poisson y paso de cₙ a 2π ∑ cₙ δ(ω − nω₀).',
        xOffset: 36,
        subcategoryId: 1226,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-laplace-roc',
        label: 'Relación entre la Transformada de Fourier y la Transformada de Laplace (ROC)',
        level: 23.0,
        type: 'critical',
        requires: ['fourier-dirac-sgn-escalon', 'fourier-periodicas-peine-dirac'],
        description: 'Evaluación sobre el eje imaginario s = jω, condición de inclusión del eje jω en la ROC, polos en el eje y contraste bilateral vs. unilateral.',
        xOffset: -36,
        subcategoryId: 1227,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-transformada-inversa',
        label: 'Transformada Inversa de Fourier por Fracciones Parciales y Dualidad',
        level: 23.0,
        type: 'critical',
        requires: ['fourier-dirac-sgn-escalon', 'fourier-periodicas-peine-dirac'],
        description: 'Recuperación de x(t) a partir de espectros racionales, polos simples/múltiples, señales no causales y uso estratégico de dualidad y tabla.',
        xOffset: 36,
        subcategoryId: 1228,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO VIII: SISTEMAS LTI, FILTROS, MODULACIÓN Y MUESTREO (Oppenheim Caps. 4 & 7 · Sadiku 18.4/18.7 · Hsu Caps. 6–7)
    // ==========================================
    {
        id: 'fourier-d8',
        label: 'Dominio VIII: Sistemas LTI, Filtros, Modulación y Muestreo',
        level: 24.5,
        type: 'applied',
        requires: ['fourier-laplace-roc', 'fourier-transformada-inversa'],
        description: 'Aplicaciones centrales en ingeniería eléctrica y telecomunicaciones: respuesta en frecuencia, filtrado, transmisión AM y digitalización de señales.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-respuesta-frecuencia-lti',
        label: 'Respuesta en Frecuencia H(ω) y Análisis de Circuitos/EDOs con CTFT',
        level: 25.5,
        type: 'applied',
        requires: ['fourier-d8'],
        description: 'Obtención de H(ω) = Y(ω)/X(ω) para EDOs lineales y redes RLC con excitaciones aperiódicas, respuesta impulsiva h(t) y estabilidad BIBO.',
        xOffset: -36,
        subcategoryId: 1229,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-filtros-sin-distorsion',
        label: 'Filtros Ideales vs. Reales, Causalidad y Transmisión sin Distorsión',
        level: 25.5,
        type: 'applied',
        requires: ['fourier-d8'],
        description: 'Filtros pasa-bajas, pasa-altas, pasa-banda y rechaza-banda, condición K e^{-jωt_d}, retardo de grupo y criterio de causalidad de Paley–Wiener.',
        xOffset: 36,
        subcategoryId: 1230,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-modulacion-am-fdm',
        label: 'Modulación en Amplitud (AM / DSB-SC), Demodulación y Multiplexación FDM',
        level: 26.5,
        type: 'applied',
        requires: ['fourier-respuesta-frecuencia-lti', 'fourier-filtros-sin-distorsion'],
        description: 'Análisis espectral de DSB-SC y AM con portadora, índice de modulación, detección síncrona, ancho de banda y multiplexación por división de frecuencia.',
        xOffset: -36,
        subcategoryId: 1231,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-muestreo-nyquist',
        label: 'Teorema de Muestreo de Nyquist–Shannon, Aliasing y Reconstrucción',
        level: 26.5,
        type: 'critical',
        requires: ['fourier-respuesta-frecuencia-lti', 'fourier-filtros-sin-distorsion'],
        description: 'Replicación espectral por muestreo ideal, frecuencia de Nyquist ω_s ≥ 2ω_max, cálculo de frecuencias alias y reconstrucción con filtro interpolador sinc.',
        xOffset: 36,
        subcategoryId: 1232,
        behavior: 'quiz_list'
    },

    // ==========================================
    // DOMINIO IX: FOURIER EN TIEMPO DISCRETO (DTFT, DFT Y FFT) (MIT 6.003 · Stanford EE261 · James 5.8 · Kreyszig 11.9)
    // ==========================================
    {
        id: 'fourier-d9',
        label: 'Dominio IX: Fourier en Tiempo Discreto (DTFT, DFT y FFT)',
        level: 28.0,
        type: 'evaluation',
        requires: ['fourier-modulacion-am-fdm', 'fourier-muestreo-nyquist'],
        description: 'Análisis espectral digital moderno: secuencias periódicas (DTFS), aperiódicas (DTFT), cómputo finito (DFT) y algoritmo rápido FFT.',
        xOffset: 0,
        behavior: 'container'
    },
    {
        id: 'fourier-dtfs-senales-discretas',
        label: 'Señales Discretas y Serie de Fourier en Tiempo Discreto (DTFS)',
        level: 29.0,
        type: 'critical',
        requires: ['fourier-d9'],
        description: 'Periodicidad de exponenciales discretas e^{jΩn}, período fundamental N, ortogonalidad en ℂ^N y suma finita de análisis/síntesis DTFS.',
        xOffset: -36,
        subcategoryId: 1233,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-dtft-respuesta-digital',
        label: 'Transformada de Fourier en Tiempo Discreto (DTFT) y Respuesta H(e^{jΩ})',
        level: 29.0,
        type: 'critical',
        requires: ['fourier-d9'],
        description: 'Periodicidad 2π del espectro digital, pares discretos, ecuaciones en diferencias, filtros FIR/IIR y relación entre Ω y frecuencia analógica ω.',
        xOffset: 36,
        subcategoryId: 1234,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-dft-convolucion-circular',
        label: 'Transformada Discreta de Fourier (DFT), Matriz de Fourier y Convolución Circular',
        level: 30.0,
        type: 'critical',
        requires: ['fourier-dtfs-senales-discretas', 'fourier-dtft-respuesta-digital'],
        description: 'Raíces N-ésimas de la unidad W_N, matriz DFT/IDFT, convolución circular vs. lineal con zero-padding y fuga espectral (leakage).',
        xOffset: -36,
        subcategoryId: 1235,
        behavior: 'quiz_list'
    },
    {
        id: 'fourier-fft-cooley-tukey',
        label: 'Algoritmo FFT (Cooley–Tukey), Complejidad O(N log₂ N) y Resolución Espectral',
        level: 30.0,
        type: 'evaluation',
        requires: ['fourier-dtfs-senales-discretas', 'fourier-dtft-respuesta-digital'],
        description: 'Descomposición divide y vencerás radix-2 (DIT), diagramas mariposa, conteo de operaciones frente a O(N²) y resolución Δf = f_s/N.',
        xOffset: 36,
        subcategoryId: 1236,
        behavior: 'quiz_list'
    },

    // ==========================================
    // MAESTRÍA INTEGRAL EN ANÁLISIS DE FOURIER (DESVINCULADA)
    // ==========================================
    {
        id: 'fourier-mastery',
        label: 'Maestría Integral en Análisis de Fourier',
        level: 31.6,
        type: 'evaluation',
        requires: [],
        description: 'Máximo galardón en Análisis de Fourier: integra ortogonalidad en L², series trigonométrica y compleja, espectros, Parseval, aplicaciones RLC, CTFT, distribuciones de Dirac, filtros, AM, muestreo, DTFT, DFT y FFT.',
        xOffset: 0,
        behavior: 'quiz_list'
    }
];
