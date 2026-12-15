import { callApiRpc } from "./api";

export type Intervencao = {
  idIntervencao: number;
  codigo: string;
  nome: string;
  executor: string;
  descricaoGatilho: string;
};

export type Atendimento = {
  idAtendimento: string;
  codigoIntervencao: string;
  intervencao: string;
  executor: string;
  situacao: string;
  resultado: string;
  dataInicio: string;
  dataFim: string | null;
  observacao: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isIntervencao(value: unknown): value is Intervencao {
  if (!isRecord(value)) return false;
  const item = value;
  return (
    Number.isInteger(item.idIntervencao) &&
    typeof item.codigo === "string" &&
    typeof item.nome === "string" &&
    typeof item.executor === "string" &&
    typeof item.descricaoGatilho === "string"
  );
}

function isAtendimento(value: unknown): value is Atendimento {
  if (!isRecord(value)) return false;
  const item = value;
  return (
    typeof item.idAtendimento === "string" &&
    typeof item.codigoIntervencao === "string" &&
    typeof item.intervencao === "string" &&
    typeof item.executor === "string" &&
    typeof item.situacao === "string" &&
    typeof item.resultado === "string" &&
    typeof item.dataInicio === "string" &&
    (typeof item.dataFim === "string" || item.dataFim === null) &&
    (typeof item.observacao === "string" || item.observacao === null)
  );
}

export async function listarIntervencoes(signal: AbortSignal): Promise<Intervencao[]> {
  const result = await callApiRpc("get_intervencoes", undefined, signal);
  if (!Array.isArray(result) || !result.every(isIntervencao)) {
    throw new Error("A resposta do catálogo de intervenções tem formato inválido.");
  }
  return result;
}

export async function buscarHistorico(
  idAluno: string,
  signal: AbortSignal,
): Promise<Atendimento[]> {
  const result = await callApiRpc("get_atendimentos_aluno", { p_id_aluno: idAluno }, signal);
  if (!Array.isArray(result) || !result.every(isAtendimento)) {
    throw new Error("A resposta do histórico de atendimentos tem formato inválido.");
  }
  return result;
}

export async function registrarAtendimento(
  idAluno: string,
  idIntervencao: number,
  observacao: string,
): Promise<Atendimento> {
  const result = await callApiRpc("registrar_atendimento", {
    p_id_aluno: idAluno,
    p_id_intervencao: idIntervencao,
    p_observacao: observacao || null,
  });
  if (!isAtendimento(result)) {
    throw new Error("A resposta do registro de atendimento tem formato inválido.");
  }
  return result;
}
