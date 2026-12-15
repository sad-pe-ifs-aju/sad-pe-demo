import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { callSupabaseRpcMock } = vi.hoisted(() => ({ callSupabaseRpcMock: vi.fn() }));

vi.mock("./supabase", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./supabase")>();
  return { ...actual, callSupabaseRpc: callSupabaseRpcMock };
});

import {
  ApiError,
  fetchFilaAtual,
  fetchIndicadoresComplementares,
  fetchStudentEvidence,
} from "./api";
import { SupabaseRequestError } from "./supabase";

beforeEach(() => {
  callSupabaseRpcMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchIndicadoresComplementares", () => {
  it("preserva o contrato de ausência de dados do Supabase", async () => {
    const payload = {
      frequenciaFilaAtual: {
        anoLetivo: null,
        frequenciaPonderadaMediaPct: null,
        estudantesNaFila: 0,
        estudantesComDados: 0,
        coberturaPct: null,
      },
      atendimentos: {
        totalRegistros: 0,
        porSituacao: [{ descricao: "Concluído", total: 0 }],
        porResultado: [{ descricao: "Com melhora", total: 0 }],
        taxaMelhora: { comMelhora: 0, denominador: 0, taxaPct: null },
      },
    };
    callSupabaseRpcMock.mockResolvedValue(payload);
    const signal = new AbortController().signal;

    await expect(fetchIndicadoresComplementares(signal)).resolves.toEqual(payload);
    expect(callSupabaseRpcMock).toHaveBeenCalledWith(
      "get_indicadores_complementares",
      undefined,
      signal,
    );
  });

  it("propaga falhas do Supabase e rejeita respostas inválidas", async () => {
    callSupabaseRpcMock.mockRejectedValueOnce(
      new SupabaseRequestError("Falha na consulta.", "XX000"),
    );
    callSupabaseRpcMock.mockResolvedValueOnce({ frequenciaFilaAtual: {} });

    await expect(
      fetchIndicadoresComplementares(new AbortController().signal),
    ).rejects.toMatchObject({ status: 500 });
    await expect(fetchIndicadoresComplementares(new AbortController().signal)).rejects.toThrow(
      "formato inválido",
    );
  });
});

describe("fetchFilaAtual", () => {
  it("mapeia a fila do RPC para o modelo usado pela interface", async () => {
    callSupabaseRpcMock.mockResolvedValue([
      {
        posicao: 1,
        idAluno: "ID-ANON-001",
        curso: "Curso de exemplo",
        serieAtual: 2,
        score: 78.5,
        nivelUrgencia: "Crítica",
        anoLetivo: 2026,
        bimestre: 1,
      },
    ]);

    await expect(fetchFilaAtual()).resolves.toEqual([
      {
        id: "ID-ANON-001",
        course: "Curso de exemplo",
        year: 2,
        urgency: "Crítica",
        score: 78.5,
        position: 1,
        academicYear: 2026,
        bimester: 1,
      },
    ]);
    expect(callSupabaseRpcMock).toHaveBeenCalledWith("get_fila_atual", undefined, undefined);
  });

  it("propaga falhas em vez de substituir a fila por dados falsos", async () => {
    callSupabaseRpcMock.mockRejectedValue(new Error("conexão indisponível"));

    await expect(fetchFilaAtual()).rejects.toThrow("conexão indisponível");
  });

  it("rejeita respostas que não correspondem ao contrato da fila", async () => {
    callSupabaseRpcMock.mockResolvedValue([
      {
        posicao: 1,
        idAluno: "ID-ANON-001",
        curso: "Curso de exemplo",
        serieAtual: null,
        score: 78.5,
        nivelUrgencia: "Desconhecida",
        anoLetivo: 2026,
        bimestre: 1,
      },
    ]);

    await expect(fetchFilaAtual()).rejects.toThrow("formato inválido");
  });
});

describe("fetchStudentEvidence", () => {
  it("mantém o identificador como texto e valida o retorno do RPC", async () => {
    callSupabaseRpcMock.mockResolvedValue({
      posicao: 1,
      idAluno: "000123",
      curso: "Curso sintético",
      serieAtual: 2,
      score: 78.5,
      nivelUrgencia: "Crítica",
      anoLetivo: 2026,
      bimestre: 1,
      criterios: [
        {
          codigo: "CRIT-1",
          nome: "Critério sintético",
          nota: 50,
          peso: 0.25,
          contribuicao: 12.5,
        },
      ],
      disciplinas: [
        {
          codigo: "DISC-1",
          nome: "Disciplina sintética",
          notaB1: 6.5,
          notaB2: null,
          notaB3: null,
          notaB4: null,
          frequenciaPct: 82.5,
          situacao: "Em curso",
        },
      ],
    });

    await expect(fetchStudentEvidence("000123")).resolves.toEqual({
      student: {
        id: "000123",
        course: "Curso sintético",
        year: 2,
        urgency: "Crítica",
        score: 78.5,
        position: 1,
        academicYear: 2026,
        bimester: 1,
      },
      criteria: [
        {
          code: "CRIT-1",
          name: "Critério sintético",
          score: 50,
          weight: 0.25,
          contribution: 12.5,
        },
      ],
      disciplines: [
        {
          code: "DISC-1",
          name: "Disciplina sintética",
          b1: 6.5,
          b2: null,
          b3: null,
          b4: null,
          frequencyPct: 82.5,
          status: "Em curso",
        },
      ],
    });
    expect(callSupabaseRpcMock).toHaveBeenCalledWith(
      "get_student_evidence",
      {
        p_id_aluno: "000123",
      },
      undefined,
    );
  });

  it("mapeia estudante inexistente para 404", async () => {
    callSupabaseRpcMock.mockRejectedValue(
      new SupabaseRequestError("Estudante não encontrado.", "P0002"),
    );

    await expect(fetchStudentEvidence("100000")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    } satisfies Partial<ApiError>);
  });

  it("rejeita evidências que não correspondem ao contrato", async () => {
    callSupabaseRpcMock.mockResolvedValue({
      posicao: 1,
      idAluno: "ANON-ID-001",
      curso: "Curso sintético",
      serieAtual: null,
      score: 42,
      nivelUrgencia: "Desconhecida",
      anoLetivo: 2026,
      bimestre: 1,
      criterios: [],
      disciplinas: [],
    });

    await expect(fetchStudentEvidence("ANON-ID-001")).rejects.toThrow("formato inválido");
  });
});
