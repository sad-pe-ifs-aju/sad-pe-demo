import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Clock3,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ApiError, fetchFilaAtual, fetchStudentEvidence } from "./services/api";
import type {
  FilaAtualItem,
  StudentEvidenceDetail,
  UrgencyLevel,
} from "./services/api";
import { StudentSignals } from "./components/StudentSignals";
import { IndicadoresComplementaresPanel } from "./components/overview/IndicadoresComplementaresPanel";
import { IntervencoesPage } from "./pages/IntervencoesPage";

type Page =
  | "welcome"
  | "login"
  | "overview"
  | "risks"
  | "student"
  | "student-details"
  | "reports";
type SortKey = "priority" | "id" | "course" | "urgency";
type StudentSort = { key: SortKey; direction: "asc" | "desc" };

const sortOptions: { value: string; label: string; sort: StudentSort }[] = [
  {
    value: "priority-asc",
    label: "Urgência de cuidado (maior score)",
    sort: { key: "priority", direction: "asc" },
  },
  { value: "id-asc", label: "Matrícula / ID · Crescente", sort: { key: "id", direction: "asc" } },
  { value: "id-desc", label: "Matrícula / ID · Decrescente", sort: { key: "id", direction: "desc" } },
  {
    value: "course-asc",
    label: "Curso / série · A a Z",
    sort: { key: "course", direction: "asc" },
  },
  {
    value: "course-desc",
    label: "Curso / série · Z a A",
    sort: { key: "course", direction: "desc" },
  },
  {
    value: "urgency-asc",
    label: "Nível · Crítica primeiro",
    sort: { key: "urgency", direction: "asc" },
  },
  {
    value: "urgency-desc",
    label: "Nível · Atenção primeiro",
    sort: { key: "urgency", direction: "desc" },
  },
];

const studentCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const urgencyPriority: Record<UrgencyLevel, number> = { Crítica: 0, Alta: 1, Atenção: 2 };

const urgencyInfo: Record<
  UrgencyLevel,
  { color: string; icon: LucideIcon; detail: string }
> = {
  Crítica: { color: "red", icon: TriangleAlert, detail: "Contato e escuta prioritários" },
  Alta: { color: "amber", icon: CircleAlert, detail: "Acompanhamento próximo" },
  Atenção: { color: "blue", icon: Eye, detail: "Monitoramento e prevenção" },
};

const formatUrgency = (urgency: UrgencyLevel) => `Urgência ${urgency.toLowerCase()}`;

function Icon({
  icon: Component,
  size = 18,
  ...props
}: {
  icon: LucideIcon;
  size?: number;
  className?: string;
}) {
  return <Component size={size} strokeWidth={1.7} {...props} />;
}

function StudentAvatar({ large = false }: { large?: boolean }) {
  return (
    <span className={`avatar ${large ? "large" : ""}`} aria-hidden="true">
      <GraduationCap size={large ? 26 : 18} strokeWidth={1.8} />
    </span>
  );
}

function Badge({ urgency }: { urgency: UrgencyLevel }) {
  const info = urgencyInfo[urgency];
  return (
    <span className={`badge ${info.color}`}>
      <Icon icon={info.icon} size={13} />
      {formatUrgency(urgency)}
    </span>
  );
}

function SortableHeader({
  label,
  column,
  sort,
  onSort,
}: {
  label: string;
  column: Exclude<SortKey, "priority">;
  sort: StudentSort;
  onSort: (column: Exclude<SortKey, "priority">) => void;
}) {
  const active = sort.key === column;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        className={`table-sort-button ${active ? "active" : ""}`}
        onClick={() => onSort(column)}
        title={
          active
            ? `Inverter ordenação por ${label.toLowerCase()}`
            : `Ordenar por ${label.toLowerCase()}`
        }
      >
        {label}
        <Icon
          icon={active ? (sort.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown}
          size={12}
        />
      </button>
    </th>
  );
}

function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <div className={`brand ${light ? "light" : ""} ${compact ? "compact" : ""}`}>
      <span className="brand-mark">
        <svg
          viewBox="0 0 42 57"
          width="30"
          height="41"
          role="img"
          aria-label="Símbolo inspirado no Instituto Federal de Sergipe"
        >
          <circle cx="6" cy="6" r="6" fill="#e76c60" />
          {[
            [15, 0],
            [30, 0],
            [0, 15],
            [15, 15],
            [0, 30],
            [15, 30],
            [30, 30],
            [0, 45],
            [15, 45],
          ].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="12" height="12" rx="2" fill="currentColor" />
          ))}
        </svg>
      </span>
      {!compact && (
        <div>
          <strong>SAD-PE</strong>
          <span>Sistema de Apoio à Decisão para Permanência e Êxito</span>
        </div>
      )}
    </div>
  );
}

