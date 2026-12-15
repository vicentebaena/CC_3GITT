# CC 3GITT · Laboratorio CC

Aplicación docente para Circuitos de Comunicaciones, Grado en Ingeniería de las Tecnologías de Telecomunicación. Autor: Vicente Baena Lecuyer, Universidad de Sevilla.

## Uso

Abrir `index.html` en un navegador. No requiere instalación, servidor, conexión a Internet ni dependencias externas. Interfaz bilingüe inglés/español, adaptable a escritorio y móvil, con ayuda al pasar el ratón o enfocar controles.

## Idioma

Selector EN/ES arriba a la derecha. Inglés por defecto; la elección se recuerda localmente. Controles, ayudas, advertencias, accesibilidad y textos de las gráficas cambian sin reiniciar los modelos ni alterar parámetros. Las traducciones se incluyen en la app y funcionan sin conexión.

El menú principal se organiza por temas:

- **Figuras de mérito**: Sensibilidad (`#sensibilidad`), la pestaña inicial, e Intermodulación (`#intermodulacion`).
- **Arquitecturas**: Superheterodino (`#superheterodino`), Hartley (`#hartley`) y Conversión directa (`#conversion-directa`).
- **PLL**: Sintetizador (`#sintetizador`), Demodulador FM (`#fm`), Costas BPSK (`#costas`) y Reloj BPSK (`#clock`).

## Sintetizador ADF4351

- Ejemplos comparables de N entero (PFD 1 MHz) y N fraccional (PFD 25 MHz), ambos con pasos de 1 MHz.
- Referencia inicial de 25 MHz. Salida 2441 MHz: INT = 97, FRAC = 16, MOD = 25, divisor RF = 1.
- Diagrama del lazo, respuesta temporal, ilustración de pulsos PFD y distribución del ruido de fase.
- Cambio de canal, reproducción/pausa, avance manual y cursor temporal en la vista PFD.
- Ventana temporal fija de 100 µs por defecto, seleccionable manualmente en Enganche; cambiar f_n o zeta no cambia el eje temporal.
- Controles de frecuencia natural, amortiguamiento y parámetros didácticos avanzados.

## Demodulador FM

Segunda pestaña de la misma aplicación, accesible también con `#fm`.

- Mensaje sinusoidal o de dos tonos, frecuencia, desviación de pico, desajuste de portadora y ruido AWGN activado por defecto con SNR de 30 dB.
- Comparación del mensaje con escala vertical fija de −1,2 a +1,2; señal deseada superpuesta en línea discontinua.
- Lazo de tipo 1 (proporcional) o tipo 2 (PI), con rapidez y amortiguamiento ajustables.
- Tres vistas: diagrama, mensaje original/recuperado con su error, e interior del lazo (fase, detector y tensión de control).
- Ejemplos: mensaje de 1 kHz; mensaje de 15 kHz con desviación de ±75 kHz; lazo estrecho con pérdida de seguimiento.
- Ventana temporal fija seleccionable de 1 a 10 ms, independiente de los parámetros del lazo.
- Error RMS relativo en la segunda mitad de la ventana, sin compensación de ganancia o retardo, y recuento de deslizamientos de ciclo.

Modelo genérico promediado con detector senoidal no lineal, no una simulación del ADF4351. Se integran la diferencia de fase y el estado del filtro mediante RK4. El tipo 1 usa Kp = 2πfc, Ki = 0; el tipo 2 usa Kp = 2ζωn, Ki = ωn². El filtro se reajusta para mantener la dinámica al cambiar K_VCO.

El ruido se añade a la envolvente compleja unitaria antes del detector como AWGN circular, a 2 Mmuestras/s. La SNR se refiere a una banda equivalente de 1 MHz. La semilla fija permite comparaciones reproducibles. No se modelan preénfasis, estéreo, filtros RF ni saturación de tensión del VCO. La tensión se representa respecto a su polarización. Para comparar la salida con el mensaje se retira el desajuste de continua conocido y se normaliza por la desviación de pico.

Pruebas: `node tests/fm-model.test.cjs`.

## Recuperación de portadora BPSK: lazo de Costas

Tercera pestaña, accesible también con `#costas`. Incluye diagrama, constelación antes/después, ramas I/Q con decisiones de bits y adquisición de fase/frecuencia. Las escalas de constelación e I/Q son fijas; la referencia deseada se superpone discontinua. La ventana temporal no se adapta a f_n.

- Controles de tasa de símbolos, desfase inicial, desajuste de frecuencia, frecuencia natural, amortiguamiento y AWGN (E_b/N_0 de 30 dB por defecto).
- Ejemplos de recuperación, ambigüedad de 180 grados y adquisición fallida dentro de una ventana finita.
- Comparación de primer cuarto, último cuarto o toda la ventana para las constelaciones, con los mismos símbolos antes y después. Los colores indican el signo transmitido, conocido por la simulación.
- Piloto conocido de 64 símbolos para resolver la polaridad de las decisiones. La BER excluye ese piloto; el control no modifica I/Q ni el oscilador.

