// @ts-check
// Compatibilidade dos testes de caracterização da IA 2.0. Os duelos 2.1 usam levels.js.
import { decideFacil, decideMedio } from "./decide.js";

export const BOT_LEVELS = {
  facil: { label: "Fácil", decide: decideFacil, disponivel: true },
  medio: { label: "Médio", decide: decideMedio, disponivel: true },
  dificil: { label: "Difícil", decide: null, disponivel: false },
};

export const BOT_LEVEL_ORDER = ["facil", "medio", "dificil"];

export { decideFacil, decideMedio, legalPlacements } from "./decide.js";