function Login({ onBack, onSuccess }: { onBack: () => void; onSuccess: () => void }) {
  const [error, setError] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  return (
    <main className="min-h-dvh bg-[#eef3eb] px-4 py-8 text-sm text-[#163f36] sm:py-14">
      <div className="mx-auto max-w-md">
        <button
          type="button"
          className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          onClick={onBack}
        >
          <ArrowLeft size={17} aria-hidden="true" /> Voltar ao início
        </button>
        <section
          className="rounded-2xl border border-[#dce5d9] bg-white p-5 shadow-sm sm:p-8"
          aria-labelledby="login-title"
        >
          <Logo />
          <div className="mt-7 flex items-center gap-2 font-semibold text-[#226b55]">
            <LockKeyhole size={17} aria-hidden="true" /> Acesso institucional
          </div>
          <h1 ref={title} tabIndex={-1} id="login-title" className="mt-2 text-3xl">
            Entrar no painel
          </h1>
          <p className="mt-2 text-[#486257]">
            Equipe de acompanhamento · Campus Aracaju
            <br />
            2026 · 1º Bimestre
          </p>
          <form
            className="mt-6 grid gap-4"
            onChange={() => setError(false)}
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              if (values.get("username") === "admin" && values.get("password") === "admin")
                onSuccess();
              else setError(true);
            }}
          >
            <label className="grid gap-2 font-semibold">
              Usuário
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                required
                aria-invalid={error}
                className="min-h-11 w-full rounded-lg border border-[#81978b] px-3 outline-offset-2 focus-visible:outline-2"
              />
            </label>
            <label className="grid gap-2 font-semibold">
              Senha
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={error}
                className="min-h-11 w-full rounded-lg border border-[#81978b] px-3 outline-offset-2 focus-visible:outline-2"
              />
            </label>
            {error && (
              <p role="alert" className="text-[#a12c28]">
                Usuário ou senha incorretos. Tente novamente.
              </p>
            )}
            <button
              type="submit"
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#226b55] font-semibold text-white hover:bg-[#164e3d]"
            >
              Entrar <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const focusable = ref.current?.querySelector<HTMLElement>("input, select, textarea, button");
    focusable?.focus();
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const items = ref.current?.querySelectorAll<HTMLElement>(
          "button, input, select, textarea, [href]",
        );
        if (!items?.length) return;
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-title">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Fechar" onClick={onClose}>
            <Icon icon={X} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ExportMenu({
  data,
  report = false,
  notify,
}: {
  data: object[];
  report?: boolean;
  notify: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  async function exportFile(type: string) {
    setOpen(false);
    if (type === "PDF" || type === "Completo") {
      const popup = window.open("", "_blank");
      if (!popup) {
        notify("Permita pop-ups para abrir o relatório de impressão.");
        return;
      }
      const escape = (value: unknown) =>
        String(value ?? "").replace(
          /[&<>"']/g,
          (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
        );
      popup.document.write(
        `<html lang="pt-BR"><head><title>SAD-PE — Relatório</title><style>body{font:12px Arial;padding:36px;color:#193e37}h1{font-size:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:9px;text-align:left}p{color:#687873}@media print{@page{size:landscape}}</style></head><body><h1>SAD-PE — Sistema de Apoio à Decisão para Permanência e Êxito</h1><h2>${type === "Completo" ? "Relatório gerencial completo" : "Relatório de priorização"}</h2><p>Campus Aracaju · 2026 · 1º Bimestre</p><table><thead><tr>${Object.keys(
          data[0] || {},
        )
          .map((k) => `<th>${escape(k)}</th>`)
          .join("")}</tr></thead><tbody>${data
          .map(
            (row) =>
              `<tr>${Object.values(row)
                .map((v) => `<td>${escape(v)}</td>`)
                .join("")}</tr>`,
          )
          .join(
            "",
          )}</tbody></table><p>A priorização orienta a avaliação humana, não substitui o diálogo com o estudante.</p><script>window.onload=()=>window.print()</script></body></html>`,
      );
      popup.document.close();
      return;
    }
    if (type === "XLSX" || type === "CSV") {
      try {
        const XLSX = await import("xlsx");
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data), "Priorizacao");
        XLSX.writeFile(workbook, `sad-pe-2026-b1.${type.toLowerCase()}`, {
          bookType: type === "CSV" ? "csv" : "xlsx",
        });
      } catch {
        notify("Não foi possível exportar. Tente novamente.");
        return;
      }
    } else {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "sad-pe-2026-b1.json";
      a.click();
      URL.revokeObjectURL(url);
    }
    notify(`Arquivo ${type} exportado com sucesso.`);
  }
  return (
    <div className="dropdown-anchor" ref={ref}>
      <button className="button secondary" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon icon={Download} />
        {report ? "Exportar resumo / dados" : "Exportar lista"}
        <Icon icon={ChevronDown} size={15} />
      </button>
      {open && (
        <div className="dropdown export-menu">
          <div className="dropdown-label">EXPORTAR DADOS DA FILA</div>
          {[
            {
              type: "CSV",
              title: "Exportar planilha",
              sub: ".CSV · Dados brutos",
              icon: FileSpreadsheet,
            },
            {
              type: "XLSX",
              title: "Exportar Excel",
              sub: ".XLSX · Com filtros aplicados",
              icon: FileSpreadsheet,
            },
            {
              type: "PDF",
              title: "Exportar relatório",
              sub: ".PDF · Salvar pela impressão",
              icon: FileText,
            },
            {
              type: report ? "Completo" : "JSON",
              title: report ? "Relatório gerencial completo" : "Exportar JSON",
              sub: report ? "Indicadores e panorama geral" : ".JSON · Integração",
              icon: report ? BookOpen : FileJson,
            },
          ].map((item) => (
            <button key={item.type} onClick={() => exportFile(item.type)}>
              <Icon icon={item.icon} />
              <span>
                {item.title}
                <small>{item.sub}</small>
              </span>
              <Icon icon={ArrowUpRight} size={15} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("welcome");
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState<"profile" | "notifications" | null>(null);
  const [modal, setModal] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [period, setPeriod] = useState("Período informado pela execução");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [course, setCourse] = useState("all");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [showResults, setShowResults] = useState(false);
  const [sort, setSort] = useState<StudentSort>({ key: "priority", direction: "asc" });

  const [students, setStudents] = useState<FilaAtualItem[]>([]);
  const [queueError, setQueueError] = useState("");
  const [queueLoading, setQueueLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [alunoIntervencao, setAlunoIntervencao] = useState<string | null>(null);
  const [studentDetailsReturnPage, setStudentDetailsReturnPage] = useState<Page>("risks");
  const [studentEvidence, setStudentEvidence] = useState<StudentEvidenceDetail | null>(null);
  const [studentEvidenceLoading, setStudentEvidenceLoading] = useState(false);
  const [studentEvidenceError, setStudentEvidenceError] = useState<{
    status: number | null;
    message: string;
  } | null>(null);
  const [studentEvidenceRequest, setStudentEvidenceRequest] = useState(0);

  useEffect(() => {
    let active = true;
    fetchFilaAtual()
      .then((data) => {
        if (!active) return;
        setStudents(data);
        if (data[0]) {
          setPeriod(`${data[0].academicYear} · ${data[0].bimester}º Bimestre`);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setQueueError(
          error instanceof Error ? error.message : "Não foi possível carregar a fila atual.",
        );
      })
      .finally(() => {
        if (active) setQueueLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (page !== "student-details" || selectedStudentId === null) return;

    let active = true;
    setStudentEvidence(null);
    setStudentEvidenceError(null);
    setStudentEvidenceLoading(true);
    fetchStudentEvidence(selectedStudentId)
      .then((data) => {
        if (active) setStudentEvidence(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStudentEvidenceError({
          status: error instanceof ApiError ? error.status : null,
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as evidências do estudante.",
        });
      })
      .finally(() => {
        if (active) setStudentEvidenceLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, selectedStudentId, studentEvidenceRequest]);

  function sortByColumn(column: Exclude<SortKey, "priority">) {
    setSort((previous) => ({
      key: column,
      direction:
        previous.key === column
          ? previous.direction === "asc"
            ? "desc"
            : "asc"
          : "asc",
    }));
  }

  const [chartUrgency, setChartUrgency] = useState<UrgencyLevel | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);

  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(text: string) {
    setToast(text);
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(""), 4500);
  }
  function navigate(next: Page) {
    setPage(next);
    setMenu(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openStudentDetails(item: FilaAtualItem) {
    setStudentDetailsReturnPage(page);
    setSelectedStudentId(item.id);
    navigate("student-details");
  }
  function filterUrgency(value: string) {
    setUrgencyFilter(value);
    setTab("all");
    setShowResults(true);
    navigate("risks");
  }

  const filtered = students
    .filter(
      (s) =>
        (urgencyFilter === "all" || s.urgency === urgencyFilter) &&
        (course === "all" || s.course === course) &&
        (s.id.toLowerCase().includes(search.toLowerCase()) ||
          s.course.toLowerCase().includes(search.toLowerCase())) &&
        (tab === "all" ||
          (tab === "priority" && s.urgency !== "Atenção") ||
          (tab === "contact" && s.urgency === "Crítica")),
    )
    .sort((a, b) => {
      let comparison = 0;
      switch (sort.key) {
        case "id":
          comparison = studentCollator.compare(a.id, b.id);
          break;
        case "course":
          comparison =
            studentCollator.compare(a.course, b.course) ||
            (a.year ?? 0) - (b.year ?? 0);
          break;
        case "urgency":
          comparison = urgencyPriority[a.urgency] - urgencyPriority[b.urgency];
          break;
        case "priority":
          comparison = b.score - a.score;
          break;
      }
      return (
        comparison * (sort.direction === "asc" ? 1 : -1) ||
        studentCollator.compare(a.id, b.id)
      );
    });

  const exportData = (items: FilaAtualItem[]) =>
    items.map((s) => ({
      Identificador: `Estudante #${s.id}`,
      Curso: s.course,
      Série: s.year === null ? "Não informada" : `${s.year}º ano`,
      Score: s.score,
      Urgência: formatUrgency(s.urgency),
      Posição: s.position,
      AnoLetivo: s.academicYear,
      Bimestre: s.bimester,
    }));

  const isAnalysis = page === "overview" || page === "reports";
  const priorityStudents = students.filter((s) => s.urgency === "Crítica" || s.urgency === "Alta");
  const urgencyCounts = {
    Crítica: students.filter((s) => s.urgency === "Crítica").length,
    Alta: students.filter((s) => s.urgency === "Alta").length,
    Atenção: students.filter((s) => s.urgency === "Atenção").length,
  };
  const totalStudents = students.length;
  const studentsByCourse = students.reduce<Record<string, number>>((counts, item) => {
    counts[item.course] = (counts[item.course] ?? 0) + 1;
    return counts;
  }, {});
  const courses = Object.keys(studentsByCourse).sort((a, b) => studentCollator.compare(a, b));
  const courseCount = Object.keys(studentsByCourse).length;
  const maxCourseCount = Math.max(1, ...Object.values(studentsByCourse));

  function openPriorities() {
    setTab("contact");
    setUrgencyFilter("all");
    setCourse("all");
    setSearch("");
    setShowResults(true);
    navigate("risks");
  }

  return (
    <>
      {page === "welcome" ? (
        <div className="welcome">
          <header className="welcome-header">
            <Logo />
            <nav>
              <button onClick={() => setModal("about")}>Sobre o SAD-PE</button>
              <button onClick={() => setModal("methodology")}>
                Nossa metodologia
                <Icon icon={ArrowUpRight} size={15} />
              </button>
              <button className="button secondary" onClick={() => navigate("login")}>
                Entrar no painel
                <Icon icon={ArrowRight} size={16} />
              </button>
            </nav>
          </header>
          <main className="welcome-main">
            <div className="welcome-copy">
              <div className="eyebrow">
                <span className="live-dot" />
                EDUCAÇÃO QUE ACOLHE. CUIDADO QUE TRANSFORMA.
              </div>
              <h1>
                Cada trajetória importa.
                <span className="block">Permanecer é um direito.</span>
              </h1>
              <p>
                Um olhar atento para os sinais. Uma rede de apoio para cada estudante. Juntos,
                transformamos dados em cuidado e oportunidades de seguir em frente.
              </p>
              <button className="button primary big" onClick={() => navigate("login")}>
                Acessar Painel de Acompanhamento
                <Icon icon={ArrowRight} size={19} />
              </button>
              <button
                className="text-button methodology-link"
                onClick={() => setModal("methodology")}
              >
                <Icon icon={BookOpen} size={16} />
                Conheça a metodologia
                <Icon icon={ArrowUpRight} size={14} />
              </button>
            </div>
            <div className="welcome-art">
              <div className="orb orb-one" />
              <div className="orb orb-two" />
              <div className="care-card">
                <div className="care-card-top">
                  <span className="art-icon">
                    <HeartHandshake size={24} />
                  </span>
                  <span>UM OLHAR QUE FAZ A DIFERENÇA</span>
                </div>
                <h2>
                  Por trás de cada dado,
                  <br />
                  existe uma história.
                </h2>
                <div className="care-path">
                  <span>
                    <Check size={17} />
                  </span>
                  <div>
                    <strong>Identificar para acolher</strong>
                    <small>Sinais de atenção, não rótulos.</small>
                  </div>
                </div>
                <div className="care-path">
                  <span>
                    <Users size={17} />
                  </span>
                  <div>
                    <strong>Escutar para compreender</strong>
                    <small>O contexto de cada estudante importa.</small>
                  </div>
                </div>
                <div className="care-path">
                  <span>
                    <Sprout size={17} />
                  </span>
                  <div>
                    <strong>Agir para transformar</strong>
                    <small>Planos construídos em conjunto.</small>
                  </div>
                </div>
              </div>
            </div>
          </main>
          <footer className="welcome-footer">
            <span>
              SAD-PE{" "}
              <span className="muted">· Sistema de Apoio à Decisão para Permanência e Êxito</span>
            </span>
            <span>Campus Aracaju · Rede Federal</span>
            <span>2026 · IFS</span>
          </footer>
        </div>
      ) : page === "login" ? (
        <Login onBack={() => navigate("welcome")} onSuccess={() => navigate("overview")} />
      ) : (
        <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
          <aside className="sidebar">
            <button
              className="logo-home"
              onClick={() => navigate("welcome")}
              title="Página inicial"
            >
              <Logo compact={collapsed} light />
            </button>
            <button
              className="collapse-button"
              aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
              onClick={() => setCollapsed(!collapsed)}
            >
              <Icon icon={collapsed ? Menu : ChevronLeft} size={15} />
            </button>
            <div className="sidebar-label">ACOMPANHAMENTO</div>
            <nav className="side-nav">
              {[
                { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
                { id: "risks", label: "Riscos e Prioridades", icon: Users },
                { id: "student", label: "Intervenções", icon: HeartHandshake },
                { id: "reports", label: "Relatórios e Dados", icon: ChartNoAxesCombined },
              ].map((item) => (
                <button
                  key={item.id}
                  className={page === item.id ? "active" : ""}
                  title={collapsed ? item.label : undefined}
                  onClick={() => {
                    if (item.id === "risks" && page !== "risks") setShowResults(false);
                    if (item.id === "student") setAlunoIntervencao(null);
                    navigate(item.id as Page);
                  }}
                >
                  <Icon icon={item.icon} size={20} />
                  <span>{item.label}</span>
                  {item.id === "risks" && <b>{totalStudents}</b>}
                </button>
              ))}
            </nav>
            <div className="sidebar-mission">
              <span className="mission-icon">
                <Sprout size={23} />
              </span>
              <strong>Presença que transforma.</strong>
              <p>
                O cuidado começa com
                <br />
                um olhar atento.
              </p>
              <div className="mission-line" />
            </div>
            <div className="sidebar-bottom">
              <button onClick={() => setModal("guide")} title="Guia de Acompanhamento">
                <Icon icon={BookOpen} />
                <span>
                  Guia de Acompanhamento
                  <ArrowUpRight size={14} />
                </span>
              </button>
              <div className="sidebar-reference">
                <span>REDE FEDERAL DE EDUCAÇÃO</span>
                <p>Instituto Federal de Sergipe</p>
                <small>Proteção de dados (LGPD) ativa.</small>
              </div>
            </div>
          </aside>
          <header className="topbar">
            <div className="topbar-breadcrumb">
              <span>Acompanhamento</span>
              <ChevronRight size={13} />
              <strong>
                {page === "risks"
                  ? "Riscos e Prioridades"
                  : page === "student"
                  ? "Intervenções"
                  : page === "student-details"
                    ? "Detalhes individuais"
                    : page === "reports"
                      ? "Relatórios e Dados"
                      : "Visão Geral"}
              </strong>
            </div>
            <div className="topbar-right">
              <span className="campus-select">
                <Building2 size={16} />
                <select aria-label="Campus">
                  <option>Campus Aracaju</option>
                </select>
              </span>
              <div className="topbar-divider" />
              <span className="semester-select">
                <CalendarDays size={15} />
                <span aria-label="Período da execução">{period}</span>
              </span>
              <div className="topbar-divider" />
              <div className="dropdown-anchor">
                <button
                  className="icon-button notification-button"
                  aria-label="Notificações"
                  onClick={() => setMenu(menu === "notifications" ? null : "notifications")}
                >
                  <Bell size={19} />
                </button>
                {menu === "notifications" && (
                  <div className="dropdown notifications">
                    <div className="dropdown-title">
                      <strong>Notificações</strong>
                    </div>
                    <p className="px-4 py-3 text-sm text-[#486257]">
                      Notificações ainda não estão conectadas à API.
                    </p>
                  </div>
                )}
              </div>
              <div className="dropdown-anchor">
                <button
                  className="user-button"
                  onClick={() => setMenu(menu === "profile" ? null : "profile")}
                  aria-expanded={menu === "profile"}
                >
                  <StudentAvatar />
                  <span>
                    <strong>Equipe</strong>
                    <small>Setor Pedagógico</small>
                  </span>
                  <ChevronDown size={14} />
                </button>
                {menu === "profile" && (
                  <div className="dropdown profile-menu">
                    <div className="dropdown-label">ACESSO INSTITUCIONAL</div>
                    <button
                      onClick={() => {
                        setMenu(null);
                        setModal("settings");
                      }}
                    >
                      <Settings size={17} />
                      Configurações
                    </button>
                    <button
                      onClick={() => {
                        setMenu(null);
                        setModal("guide");
                      }}
                    >
                      <BookOpen size={17} />
                      Guia de Acompanhamento
                    </button>
                    <button onClick={() => navigate("welcome")}>
                      <LogOut size={17} />
                      Sair do painel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="main-content">
            {isAnalysis && (
              <>
                <div className="page-heading">
                  <div>
                    <div className="section-eyebrow">
                      {page === "reports" ? "ANÁLISE DO PERÍODO" : "ACOMPANHAMENTO OPERACIONAL"}
                    </div>
                    <h1>
                      {page === "reports" ? (
                        "Relatórios e Dados"
                      ) : (
                        <>
                          Visão Geral <span>do acompanhamento</span>
                        </>
                      )}
                    </h1>
                    <p>
                      {page === "reports"
                        ? "Consulte a distribuição da fila de priorização e exporte os dados retornados pela API."
                        : "Revise os dados de priorização retornados pela execução mais recente."}
                    </p>
                  </div>
                  {page === "reports" && (
                    <ExportMenu data={exportData(students)} report notify={notify} />
                  )}
                </div>
                <div className="overview-context">
                  <div>
                    <span className="context-icon">
                      <Building2 size={17} />
                    </span>
                    <strong>Campus Aracaju</strong>
                    <span className="context-dot">·</span>
                    <span>Técnico Integrado</span>
                    <span className="context-dot">·</span>
                    <span>Período: {period}</span>
                  </div>
                  <span>
                    <Clock3 size={13} />
                    Identificação anonimizada (LGPD)
                  </span>
                </div>
                {page === "reports" ? (
                  <>
                    <div className="kpi-grid">
                      <button className="kpi-card" onClick={() => filterUrgency("all")}>
                        <div className="kpi-top">
                          <span>Total de estudantes</span>
                          <span className="kpi-icon neutral">
                            <Users size={19} />
                          </span>
                        </div>
                        <strong>
                          {totalStudents.toLocaleString("pt-BR")}<span>alunos na fila atual</span>
                        </strong>
                        <div className="kpi-bottom">
                          <span className="trend green">
                            <TrendingUp size={13} />
                            {courseCount} cursos
                          </span>
                          <span>Técnico Integrado</span>
                        </div>
                      </button>
                      <button className="kpi-card" onClick={() => filterUrgency("Crítica")}>
                        <div className="kpi-top">
                          <span>Urgência Crítica</span>
                          <span className="kpi-icon red">
                            <TriangleAlert size={19} />
                          </span>
                        </div>
                        <strong>
                          {urgencyCounts.Crítica}
                          <span className="kpi-note red-text">
                            {totalStudents
                              ? `${((urgencyCounts.Crítica / totalStudents) * 100).toFixed(1).replace(".", ",")}% do total`
                              : "Sem dados"}
                          </span>
                        </strong>
                        <div className="kpi-bottom">
                          <span className="mini-dot red-bg" />
                          <span>Contato e escuta prioritários</span>
                          <ArrowUpRight size={14} />
                        </div>
                      </button>
                      <button className="kpi-card" onClick={() => filterUrgency("Alta")}>
                        <div className="kpi-top">
                          <span>Urgência Alta</span>
                          <span className="kpi-icon amber">
                            <CircleAlert size={19} />
                          </span>
                        </div>
                        <strong>
                          {urgencyCounts.Alta}
                          <span>alunos</span>
                        </strong>
                        <div className="kpi-bottom">
                          <span className="mini-dot amber-bg" />
                          <span>Acompanhamento próximo</span>
                        </div>
                      </button>
                      <button className="kpi-card" onClick={() => filterUrgency("Atenção")}>
                        <div className="kpi-top">
                          <span>Em Atenção</span>
                          <span className="kpi-icon blue">
                            <Eye size={19} />
                          </span>
                        </div>
                        <strong>
                          {urgencyCounts.Atenção}
                          <span>alunos</span>
                        </strong>
                        <div className="kpi-bottom">
                          <span className="mini-dot blue-bg" />
                          <span>Monitoramento preventivo</span>
                        </div>
                      </button>
                      <button className="kpi-card success-kpi" disabled>
                        <div className="kpi-top">
                          <span>Atendimentos com melhora</span>
                          <span className="kpi-icon">
                            <Sprout size={19} />
                          </span>
                        </div>
                        <strong>
                          —
                        </strong>
                        <div className="kpi-bottom">
                          <span>Não disponível na API atual</span>
                        </div>
                      </button>
                    </div>
                    <div className="chart-grid">
                      <section className="panel risk-panel">
                        <div className="panel-heading">
                          <div>
                            <h2>Distribuição por nível de urgência</h2>
                            <p>Classificação da execução mais recente</p>
                          </div>
                          <button
                            className="icon-button"
                            title="Entender os critérios"
                            onClick={() => setModal("methodology")}
                          >
                            <CircleHelp size={17} />
                          </button>
                        </div>
                        <div className="risk-chart-content">
                          <div className="donut-wrapper">
                            <svg
                              viewBox="0 0 210 210"
                              className="donut"
                              role="group"
                              aria-label="Distribuição de urgência"
                            >
                              <circle
                                cx="105"
                                cy="105"
                                r="80"
                                fill="none"
                                stroke="#eff4f1"
                                strokeWidth="24"
                              />
                              {(() => {
                                let start = 0;
                                return (["Atenção", "Alta", "Crítica"] as UrgencyLevel[]).map(
                                  (u) => {
                                    const circumference = 2 * Math.PI * 80;
                                    const length = totalStudents
                                      ? (urgencyCounts[u] / totalStudents) * circumference
                                      : 0;
                                    const offset = start;
                                    start += length;
                                    return (
                                      <circle
                                        key={u}
                                        cx="105"
                                        cy="105"
                                        r="80"
                                        fill="none"
                                        stroke={
                                          {
                                            Atenção: "#79a2cf",
                                            Alta: "#edb859",
                                            Crítica: "#d96e6a",
                                          }[u]
                                        }
                                        strokeWidth={chartUrgency === u ? 30 : 24}
                                        strokeDasharray={`${Math.max(0, length - 4)} ${circumference - Math.max(0, length - 4)}`}
                                        strokeDashoffset={-offset}
                                        transform="rotate(-90 105 105)"
                                        tabIndex={0}
                                        role="button"
                                        aria-label={`${formatUrgency(u)}: ${urgencyCounts[u]}`}
                                        onClick={() =>
                                          setChartUrgency(chartUrgency === u ? null : u)
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setChartUrgency(u);
                                          }
                                        }}
                                        className="donut-segment"
                                      />
                                    );
                                  },
                                );
                              })()}
                              <text x="105" y="103" textAnchor="middle" className="donut-number">
                                {chartUrgency ? urgencyCounts[chartUrgency] : totalStudents}
                              </text>
                              <text x="105" y="126" textAnchor="middle" className="donut-caption">
                                {chartUrgency ? formatUrgency(chartUrgency) : "estudantes"}
                              </text>
                            </svg>
                          </div>
                          <div className="risk-legend">
                            {(["Crítica", "Alta", "Atenção"] as UrgencyLevel[]).map((u) => (
                              <button
                                className={chartUrgency === u ? "selected" : ""}
                                key={u}
                                onClick={() => setChartUrgency(chartUrgency === u ? null : u)}
                              >
                                <span className={`mini-dot ${urgencyInfo[u].color}-bg`} />
                                <span>{formatUrgency(u)}</span>
                                <strong>{urgencyCounts[u]}</strong>
                                <small>
                                  {totalStudents
                                    ? ((urgencyCounts[u] / totalStudents) * 100)
                                        .toFixed(1)
                                        .replace(".", ",")
                                    : "0,0"}
                                  %
                                </small>
                              </button>
                            ))}
                          </div>
                        </div>
                        {chartUrgency ? (
                          <div className={`chart-detail ${urgencyInfo[chartUrgency].color}`}>
                            <span>
                              <strong>{urgencyCounts[chartUrgency]} estudantes</strong> ·{" "}
                              {totalStudents
                                ? ((urgencyCounts[chartUrgency] / totalStudents) * 100)
                                    .toFixed(1)
                                    .replace(".", ",")
                                : "0,0"}
                              % do total
                            </span>
                            <button onClick={() => filterUrgency(chartUrgency)}>
                              Filtrar alunos nesta faixa
                              <ArrowRight size={13} />
                            </button>
                          </div>
                        ) : (
                          <div className="panel-footnote">
                            <Icon icon={Eye} size={14} />
                            Clique no gráfico para explorar cada faixa de urgência.
                          </div>
                        )}
                      </section>
                      <section className="panel course-panel">
                        <div className="panel-heading">
                          <div>
                            <h2>Fila atual por curso</h2>
                            <p>Quantidade de registros retornados pela execução mais recente</p>
                          </div>
                          <span className="subtle-tag">{period}</span>
                        </div>
                        <div className="chart-legend">
                          <span>
                            <i className="green-bg" />
                            Registros na fila
                          </span>
                        </div>
                        <div className="bar-chart">
                          {Object.entries(studentsByCourse).map(([name, count]) => (
                            <button
                              key={name}
                              className={`bar-row ${selectedCourse === name ? "selected" : ""}`}
                              onClick={() =>
                                setSelectedCourse(selectedCourse === name ? null : name)
                              }
                              aria-label={`${name}: ${count} registros na fila`}
                            >
                              <span className="bar-label">{name.replace("Técnico Integrado em ", "")}</span>
                              <span className="bar-track">
                                <span
                                  style={{ width: `${(count / maxCourseCount) * 100}%` }}
                                  className="bar-complete"
                                >
                                  {count}
                                </span>
                              </span>
                              <strong>{count}</strong>
                            </button>
                          ))}
                          {courseCount === 0 && (
                            <p className="text-sm text-[#486257]">
                              {queueLoading ? "Carregando fila..." : "Nenhum registro disponível."}
                            </p>
                          )}
                        </div>
                        <div className="panel-footnote">
                          {selectedCourse ? (
                            <>
                              <Check size={14} />
                              <strong>{selectedCourse}</strong>
                              <span>·</span>
                              <button
                                className="text-button"
                                onClick={() => {
                                  setCourse(selectedCourse);
                                  filterUrgency("all");
                                }}
                              >
                                Ver estudantes deste curso
                                <ArrowRight size={13} />
                              </button>
                            </>
                          ) : (
                            <>
                              <Icon icon={Users} size={14} />
                              {totalStudents} registros agrupados pelos cursos retornados pela API.
                            </>
                          )}
                        </div>
                      </section>
                    </div>
                  </>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <section className="panel priorities-panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Casos prioritários na fila</h2>
                          <p>Estudantes com maior score de urgência na execução atual.</p>
                        </div>
                        <span className="count-badge red">{priorityStudents.length}</span>
                      </div>
                      {queueLoading && (
                        <p role="status" className="px-4 py-3 text-sm text-[#486257]">
                          Carregando a fila de priorização...
                        </p>
                      )}
                      {queueError && (
                        <p role="alert" className="px-4 py-3 text-sm text-red-700">
                          {queueError}
                        </p>
                      )}
                      {priorityStudents.map((s) => (
                        <button
                          className="priority-student"
                          key={s.id}
                          onClick={() => openStudentDetails(s)}
                        >
                          <StudentAvatar />
                          <span>
                            <strong>
                              Estudante #{s.id} · {s.course.replace("Técnico Integrado em ", "")}
                            </strong>
                            <small>
                              Score {s.score.toLocaleString("pt-BR")} · posição {s.position} ·{" "}
                              {s.academicYear}/{s.bimester}º bimestre
                            </small>
                          </span>
                          <span className={`mini-dot ${urgencyInfo[s.urgency].color}-bg`} />
                          <ChevronRight size={16} />
                        </button>
                      ))}
                      <button className="panel-link" onClick={openPriorities}>
                        Ver todas as prioridades
                        <ArrowRight size={15} />
                      </button>
                    </section>
                    <section className="panel p-5">
                      <h2>Próximos passos</h2>
                      <p className="mt-2 text-sm text-[#486257]">
                        Selecione um estudante da fila atual para consultar os dados da execução,
                        os critérios e as evidências por disciplina.
                      </p>
                      <button
                        className="mt-4 flex min-h-11 items-center gap-2 text-left text-sm font-semibold text-[#226b55] hover:underline"
                        onClick={() => navigate("reports")}
                      >
                        Explorar indicadores do campus <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </section>
                  </div>
                )}
                {page === "overview" && <IndicadoresComplementaresPanel />}
                <div className="human-note">
                  <HeartHandshake size={19} />
                  <div>
                    <strong>Os dados apontam sinais. A escuta revela caminhos.</strong>
                    <p>
                      A priorização apoia a avaliação humana e nunca substitui o diálogo com o
                      estudante.
                    </p>
                  </div>
                  <button onClick={() => setModal("methodology")}>
                    Entender os critérios
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </>
            )}
            {page === "risks" && (
              <>
                <div className="page-heading">
                  <div>
                    <div className="section-eyebrow">CADA ESTUDANTE, UMA TRAJETÓRIA</div>
                    <h1>Riscos e prioridades</h1>
                    <p>Identifique sinais, compreenda contextos e transforme atenção em cuidado.</p>
                  </div>
                  {showResults && filtered.length > 0 && (
                    <ExportMenu data={exportData(filtered)} notify={notify} />
                  )}
                </div>
                <div className="risk-summary-grid">
                  {(Object.keys(urgencyInfo) as UrgencyLevel[]).map((u) => {
                    const info = urgencyInfo[u];
                    return (
                      <button
                        key={u}
                        className={`risk-summary ${urgencyFilter === u ? "selected" : ""}`}
                        aria-pressed={showResults && urgencyFilter === u}
                        onClick={() => {
                          filterUrgency(showResults && urgencyFilter === u ? "all" : u);
                        }}
                      >
                        <span className={`summary-icon ${info.color}`}>
                          <Icon icon={info.icon} size={21} />
                        </span>
                        <div>
                          <div>
                            <strong className={`${info.color}-text`}>{urgencyCounts[u]}</strong>
                            <span>{formatUrgency(u)}</span>
                          </div>
                          <small>{info.detail}</small>
                        </div>
                        <ArrowUpRight size={15} />
                      </button>
                    );
                  })}
                </div>
                <section className="panel students-panel">
                  <div className="list-tabs">
                    {[
                      { id: "all", name: "Todos os alunos", count: totalStudents },
                      {
                        id: "priority",
                        name: "Urgência Crítica e Alta",
                        count: urgencyCounts.Crítica + urgencyCounts.Alta,
                      },
                      { id: "contact", name: "Urgência Crítica", count: urgencyCounts.Crítica },
                    ].map((t) => (
                      <button
                        className={tab === t.id ? "active" : ""}
                        key={t.id}
                        onClick={() => {
                          setTab(t.id);
                          setShowResults(false);
                        }}
                      >
                        {t.name}
                        <span>{t.count.toLocaleString("pt-BR")}</span>
                      </button>
                    ))}
                    <span className="table-sample-label">ANONIMIZADO (LGPD)</span>
                  </div>
                  {queueLoading && (
                    <p role="status" className="px-5 py-3 text-sm text-[#486257]">
                      Carregando a fila de priorização...
                    </p>
                  )}
                  {queueError && (
                    <p role="alert" className="px-5 py-3 text-sm text-red-700">
                      {queueError}
                    </p>
                  )}
                  <form
                    className="filter-section"
                    onChange={() => setShowResults(false)}
                    onSubmit={(e) => {
                      e.preventDefault();
                      setShowResults(true);
                    }}
                  >
                    <div className="filters">
                      <label className="search-input">
                        <Search size={17} />
                        <input
                          aria-label="Buscar por ID ou curso"
                          placeholder="Buscar por identificador ou curso"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                        {search && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch("");
                              setShowResults(false);
                            }}
                            aria-label="Limpar busca"
                          >
                            <X size={15} />
                          </button>
                        )}
                      </label>
                      <select
                        aria-label="Filtrar por curso"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                      >
                        <option value="all">Todos os cursos</option>
                        {courses.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filtrar por urgência"
                        value={urgencyFilter}
                        onChange={(e) => setUrgencyFilter(e.target.value)}
                      >
                        <option value="all">Todos os níveis</option>
                        {(Object.keys(urgencyInfo) as UrgencyLevel[]).map((u) => (
                          <option key={u} value={u}>
                            {formatUrgency(u)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="filter-meta">
                      <span>
                        Recorte: <span className="subtle-tag">{period}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setUrgencyFilter("all");
                            setCourse("all");
                            setTab("all");
                            setShowResults(false);
                          }}
                        >
                          Limpar filtros
                        </button>
                      </span>
                      <label onChange={(e) => e.stopPropagation()}>
                        <SlidersHorizontal size={14} />
                        <select
                          aria-label="Ordenar alunos"
                          value={`${sort.key}-${sort.direction}`}
                          onChange={(e) => {
                            const option = sortOptions.find(
                              (item) => item.value === e.target.value,
                            );
                            if (option) setSort(option.sort);
                          }}
                        >
                          {sortOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#246c56] px-4 text-sm font-semibold text-white hover:bg-[#18533f]"
                      >
                        <Search size={16} aria-hidden="true" /> Buscar alunos
                      </button>
                    </div>
                  </form>
                  {queueLoading ? (
                    <p role="status" className="border-t border-[#e3e9e6] px-5 py-8 text-center text-sm text-[#486257]">
                      Carregando dados reais da fila...
                    </p>
                  ) : queueError ? (
                    <p role="alert" className="border-t border-[#e3e9e6] px-5 py-8 text-center text-sm text-red-700">
                      {queueError}
                    </p>
                  ) : !showResults ? (
                    <p
                      role="status"
                      className="border-t border-[#e3e9e6] px-5 py-8 text-center text-sm text-[#486257]"
                    >
                      Selecione os filtros e clique em <strong>Buscar alunos</strong> para exibir os
                      resultados.
                    </p>
                  ) : (
                    <>
                      <div className="table-scroll">
                        <table className="students-table">
                          <thead>
                            <tr>
                              <SortableHeader
                                label="ESTUDANTE / ID"
                                column="id"
                                sort={sort}
                                onSort={sortByColumn}
                              />
                              <SortableHeader
                                label="CURSO / SÉRIE"
                                column="course"
                                sort={sort}
                                onSort={sortByColumn}
                              />
                              <SortableHeader
                                label="URGÊNCIA"
                                column="urgency"
                                sort={sort}
                                onSort={sortByColumn}
                              />
                              <th scope="col">POSIÇÃO</th>
                              <th scope="col">SCORE</th>
                              <th scope="col">PERÍODO DA EXECUÇÃO</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.map((s) => (
                              <tr
                                key={s.id}
                                className={s.urgency === "Crítica" ? "highlight-row" : ""}
                              >
                                <td>
                                  <button
                                    className="student-detail-button"
                                    aria-label={`Ver detalhes do estudante ${s.id}`}
                                    onClick={() => openStudentDetails(s)}
                                  >
                                    <div className="student-name">
                                      <StudentAvatar />
                                      <div>
                                        <span>Estudante #{s.id}</span>
                                        <small>Identificador da fila</small>
                                      </div>
                                    </div>
                                  </button>
                                </td>
                                <td>
                                  {s.course}
                                  <small>{s.year === null ? "Série não informada" : `${s.year}ª série`}</small>
                                </td>
                                <td>
                                  <Badge urgency={s.urgency} />
                                </td>
                                <td>{s.position}</td>
                                <td>{s.score.toLocaleString("pt-BR")}</td>
                                <td>
                                  {s.academicYear}/{s.bimester}º bimestre
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {filtered.length === 0 && (
                          <div className="empty-state">
                            <Search size={30} />
                            <h3>Nenhum estudante encontrado</h3>
                            <p>Experimente outros termos ou ajuste os filtros.</p>
                            <button
                              className="text-button"
                              onClick={() => {
                                setSearch("");
                                setUrgencyFilter("all");
                                setCourse("all");
                                setTab("all");
                                setShowResults(false);
                              }}
                            >
                              Limpar todos os filtros
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="table-bottom">
                        <span role="status">
                          Exibindo <strong>{filtered.length}</strong> registros da fila
                        </span>
                        <span className="sample-pagination">
                          <button disabled aria-label="Página anterior">
                            <ChevronLeft size={15} />
                          </button>
                          <button className="active" aria-current="page">
                            1
                          </button>
                          <button disabled aria-label="Próxima página">
                            <ChevronRight size={15} />
                          </button>
                        </span>
                      </div>
                    </>
                  )}
                </section>
              </>
            )}
            {page === "student" && (
              <IntervencoesPage key={alunoIntervencao} alunoInicial={alunoIntervencao} />
            )}
            {page === "student-details" && (
              <>
                <div className="page-heading">
                  <div>
                    <div className="section-eyebrow">CONSULTA DE DADOS</div>
                    <button
                      className="mb-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#226b55] hover:underline"
                      onClick={() => navigate(studentDetailsReturnPage)}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      Voltar
                    </button>
                    <h1>Detalhes individuais</h1>
                    <p>Dados da execução atual e evidências acadêmicas retornadas pela API.</p>
                  </div>
                </div>
                {selectedStudentId === null ? (
                  <section className="panel p-5">
                    <div className="empty-state">
                      <Users size={30} aria-hidden="true" />
                      <h3>Nenhum estudante selecionado</h3>
                      <p>Selecione um estudante da fila atual para consultar suas evidências.</p>
                      <button className="text-button" onClick={() => navigate("risks")}>
                        Ir para Riscos e Prioridades
                      </button>
                    </div>
                  </section>
                ) : studentEvidenceLoading ? (
                  <section className="panel p-5" role="status" aria-live="polite">
                    <p className="text-sm text-[#486257]">
                      Carregando evidências do estudante #{selectedStudentId}...
                    </p>
                  </section>
                ) : studentEvidenceError ? (
                  <section className="panel p-5" role="alert">
                    <h2 className="text-base font-semibold text-[#163f36]">
                      {studentEvidenceError.status === 404
                        ? "Estudante não encontrado na fila atual"
                        : "Não foi possível carregar as evidências"}
                    </h2>
                    <p className="mt-2 text-sm text-[#486257]">
                      {studentEvidenceError.status === 404
                        ? `O identificador ${selectedStudentId} não está na execução mais recente.`
                        : studentEvidenceError.message}
                    </p>
                    {studentEvidenceError.status !== 404 && (
                      <button
                        className="button secondary mt-4"
                        onClick={() => setStudentEvidenceRequest((request) => request + 1)}
                      >
                        Tentar novamente
                      </button>
                    )}
                  </section>
                ) : studentEvidence ? (
                  <>
                    <StudentSignals evidence={studentEvidence} />
                    <button
                      type="button"
                      className="button secondary mt-4"
                      onClick={() => {
                        setAlunoIntervencao(studentEvidence.student.id);
                        navigate("student");
                      }}
                    >
                      Abrir intervenções deste estudante
                    </button>
                  </>
                ) : null}
              </>
            )}
            <footer className="app-footer">
              <span>
                <ShieldCheck size={14} />
                SAD-PE · O score é um apoio à priorização humana, não um diagnóstico automático.
              </span>
              <span>
                Campus Aracaju <Sprout size={14} />
              </span>
            </footer>
          </main>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Check size={17} />
          </span>
          {toast}
          <button onClick={() => setToast("")} aria-label="Fechar aviso">
            <X size={15} />
          </button>
        </div>
      )}
      {modal && (
        <Modal
          title={
            modal === "settings"
              ? "Configurações de visualização"
              : modal === "guide"
                ? "Guia de Acompanhamento"
                : modal === "about"
                  ? "Sobre o SAD-PE"
                  : "Critérios de Priorização"
          }
          onClose={() => setModal(null)}
        >
          {modal === "settings" ? (
            <div className="modal-form">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={collapsed}
                  onChange={(e) => setCollapsed(e.target.checked)}
                />
                Manter menu lateral recolhido
              </label>
              <button
                className="button primary"
                onClick={() => {
                  setModal(null);
                  notify("Preferências atualizadas.");
                }}
              >
                Concluir
                <Check size={16} />
              </button>
            </div>
          ) : modal === "guide" ? (
            <div className="modal-copy">
              <p>Roteiro de atuação da equipe multidisciplinar.</p>
              {[
                {
                  title: "1. Analise a composição do score",
                  text: "Observe quais critérios (frequência, gravidade acadêmica, vulnerabilidade) elevaram a urgência.",
                },
                {
                  title: "2. Acolha antes de encaminhar",
                  text: "Realize a escuta pelo setor pedagógico ou coordenação sem julgamentos.",
                },
                {
                  title: "3. Vincule uma intervenção do catálogo",
                  text: "Registre o atendimento (INT-01 a INT-11) indicando o setor executor responsável.",
                },
                {
                  title: "4. Avalie o resultado",
                  text: "Ao concluir a intervenção, registre se houve melhora para retroalimentar os indicadores.",
                },
              ].map((s) => (
                <div className="guide-step" key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          ) : modal === "about" ? (
            <div className="modal-copy">
              <span className="about-icon">
                <Sprout size={35} />
              </span>
              <h3>SAD-PE — Sistema de Apoio à Decisão para Permanência e Êxito</h3>
              <p>
                Ferramenta de acompanhamento preventivo da evasão escolar desenvolvida para o
                Instituto Federal de Sergipe — Campus Aracaju.
              </p>
              <p className="info-box">
                Em conformidade com a LGPD, os estudantes são identificados exclusivamente por código
                de matrícula, sem exposição de nomes na interface.
              </p>
            </div>
          ) : (
            <div className="modal-copy">
              <p>
                O score de priorização pondera cinco critérios institucionais definidos na base de
                domínio:
              </p>
              <div className="methodology-rows">
                {(Object.keys(urgencyInfo) as UrgencyLevel[]).map((u) => (
                  <div key={u}>
                    <Badge urgency={u} />
                    <span>{urgencyInfo[u].detail}</span>
                  </div>
                ))}
              </div>
              <p className="info-box">
                Critérios ponderados: Frequência (FREQ), Gravidade Acadêmica (GRAV), Intervenções
                Anteriores sem Efeito (INTANT), Vulnerabilidade (VULN) e Histórico (HIST).
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
