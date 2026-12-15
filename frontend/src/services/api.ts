import { callSupabaseRpc, SupabaseRequestError } from "./supabase";

export type UrgencyLevel = "Crítica" | "Alta" | "Atenção";

export type FilaAtualItem = {
  id: string;
  course: string;
  year: number | null;
  urgency: UrgencyLevel;
  score: number;
  position: number;
  academicYear: number;
  bimester: number;
};

export type StudentCriterion = {
  code: string;
  name: string;
  score: number;
  weight: number;
  contribution: number;
};

export type StudentDiscipline = {
  code: string;
  name: string;
  b1: number | null;
  b2: number | null;
  b3: number | null;
  b4: number | null;
  frequencyPct: number;
  status: string;
};

export type StudentEvidenceDetail = {
  student: FilaAtualItem;
  criteria: StudentCriterion[];
  disciplines: StudentDiscipline[];
};

type ContagemIndicador = { descricao: string; total: number };

export type IndicadoresComplementares = {
  frequenciaFilaAtual: {
    anoLetivo: number | null;
    frequenciaPonderadaMediaPct: number | null;
    estudantesNaFila: number;
    estudantesComDados: number;
    coberturaPct: number | null;
  };
  atendimentos: {
    totalRegistros: number;
    porSituacao: ContagemIndicador[];
    porResultado: ContagemIndicador[];
    taxaMelhora: {
      comMelhora: number;
      denominador: number;
      taxaPct: number | null;
    };
  };
};

type FilaAtualApiItem = {
  posicao: number;
  idAluno: string;
  curso: string;
  serieAtual: number | null;
  score: number;
  nivelUrgencia: UrgencyLevel;
  anoLetivo: number;
  bimestre: number;
};

type StudentEvidenceApiItem = FilaAtualApiItem & {
  criterios: StudentCriterionApiItem[];
  disciplinas: StudentDisciplineApiItem[];
};

type StudentCriterionApiItem = {
  codigo: string;
  nome: string;
  nota: number;
  peso: number;
  contribuicao: number;
};

