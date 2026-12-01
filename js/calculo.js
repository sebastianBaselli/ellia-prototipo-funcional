/* Prototipo 4, módulo de cálculo de Ellia. Borrador v0.1.
   Reglas simples de la Tabla 36 de la memoria (10.2). No usa ningún modelo de lenguaje.
   Entrada: el perfil y la operación de data/escenarios.json. Salida: las cifras que ve el participante.
   El nivel de intervención no lo decide este módulo: se asigna de antemano en los datos del escenario. */
(function (raiz) {
  'use strict';

  function suma(lista, campo) {
    return lista.reduce(function (a, x) { return a + x[campo]; }, 0);
  }

  function calcular(perfil, operacion) {
    var M = operacion.monto;
    var n = operacion.cuotas;
    var i = operacion.tasaAnualPorcentaje / 100 / 12;           // tasa mensual = tasa anual / 12 (la CMF la expresa en forma lineal anual)
    var cuota = Math.round(M * i / (1 - Math.pow(1 + i, -n)));  // cuota fija, redondeada al peso
    var total = cuota * n;
    var costo = total - M;

    var compromisosDePago = suma(perfil.compromisosDePago, 'monto');
    var cuotasDeudas = suma(perfil.deudasActuales, 'cuotaMensual');
    var ingreso = perfil.ingresoMensualLiquido;

    var margenPrevio = ingreso - compromisosDePago - cuotasDeudas;
    var margenConCuota = margenPrevio - cuota;
    var compromisosPrevios = compromisosDePago + cuotasDeudas;
    var compromisosConCuota = compromisosPrevios + cuota;

    return {
      tasaMensualPorcentaje: operacion.tasaAnualPorcentaje / 12,
      cuota: cuota,
      total: total,
      costo: costo,
      compromisosDePago: compromisosDePago,
      cuotasDeudas: cuotasDeudas,
      margenPrevio: margenPrevio,
      margenConCuota: margenConCuota,
      compromisosPrevios: compromisosPrevios,
      compromisosConCuota: compromisosConCuota,
      pesoPrevioPorcentaje: compromisosPrevios / ingreso * 100,
      pesoConCuotaPorcentaje: compromisosConCuota / ingreso * 100
    };
  }

  // Formatos en español de Chile: $1.063.512 y 55,8%
  function pesos(x) {
    return '$' + Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function porcentaje(x, decimales) {
    return x.toFixed(decimales).replace('.', ',') + '%';
  }

  var api = { calcular: calcular, pesos: pesos, porcentaje: porcentaje };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.ElliaCalculo = api;
})(typeof window !== 'undefined' ? window : this);
