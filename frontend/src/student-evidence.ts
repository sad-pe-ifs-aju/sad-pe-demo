export type GradeBimestre = {
  disciplineCode: string;
  subject: string;
  b1: number | null;
  b2: number | null;
  b3: number | null;
  b4: number | null;
  frequencyPct: number;
  status: string;
};

export type CriterionContribution = {
  code: string;
  name: string;
  score: number; // 0 a 100
  weight: number; // ex: 0.30
  contribution: number; // score * weight
};

export type StudentEvidence = {
  studentId: string;
  score: number;
  urgencyLevel: "Crítica" | "Alta" | "Atenção";
  explanation: string;
  nextStep: string;
  grades: GradeBimestre[];
  criteria: CriterionContribution[];
  attendance: {
    overallFrequencyPct: number;
    previousSituationsCount: number;
  };
  lastContact: {
    date: string;
    outcome: string;
    summary: string;
  };
};

export const PASSING_GRADE = 6.0;
export const MIN_FREQUENCY = 75.0;

export const calculatePartialAverage = (grade: GradeBimestre): number | null => {
  const validGrades = [grade.b1, grade.b2, grade.b3, grade.b4].filter(
    (n): n is number => n !== null && n !== undefined
  );
  if (validGrades.length === 0) return null;
  const sum = validGrades.reduce((acc, curr) => acc + curr, 0);
  return Number((sum / validGrades.length).toFixed(1));
};

// Dados de fallback para visualização enquanto a API Java não está conectada
export const mockStudentEvidence: Record<string, StudentEvidence> = {
  "202500241": {
    studentId: "202500241",
    score: 78.5,
    urgencyLevel: "Crítica",
    explanation:
      "Score de priorização em 78,5 pontos (faixa Crítica). Frequência geral em 62% e queda de rendimento em disciplinas do núcleo básico e técnico.",
    nextStep:
      "Realizar contato com a família (INT-07) e encaminhar para acompanhamento pedagógico individual (INT-06).",
    grades: [
      {
        disciplineCode: "1042MAT",
        subject: "Matemática",
        b1: 5.5,
        b2: 4.5,
        b3: null,
        b4: null,
        frequencyPct: 60.0,
        status: "Em curso",
      },
      {
        disciplineCode: "1042FIS",
        subject: "Física",
        b1: 6.0,
        b2: 5.0,
        b3: null,
        b4: null,
        frequencyPct: 64.0,
        status: "Em curso",
      },
      {
        disciplineCode: "1042POO",
        subject: "Programação Orientada a Objetos",
        b1: 6.5,
        b2: 5.5,
        b3: null,
        b4: null,
        frequencyPct: 62.0,
        status: "Em curso",
      },
    ],
    criteria: [
      { code: "FREQ", name: "Frequência", score: 90, weight: 0.375, contribution: 33.75 },
      { code: "GRAV", name: "Gravidade acadêmica", score: 75, weight: 0.3125, contribution: 23.44 },
      { code: "VULN", name: "Vulnerabilidade", score: 65, weight: 0.1875, contribution: 12.19 },
      { code: "HIST", name: "Histórico", score: 73, weight: 0.125, contribution: 9.12 },
    ],
    attendance: {
      overallFrequencyPct: 62.0,
      previousSituationsCount: 0,
    },
    lastContact: {
      date: "07 out.",
      outcome: "Em andamento",
      summary: "Tentativa pelo canal institucional realizada pelo Setor pedagógico.",
    },
  },
  "202500318": {
    studentId: "202500318",
    score: 68.0,
    urgencyLevel: "Alta",
    explanation:
      "Score de priorização em 68,0 pontos (faixa Alta). Baixo rendimento concentrado em Matemática e Circuitos Elétricos I.",
    nextStep:
      "Encaminhar para Monitoria da disciplina (INT-02) e Nivelamento em Matemática/Física (INT-04).",
    grades: [
      {
        disciplineCode: "1011MAT",
        subject: "Matemática",
        b1: 3.5,
        b2: 4.5,
        b3: null,
        b4: null,
        frequencyPct: 72.0,
        status: "Em curso",
      },
      {
        disciplineCode: "1011FIS",
        subject: "Física",
        b1: 6.5,
        b2: 7.0,
        b3: null,
        b4: null,
        frequencyPct: 76.0,
        status: "Em curso",
      },
    ],
    criteria: [
      { code: "FREQ", name: "Frequência", score: 60, weight: 0.3, contribution: 18.0 },
      { code: "GRAV", name: "Gravidade acadêmica", score: 85, weight: 0.25, contribution: 21.25 },
      { code: "INTANT", name: "Intervenções anteriores sem efeito", score: 70, weight: 0.2, contribution: 14.0 },
      { code: "VULN", name: "Vulnerabilidade", score: 55, weight: 0.15, contribution: 8.25 },
      { code: "HIST", name: "Histórico", score: 65, weight: 0.1, contribution: 6.5 },
    ],
    attendance: {
      overallFrequencyPct: 74.0,
      previousSituationsCount: 1,
    },
    lastContact: {
      date: "08 out.",
      outcome: "Em andamento",
      summary: "Acolhimento agendado com Pedagogia / coordenação.",
    },
  },
  "202500187": {
    studentId: "202500187",
    score: 41.5,
    urgencyLevel: "Atenção",
    explanation:
      "Score de priorização em 41,5 pontos (faixa Atenção). Frequência estável, mas com sinal de alerta em Química Geral.",
    nextStep:
      "Acompanhar evolução no próximo bimestre via plantão do professor (INT-03).",
    grades: [
      {
        disciplineCode: "1051QGE",
        subject: "Química Geral",
        b1: 5.5,
        b2: 5.0,
        b3: null,
        b4: null,
        frequencyPct: 86.0,
        status: "Em curso",
      },
      {
        disciplineCode: "1051MAT",
        subject: "Matemática",
        b1: 7.5,
        b2: 7.0,
        b3: null,
        b4: null,
        frequencyPct: 90.0,
        status: "Em curso",
      },
    ],
    criteria: [
      { code: "FREQ", name: "Frequência", score: 30, weight: 0.375, contribution: 11.25 },
      { code: "GRAV", name: "Gravidade acadêmica", score: 55, weight: 0.3125, contribution: 17.19 },
      { code: "VULN", name: "Vulnerabilidade", score: 40, weight: 0.1875, contribution: 7.5 },
      { code: "HIST", name: "Histórico", score: 44, weight: 0.125, contribution: 5.56 },
    ],
    attendance: {
      overallFrequencyPct: 88.0,
      previousSituationsCount: 0,
    },
    lastContact: {
      date: "06 out.",
      outcome: "Concluído",
      summary: "Orientação inicial registrada pelo Docente da área.",
    },
  },
};