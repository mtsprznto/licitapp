import { Injectable } from '@nestjs/common';
import { PerfilProveedor } from './entities/perfil-proveedor.entity';
import { Licitacion } from '../licitaciones/entities/licitacion.entity';

export interface LicitacionConScore extends Licitacion {
  score: number;
  razones: string[];
}

@Injectable()
export class MatchingService {
  /**
   * Calcula score 0-100 de relevancia entre un perfil y una licitación.
   *
   * Pesos:
   *   Categoría/rubro match          → 35 pts
   *   Región match                   → 25 pts
   *   Palabras clave en título/desc  → 20 pts
   *   Rango de monto                 → 10 pts
   *   Proximidad cierre (urgencia)   → 10 pts
   */
  calcularScore(
    perfil: PerfilProveedor,
    lic: Licitacion,
  ): { score: number; razones: string[] } {
    let score = 0;
    const razones: string[] = [];

    // Texto base para búsqueda: título + descripción + categoría
    // normalize('NFD') + replace descompone tildes, permitiendo match de
    // "Consultoría" contra títulos que la API entrega sin tilde ("Consultoria")
    // ̀-ͯ = rango Unicode de diacríticos combinados (tildes, diéresis, etc.)
    const normalizar = (s: string) =>
      s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    const textoCompleto = normalizar([
      lic.titulo,
      lic.descripcion ?? '',
      lic.categoria ?? '',
    ].join(' '));

    // 1. Categoría / rubro match (35 pts)
    // Busca en campo categoria Y en el texto completo (título/descripción)
    // para cubrir el caso frecuente donde la API no entrega el campo Rubro.
    if (perfil.rubros.length > 0) {
      const matchCategoria =
        lic.categoria
          ? perfil.rubros.some((r) => {
              const rN = normalizar(r);
              const catN = normalizar(lic.categoria!);
              return catN.includes(rN) || rN.includes(catN);
            })
          : false;

      // Buscar rubros en texto solo como palabras completas (word boundary)
      // para evitar que "TI" matchee en "servicio", "mantención", "terreno", etc.
      const matchTexto = perfil.rubros.some((r) => {
        const rN = normalizar(r);
        if (rN.length <= 2) {
          // Rubros cortos (TI, IT): solo match exacto de palabra
          const regex = new RegExp(`\\b${rN}\\b`, 'i');
          return regex.test(textoCompleto);
        }
        // Rubros largos (Consultoría, Software): substring es suficiente
        return textoCompleto.includes(rN);
      });

      if (matchCategoria) {
        score += 35;
        razones.push('Coincide con tu rubro');
      } else if (matchTexto) {
        score += 20;
        razones.push('Relacionado con tu rubro');
      } else {
        score += 5;
      }
    } else {
      score += 15; // sin preferencia de rubro → bonus neutro
    }

    // 2. Región match (25 pts)
    // Si la licitación no tiene región en la DB (dato incompleto) → neutro +10
    if (perfil.regiones.length > 0 && lic.region) {
      const match = perfil.regiones.some(
        (r) =>
          lic.region!.toLowerCase().includes(r.toLowerCase()) ||
          r.toLowerCase().includes(lic.region!.toLowerCase()),
      );
      if (match) {
        score += 25;
        razones.push('En tu región');
      }
      // región conocida pero no coincide → 0 pts
    } else {
      // sin preferencia de región O sin dato de región → bonus neutro
      score += 10;
    }

    // 3. Palabras clave en título/descripción (20 pts)
    if (perfil.palabrasClave.length > 0) {
      const matches = perfil.palabrasClave.filter((kw) =>
        textoCompleto.includes(normalizar(kw)),
      );
      if (matches.length > 0) {
        score += Math.min(20, matches.length * 7);
        razones.push(`Contiene: ${matches.slice(0, 2).join(', ')}`);
      }
    }

    // 4. Rango de monto (10 pts)
    if (lic.monto_estimado !== null && lic.monto_estimado !== undefined) {
      const monto = Number(lic.monto_estimado);
      const minOk = perfil.montoMin === null || monto >= perfil.montoMin;
      const maxOk = perfil.montoMax === null || monto <= perfil.montoMax;
      if (minOk && maxOk) {
        score += 10;
        razones.push('Monto en tu rango');
      }
    } else {
      score += 5; // sin monto → neutro
    }

    // 5. Urgencia por cierre (10 pts — más puntos si cierra pronto pero no ya)
    if (lic.fecha_cierre) {
      const diasRestantes =
        (new Date(lic.fecha_cierre).getTime() - Date.now()) / 86_400_000;
      if (diasRestantes >= 1 && diasRestantes <= 7) {
        score += 10;
        razones.push('Cierra esta semana');
      } else if (diasRestantes > 7 && diasRestantes <= 30) {
        score += 6;
      } else if (diasRestantes > 30) {
        score += 3;
      }
      // diasRestantes < 1 → ya cerró o cierra hoy → 0 pts urgencia
    }

    return { score: Math.min(100, score), razones };
  }

  /**
   * Filtra y rankea licitaciones vigentes según perfil.
   * Retorna las top N ordenadas por score DESC, fecha_cierre ASC como desempate.
   */
  rankear(
    perfil: PerfilProveedor,
    licitaciones: Licitacion[],
    limit: number,
  ): LicitacionConScore[] {
    const scored: LicitacionConScore[] = licitaciones.map((lic) => {
      const { score, razones } = this.calcularScore(perfil, lic);
      return { ...lic, score, razones };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // desempate: cierra antes primero
      const aFecha = a.fecha_cierre ? new Date(a.fecha_cierre).getTime() : Infinity;
      const bFecha = b.fecha_cierre ? new Date(b.fecha_cierre).getTime() : Infinity;
      return aFecha - bFecha;
    });

    return scored.slice(0, limit);
  }
}