type StudentDisciplineApiItem = {
  codigo: string;
  nome: string;
  notaB1: number | null;
  notaB2: number | null;
  notaB3: number | null;
  notaB4: number | null;
  frequenciaPct: number;
  situacao: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function callApiRpc(
  name: string,
  args?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<unknown> {
  try {
    return await callSupabaseRpc(name, args, signal);
  } catch (error) {
    if (error instanceof SupabaseRequestError) {
      const status =
        error.code === "P0002"
          ? 404
          : error.code === "22023"
            ? 400
            : error.code === "23503"
              ? 409
              : 500;
      throw new ApiError(error.message, status);
    }
    throw error;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFilaAtualApiItem(value: unknown): value is FilaAtualApiItem & Record<string, unknown> {
  if (!isRecord(value)) return false;
  const item = value;
  return (
    typeof item.posicao === "number" &&
    typeof item.idAluno === "string" &&
    typeof item.curso === "string" &&
    (typeof item.serieAtual === "number" || item.serieAtual === null) &&
    typeof item.score === "number" &&
    (item.nivelUrgencia === "Crítica" ||
      item.nivelUrgencia === "Alta" ||
      item.nivelUrgencia === "Atenção") &&
    typeof item.anoLetivo === "number" &&
    typeof item.bimestre === "number"
  );
}

function isStudentCriterion(value: unknown): value is StudentCriterionApiItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.codigo === "string" &&
    typeof value.nome === "string" &&
    typeof value.nota === "number" &&
    typeof value.peso === "number" &&
    typeof value.contribuicao === "number"
  );
}

function isStudentDiscipline(value: unknown): value is StudentDisciplineApiItem {
  if (!isRecord(value)) return false;
  const isGrade = (grade: unknown) => typeof grade === "number" || grade === null;
  return (
    typeof value.codigo === "string" &&
    typeof value.nome === "string" &&
    isGrade(value.notaB1) &&
    isGrade(value.notaB2) &&
    isGrade(value.notaB3) &&
    isGrade(value.notaB4) &&
    typeof value.frequenciaPct === "number" &&
    typeof value.situacao === "string"
  );
}

function isStudentEvidenceApiItem(value: unknown): value is StudentEvidenceApiItem {
  if (!isRecord(value) || !isFilaAtualApiItem(value)) return false;
  return (
    Array.isArray(value.criterios) &&
    value.criterios.every(isStudentCriterion) &&
    Array.isArray(value.disciplinas) &&
    value.disciplinas.every(isStudentDiscipline)
  );
}

function mapFilaAtualItem(item: FilaAtualApiItem): FilaAtualItem {
  return {
    id: item.idAluno,
    course: item.curso,
    year: item.serieAtual,
    urgency: item.nivelUrgencia,
    score: item.score,
    position: item.posicao,
    academicYear: item.anoLetivo,
    bimester: item.bimestre,
  };
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isNullablePercentage(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isIndicatorCount(value: unknown): value is ContagemIndicador {
  return isRecord(value) && typeof value.descricao === "string" && isCount(value.total);
}

function isIndicadoresComplementares(value: unknown): value is IndicadoresComplementares {
  if (!isRecord(value)) return false;
  const { frequenciaFilaAtual: frequencia, atendimentos } = value;
  if (!isRecord(frequencia) || !isRecord(atendimentos)) return false;
  const { taxaMelhora } = atendimentos;

  return (
    (frequencia.anoLetivo === null || isCount(frequencia.anoLetivo)) &&
    isNullablePercentage(frequencia.frequenciaPonderadaMediaPct) &&
    isCount(frequencia.estudantesNaFila) &&
    isCount(frequencia.estudantesComDados) &&
    isNullablePercentage(frequencia.coberturaPct) &&
    isCount(atendimentos.totalRegistros) &&
    Array.isArray(atendimentos.porSituacao) &&
    atendimentos.porSituacao.every(isIndicatorCount) &&
    Array.isArray(atendimentos.porResultado) &&
    atendimentos.porResultado.every(isIndicatorCount) &&
    isRecord(taxaMelhora) &&
    isCount(taxaMelhora.comMelhora) &&
    isCount(taxaMelhora.denominador) &&
    isNullablePercentage(taxaMelhora.taxaPct)
  );
}

export async function fetchIndicadoresComplementares(
  signal: AbortSignal,
): Promise<IndicadoresComplementares> {
  const payload = await callApiRpc("get_indicadores_complementares", undefined, signal);
  if (!isIndicadoresComplementares(payload)) {
    throw new Error("A resposta dos indicadores complementares tem formato inválido.");
  }
  return payload;
}

export async function fetchFilaAtual(): Promise<FilaAtualItem[]> {
  const payload = await callApiRpc("get_fila_atual");
  if (!Array.isArray(payload) || !payload.every(isFilaAtualApiItem)) {
    throw new Error("A resposta da fila de priorização tem formato inválido.");
  }

  return payload.map(mapFilaAtualItem);
}

export async function fetchStudentEvidence(id: string): Promise<StudentEvidenceDetail> {
  if (!id) {
    throw new Error("O identificador do estudante é obrigatório.");
  }

  const payload = await callApiRpc("get_student_evidence", { p_id_aluno: id });
  if (!isStudentEvidenceApiItem(payload) || payload.idAluno !== id) {
    throw new Error("A resposta das evidências do estudante tem formato inválido.");
  }

  return {
    student: mapFilaAtualItem(payload),
    criteria: payload.criterios.map((criterion) => ({
      code: criterion.codigo,
      name: criterion.nome,
      score: criterion.nota,
      weight: criterion.peso,
      contribution: criterion.contribuicao,
    })),
    disciplines: payload.disciplinas.map((discipline) => ({
      code: discipline.codigo,
      name: discipline.nome,
      b1: discipline.notaB1,
      b2: discipline.notaB2,
      b3: discipline.notaB3,
      b4: discipline.notaB4,
      frequencyPct: discipline.frequenciaPct,
      status: discipline.situacao,
    })),
  };
}