Modelo discreto con una actualización por símbolo, filtros de rama y sincronismo de símbolo ideales. I = m cos(phi_e), Q = m sin(phi_e), por lo que el detector I*Q = 0,5 sin(2 phi_e) tiene pendiente 1 alrededor de 0 y de pi. El filtro PI usa Kp = 2 zeta omega_n, Ki = omega_n^2. Estas ganancias describen la aproximación de pequeña señal; la adquisición es no lineal. f_n se limita a R_s/20. La ventana inicial es de 10 ms y puede ajustarse manualmente entre 5 y 50 ms. No se modelan pulsos, filtros adaptados físicos, adquisición de reloj ni electrónica RF.

La entrada compleja tiene amplitud de símbolo unitaria. AWGN circular tiene varianza por componente 1/(2*10^(E_b/N_0/10)), con semilla fija. BPSK transporta un bit por símbolo, E_s = E_b. El piloto se resuelve por el signo de la correlación entre I y los símbolos conocidos; puede fallar si aún no se ha adquirido la portadora o con ruido elevado. No se usa una polaridad elegida por el resultado deseado.

Las métricas de fase y frecuencia usan el último cuarto. El error de fase RMS se calcula módulo 180 grados, por lo que debe interpretarse junto con la BER para identificar inversiones. Las BER son cocientes medidos en esta ventana, no predicciones teóricas; si no hay datos tras los 64 símbolos de piloto, no se informa BER. Pruebas: `node tests/costas-model.test.cjs`.

## Recuperación de reloj BPSK: PLL clásico por transiciones

Cuarta pestaña, también accesible con `#clock`, en español e inglés. La portadora se supone recuperada. Circuito funcional: señal BPSK demodulada → limitador de cero → detector de transiciones → comparador de fase ideal UP/DN → filtro PI → VCO. El VCO realimenta su reloj al comparador; los flancos descendentes muestrean los bits a medio ciclo de los ascendentes usados como referencia.

Vistas: diagrama, ojo con flancos de muestreo, datos/muestras, pulsos del detector y enganche. En Pulsos se comparan datos limitados, reloj del VCO, UP, DN y tensión instantánea. El ojo y el muestreo mantienen escalas verticales fijas; la ventana temporal se conserva al cambiar la dinámica. Controles de tasa, desfase inicial, error del período libre, roll-off, patrón, f_n, zeta, ganancia del VCO y AWGN (E_b/N_0 = 30 dB por defecto).

La fuente utiliza transmisor RRC y receptor RRC adaptado, de 8 símbolos y 16 muestras/símbolo, con pulsos de energía unitaria y ruido real de varianza N_0/2 antes de recepción. Se detectan los cruces por cero observados de ambas polaridades y se aplica un rearme de T/4. No se usan los bits ideales ni sus tiempos para gobernar el PLL.

El comparador toma la fase del VCO en cada transición recibida. Para un error firmado e en ciclos, emite un pulso de signo e y duración |e|/f_VCO. Es un comparador ideal por eventos; no se simulan sus compuertas. El filtro integra el área exacta de cada pulso, incluso con anchura inferior al paso temporal. Se resuelve el VCO con 64 pasos por T y se localizan sus flancos por continuidad de fase. La interpolación numérica sólo evalúa la forma de onda y los cruces de la simulación.

Para una densidad nominal rho = 0.5 transiciones/bit: Kp = 2*zeta*omega_n/rho, Ki = omega_n^2/rho. Si d(t) es el pulso firmado y x el estado integral, dx/dt = Ki*d, v_c = (Kp*d+x)/K_VCO, f_VCO = f_0 + K_VCO*v_c y d(phi_VCO)/dt = 2*pi*f_VCO. Cambiar K_VCO retoca las ganancias del filtro para conservar f_n y zeta. La densidad real de transiciones altera la dinámica: bits constantes no excitan el detector y el filtro conserva su estado integral.

El modelo limita la frecuencia del VCO a [0.5,1.5] R_s y la corrección integral a +/-0.25 R_s, e informa si alcanza límites. La BER compara los índices de bits originales con muestras tomadas durante la segunda mitad de la ventana; las métricas temporales usan el último cuarto. El ojo se pliega módulo T y no identifica desplazamientos enteros de bit. No se simulan adquisición de portadora, sincronización de trama ni compuertas a nivel de transistor. Pruebas: `node tests/clock-model.test.cjs`.

## Sensibilidad

Laboratorio inicial, accesible también con `#sensibilidad`. La escalera de niveles muestra cómo el ancho de banda, la modulación y la figura de ruido determinan la sensibilidad del receptor DVB-T2. El caso NorDig usa 7,77 MHz, 256-QAM y NF = 6 dB, con una sensibilidad de −82,1 dBm. El ajuste IC Si2151 usa NF = 3,2 dB y da un margen de 2,8 dB.

Pruebas: `node tests/sens-model.test.cjs`.

## Intermodulación

Ejemplo BLE LE 1M de intermodulación de tercer orden, con gráficas de potencia, espectro y señal tras el filtro de canal. El caso Norma BLE parte de interferentes a −50 dBm y un IIP3 de −32,5 dBm. El caso TI CC2642R usa el IIP3 equivalente al resultado de intermodulación de su hoja de datos. Ambos casos sitúan el IM3 en −85 dBm.

