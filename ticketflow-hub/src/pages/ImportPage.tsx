import { useState, useRef } from "react";
import { Upload, FileUp, CheckCircle2, AlertCircle, Play, Loader2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { importCSV } from "@/lib/api";

type EntityType = "business-units" | "managers" | "tickets";

interface ImportCard {
  entity: EntityType;
  title: string;
  description: string;
  order: number;
}

const cards: ImportCard[] = [
  { entity: "business-units", title: "1. Офисы (Business Units)", description: "Название офиса, адрес", order: 1 },
  { entity: "managers", title: "2. Менеджеры (Managers)", description: "ФИО, должность, навыки, офис, нагрузка", order: 2 },
  { entity: "tickets", title: "3. Обращения (Tickets)", description: "GUID, описание, сегмент, адрес", order: 3 },
];

type ImportStatus = "idle" | "uploading" | "done" | "error";

interface StepResult {
  status: ImportStatus;
  message?: string;
  warningCount?: number;
}

export default function ImportPage() {
  const [selectedFiles, setSelectedFiles] = useState<Record<EntityType, File | null>>({
    "business-units": null,
    managers: null,
    tickets: null,
  });
  const [stepResults, setStepResults] = useState<Record<EntityType, StepResult>>({
    "business-units": { status: "idle" },
    managers: { status: "idle" },
    tickets: { status: "idle" },
  });
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState<EntityType | null>(null);
  const [processNow, setProcessNow] = useState(true);
  const refs = useRef<Record<EntityType, HTMLInputElement | null>>({
    "business-units": null,
    managers: null,
    tickets: null,
  });

  const handleFileSelect = (entity: EntityType, file: File | null) => {
    setSelectedFiles((prev) => ({ ...prev, [entity]: file }));
    setStepResults((prev) => ({ ...prev, [entity]: { status: "idle" } }));
  };

  const hasAllFiles = selectedFiles["business-units"] && selectedFiles.managers && selectedFiles.tickets;

  const runImport = async () => {
    if (!hasAllFiles) return;
    setIsRunning(true);
    setStepResults({
      "business-units": { status: "idle" },
      managers: { status: "idle" },
      tickets: { status: "idle" },
    });

    const orderedEntities: EntityType[] = ["business-units", "managers", "tickets"];

    for (const entity of orderedEntities) {
      const file = selectedFiles[entity];
      if (!file) continue;

      setCurrentStep(entity);
      setStepResults((prev) => ({ ...prev, [entity]: { status: "uploading" } }));

      try {
        const res = await importCSV(
          entity,
          file,
          entity === "tickets" ? { processNow } : undefined
        );
        let msg = `Импортировано: ${res.imported ?? "OK"}`;
        let warningCount = 0;
        if (entity === "tickets" && res.processed != null) {
          msg += `, обработано ИИ: ${res.processed}`;
          if (res.warnings?.length) {
            warningCount = res.warnings.length;
            msg += `, без менеджера: ${warningCount}`;
          }
          if (res.errors?.length) msg += `, ошибок: ${res.errors.length}`;
        } else if (entity === "tickets" && !processNow) {
          msg += " (без обработки — обработайте вручную)";
        }
        setStepResults((prev) => ({ ...prev, [entity]: { status: "done", message: msg, warningCount } }));
      } catch (e: any) {
        setStepResults((prev) => ({
          ...prev,
          [entity]: { status: "error", message: e.message || "Ошибка импорта" },
        }));
        break;
      }
    }

    setCurrentStep(null);
    setIsRunning(false);
  };

  const progressValue = () => {
    const done = Object.values(stepResults).filter((r) => r.status === "done").length;
    return (done / 3) * 100;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Импорт CSV</h1>
        <p className="text-sm text-muted-foreground">
          Выберите CSV‑файлы для всех категорий, затем нажмите «Запустить импорт»
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => {
          const file = selectedFiles[c.entity];
          const result = stepResults[c.entity];
          const isCurrent = currentStep === c.entity;

          return (
            <Card
              key={c.entity}
              className={`border-border bg-card transition-colors ${isCurrent ? "ring-2 ring-primary" : ""}`}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Upload className="h-4 w-4 text-primary" />
                  {c.title}
                </CardTitle>
                <CardDescription>{c.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  ref={(el) => (refs.current[c.entity] = el)}
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    handleFileSelect(c.entity, f);
                  }}
                />
                <Button
                  variant="outline"
                  className="w-full border-border text-foreground hover:bg-secondary"
                  disabled={isRunning}
                  onClick={() => refs.current[c.entity]?.click()}
                >
                  <FileUp className="mr-2 h-4 w-4" />
                  {file ? file.name : "Выбрать CSV файл"}
                </Button>

                {result.status === "uploading" && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {c.entity === "tickets" && processNow
                  ? "Загрузка и обработка LLM…"
                  : "Загрузка…"}
                  </div>
                )}

                {result.status === "done" && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 rounded-md bg-success/10 p-2 text-sm text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      {result.message}
                    </div>
                    {result.warningCount ? (
                      <div className="flex items-center gap-2 rounded-md bg-warning/10 p-2 text-sm text-warning">
                        <AlertTriangle className="h-4 w-4" />
                        {result.warningCount} обращений без подходящего менеджера
                      </div>
                    ) : null}
                  </div>
                )}

                {result.status === "error" && (
                  <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    {result.message}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border bg-card">
        <CardContent className="pt-6 space-y-4">
          {isRunning && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {currentStep === "business-units" && "Загружаем офисы…"}
                {currentStep === "managers" && "Загружаем менеджеров…"}
                {currentStep === "tickets" &&
                  (processNow
                    ? "Загружаем и обрабатываем обращения (LLM)… Это может занять несколько минут."
                    : "Загружаем обращения…")}
              </p>
              <Progress value={progressValue()} className="h-2" />
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-3">
            <div className="space-y-0.5">
              <Label htmlFor="process-now" className="text-foreground font-medium">
                Обработать обращения сразу
              </Label>
              <p className="text-xs text-muted-foreground">
                {processNow
                  ? "После импорта все обращения пройдут AI-анализ и распределение"
                  : "Только импорт — обработка вручную в разделе «Новое обращение»"}
              </p>
            </div>
            <Switch
              id="process-now"
              checked={processNow}
              onCheckedChange={setProcessNow}
              disabled={isRunning}
            />
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={!hasAllFiles || isRunning}
            onClick={runImport}
          >
            {isRunning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {processNow ? "Обработка…" : "Импорт…"}
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                {processNow ? "Запустить импорт и обработку" : "Запустить импорт"}
              </>
            )}
          </Button>

          {!hasAllFiles && !isRunning && (
            <p className="text-center text-xs text-muted-foreground">
              Выберите CSV‑файлы для всех трёх категорий
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