Pruebas: `node tests/im3-model.test.cjs`.

## Superheterodino

Ejemplo de radio FM con oscilador local por debajo de la señal deseada. El barrido recorre 87,5–108 MHz y permite comparar el rechazo de imagen de un filtro fijo con el de uno sintonizado, y ver el nivel con el que la imagen llega a la IF. Con el filtro fijo de orden 8, la primera IF seleccionable que cumple los 60 dB de rechazo en toda la banda es 17,7 MHz.

Pruebas: `node tests/superhet-model.test.cjs`.

## Hartley

Cancelación de imagen al sumar las ramas I y Q de un receptor de Hartley. Los fasores muestran el residuo ampliado, y la curva de IRR permite comparar el efecto de los errores de ganancia y fase con el mínimo de 45 dB del MAX1473 y los 60 dB exigidos en el ejemplo de FM.

Pruebas: `node tests/hartley-model.test.cjs`.

## Conversión directa

Constelación 16-QAM con errores de ganancia y fase en I/Q y un desplazamiento de continua que se puede restar. La EVM se calcula tras ajustar una ganancia compleja común. La gráfica compara los errores por separado y en conjunto con los límites de referencia de LTE.

Pruebas: `node tests/directa-model.test.cjs`.

## Modelo y límites del sintetizador

Modelo lineal promediado, de segundo orden y tipo 2, con filtro PI ideal. La simulación integra mediante RK4 el error de fase en el PFD y el estado integral. Se conserva una fase incremental para evitar muestrear la portadora RF. Se reajustan las ganancias del filtro al modificar N, K_VCO, f_n o zeta para conservar la dinámica seleccionada.

H(s) = (2 zeta omega_n s + omega_n^2)/(s^2 + 2 zeta omega_n s + omega_n^2).

f_n es frecuencia natural, no ancho de banda de -3 dB. El establecimiento usa una banda del 1 % del salto de frecuencia (mínimo 1 Hz). El cursor determina el error instantáneo mostrado; la frecuencia RF principal indica el objetivo.

No se modelan adquisición no lineal, saturación, deslizamientos de ciclo, sigma-delta ni espurios. La vista PFD ilustra flancos con una diferencia de fase congelada; no representa una simulación lógica del circuito durante la adquisición. Avisos señalan configuraciones fuera de rango o del dominio lineal. La tensión central de 1,5 V y K_VCO = 100 MHz/V son elecciones didácticas, no una caracterización del ADF4351.

El ruido es un cálculo espectral independiente del transitorio determinista. Se suman potencias de fuentes independientes: referencia/PFD/CP filtrados por H y VCO filtrado por 1-H. Se usa un suelo normalizado PFD/CP de -220 dBc/Hz; las otras curvas son ilustrativas. Las curvas se refieren al nodo VCO, antes del divisor RF. D = T = 0, realimentación fundamental desde el VCO; INT < 75 presupone prescaler 4/5. No es una herramienta de diseño ni programación completa del chip.

Fuente: [hoja de datos ADF4351](https://www.analog.com/media/en/technical-documentation/data-sheets/adf4351.pdf).

## Estructura

- `index.html`: interfaz.
- `app/styles.css`: estilo inspirado en SEC_3GITT.
- `app/model.js`: modelo independiente de la interfaz.
- `app/main.js`: gráficos e interacción del sintetizador.
- `app/fm-model.js`: modelo no lineal del demodulador FM.
- `app/fm-main.js`: controles y gráficos de FM.
- `app/costas-model.js`: modelo discreto del lazo de Costas BPSK.
- `app/costas-main.js`: controles y gráficos de recuperación de portadora.
- `app/clock-model.js`: filtros RRC, detector por transiciones, filtro PI y VCO del PLL clásico.
- `app/clock-main.js`: controles y gráficos de recuperación de reloj.
- `app/sens-model.js` y `app/sens-main.js`: modelo, controles y gráfico de Sensibilidad.
- `app/im3-model.js` y `app/im3-main.js`: modelo, controles y gráficas de Intermodulación.
- `app/superhet-model.js` y `app/superhet-main.js`: modelo, barrido y gráficas de Superheterodino.
- `app/hartley-model.js` y `app/hartley-main.js`: modelo, fasores y curva de rechazo de imagen de Hartley.
- `app/directa-model.js` y `app/directa-main.js`: modelo, constelación y EVM de Conversión directa.
- `app/labs.js`: navegación entre laboratorios y pestañas de PLL.
- `app/i18n.js` y `app/translations.js`: selector y catálogo ES/EN sin servicios externos.
- `tests/model.test.cjs`: comprobaciones del modelo (`node tests/model.test.cjs`).

## GitHub y aplicación publicada

- Repositorio: https://github.com/vicentebaena/CC_3GITT
- Aplicación: https://vicentebaena.github.io/CC_3GITT/

## Licencia

Código MIT. Textos, diagramas y contenido docente CC BY 4.0. Véase LICENSE.md.
