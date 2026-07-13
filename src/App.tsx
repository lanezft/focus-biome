import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildPlantModel,
  formatClock,
  formatHumanMinutes,
  getMonsterVerdict,
  type MonsterSize,
} from "./domain";

type TimerMode = "idle" | "focus" | "paused" | "distracted" | "ready";
type View = "today" | "garden";
type Finale = "success" | "hatched" | "promise" | null;

type ActiveDay = {
  dateKey: string;
  goal: string;
  category: string;
  targetMinutes: number;
  productiveSeconds: number;
  lostSeconds: number;
  interruptions: number;
  mode: TimerMode;
};

type GardenRecord = {
  id: string;
  dateKey: string;
  goal: string;
  category: string;
  productiveSeconds: number;
  lostSeconds: number;
  interruptions: number;
  result: "plant" | "monster";
  monsterSize: MonsterSize | null;
};

const DAY_STORAGE_KEY = "focus-biome:active-day:v2";
const GARDEN_STORAGE_KEY = "focus-biome:garden:v1";

function localDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createFreshDay(): ActiveDay {
  return {
    dateKey: localDateKey(),
    goal: "",
    category: "Создание",
    targetMinutes: 25,
    productiveSeconds: 0,
    lostSeconds: 0,
    interruptions: 0,
    mode: "idle",
  };
}

function readStoredDay(): ActiveDay {
  try {
    const stored = localStorage.getItem(DAY_STORAGE_KEY);
    if (!stored) return createFreshDay();
    const parsed = JSON.parse(stored) as ActiveDay;
    if (parsed.dateKey !== localDateKey()) return createFreshDay();
    return { ...parsed, mode: parsed.mode === "focus" ? "paused" : parsed.mode };
  } catch {
    return createFreshDay();
  }
}

function readGarden(): GardenRecord[] {
  try {
    return JSON.parse(localStorage.getItem(GARDEN_STORAGE_KEY) ?? "[]") as GardenRecord[];
  } catch {
    return [];
  }
}

const categoryOptions = ["Создание", "Код", "Учёба", "Чтение"];

function Plant({
  seed,
  progress,
  eaten = false,
  compact = false,
}: {
  seed: string;
  progress: number;
  eaten?: boolean;
  compact?: boolean;
}) {
  const model = useMemo(() => buildPlantModel(seed), [seed]);
  const safeProgress = Math.max(0.06, Math.min(1, progress));
  const topY = 66;
  const topX = 150 + model.sway;

  return (
    <svg
      className={`plant-svg ${eaten ? "plant-svg--eaten" : ""}`}
      viewBox="0 0 300 270"
      role="img"
      aria-label="Растущее процедурное растение"
    >
      <ellipse cx="150" cy="243" rx={compact ? 58 : 74} ry="13" fill="#2c5a46" opacity=".2" />
      <path
        d={`M150 238 C ${146 - model.sway / 2} 190, ${152 + model.sway} 124, ${topX} ${topY}`}
        pathLength="1"
        stroke="#386c4c"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
        style={{ strokeDasharray: 1, strokeDashoffset: 1 - safeProgress }}
      />
      {model.leaves.map((leaf, index) => {
        const visible = safeProgress >= leaf.revealAt;
        return (
          <g
            key={`${leaf.x}-${leaf.y}`}
            className="plant-leaf"
            style={{
              opacity: visible ? 1 : 0,
              transitionDelay: `${index * 35}ms`,
            }}
          >
            <path
              className="leaf-petiole"
              d={`M ${leaf.stemX} ${leaf.stemY} Q ${(leaf.stemX + leaf.x) / 2} ${leaf.y - 3} ${leaf.x} ${leaf.y}`}
              fill="none"
              stroke="#386c4c"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <g
              className="leaf-blade"
              transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotation}) scale(${visible ? leaf.size : 0})`}
            >
              <path
                d={`M0 0 C ${leaf.side * 13} -18, ${leaf.side * 31} -16, ${leaf.side * 39} 0 C ${leaf.side * 25} 11, ${leaf.side * 11} 10, 0 0Z`}
                fill={leaf.color}
              />
              <path
                d={`M ${leaf.side * 3} 0 L ${leaf.side * 31} -1`}
                stroke="#244f3c"
                strokeWidth="1.5"
                opacity=".45"
              />
            </g>
          </g>
        );
      })}
      {safeProgress >= 0.92 && (
        <g transform={`translate(${topX} ${topY})`}>
          <g className="plant-flower">
            {[0, 60, 120, 180, 240, 300].map((rotation) => (
              <ellipse
                key={rotation}
                cx="0"
                cy="-12"
                rx="8"
                ry="15"
                fill={model.flowerColor}
                transform={`rotate(${rotation})`}
              />
            ))}
            <circle r="8" fill="#f2cf61" />
          </g>
        </g>
      )}
      <path d="M126 239 Q150 226 174 239" fill="#2c5a46" opacity=".28" />
    </svg>
  );
}

function Egg({ cracks, broken = false }: { cracks: number; broken?: boolean }) {
  const crackPaths = [
    "M151 122 l-9 13 12 8-10 16",
    "M133 139 l-14 6 8 10-13 9",
    "M164 143 l14 7-9 10 13 8",
    "M146 165 l8 10-7 12",
    "M126 173 l-13 11",
  ];

  if (broken) {
    return (
      <g className="egg-shell egg-shell--broken">
        <path d="M103 192 Q118 157 145 181 L136 207 Q113 207 103 192Z" fill="#efe4c8" />
        <path d="M197 192 Q180 157 155 181 L166 207 Q188 207 197 192Z" fill="#efe4c8" />
      </g>
    );
  }

  return (
    <g className="egg-shell">
      <path
        d="M150 103 C113 104 96 168 111 196 C124 218 176 218 189 196 C204 168 187 104 150 103Z"
        fill="#f2e8ca"
        stroke="#d7c99f"
        strokeWidth="4"
      />
      <circle cx="132" cy="150" r="4" fill="#d8c99d" opacity=".7" />
      <circle cx="169" cy="174" r="6" fill="#d8c99d" opacity=".55" />
      {crackPaths.slice(0, Math.max(0, cracks - 1)).map((path) => (
        <path key={path} d={path} fill="none" stroke="#836f58" strokeWidth="3" strokeLinecap="round" />
      ))}
      {cracks > 3 && (
        <g className="egg-eyes">
          <circle cx="140" cy="158" r="4" fill="#273d32" />
          <circle cx="161" cy="158" r="4" fill="#273d32" />
        </g>
      )}
    </g>
  );
}

function Monster({
  size,
  promise = false,
}: {
  size: MonsterSize;
  promise?: boolean;
}) {
  const scale = size === "tiny" ? 0.58 : size === "medium" ? 0.82 : 1.15;
  return (
    <g
      className={`monster monster--${size} ${promise ? "monster--promise" : ""}`}
      style={{ transform: `translate(150px, 181px) scale(${scale})` }}
    >
      <path d="M-38 -40 Q-47 -66 -30 -80 Q-8 -72 -4 -48" fill="#ef8f5e" />
      <path d="M38 -40 Q47 -66 30 -80 Q8 -72 4 -48" fill="#ef8f5e" />
      <ellipse cx="0" cy="0" rx="61" ry={size === "large" ? 59 : 52} fill="#f39a67" />
      <ellipse cx="0" cy="18" rx="43" ry="31" fill="#f7b47f" opacity=".72" />
      <circle cx="-22" cy="-14" r="9" fill="#fff7df" />
      <circle cx="22" cy="-14" r="9" fill="#fff7df" />
      <circle cx="-20" cy="-13" r="4" fill="#263d32" />
      <circle cx="20" cy="-13" r="4" fill="#263d32" />
      {promise ? (
        <>
          <path d="M-17 14 Q0 3 17 14" fill="none" stroke="#713e35" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 4 Q70 -8 74 -30" fill="none" stroke="#ef8f5e" strokeWidth="13" strokeLinecap="round" />
          <circle cx="75" cy="-34" r="10" fill="#ef8f5e" />
          <path d="M-2 8 Q15 20 28 8 Q25 31 9 29 Q-3 26 -2 8Z" fill="#713e35" />
          <path d="M8 23 Q18 17 25 23 Q19 35 8 23Z" fill="#df6680" />
        </>
      ) : (
        <>
          <path d="M-19 9 Q0 26 19 9" fill="none" stroke="#713e35" strokeWidth="5" strokeLinecap="round" />
          <path d="M-45 15 Q-68 27 -65 43" fill="none" stroke="#ef8f5e" strokeWidth="13" strokeLinecap="round" />
          <path d="M45 15 Q68 27 65 43" fill="none" stroke="#ef8f5e" strokeWidth="13" strokeLinecap="round" />
        </>
      )}
      <path d="M-30 43 Q-35 65 -50 66" fill="none" stroke="#ef8f5e" strokeWidth="14" strokeLinecap="round" />
      <path d="M30 43 Q35 65 50 66" fill="none" stroke="#ef8f5e" strokeWidth="14" strokeLinecap="round" />
    </g>
  );
}

function BiomeScene({
  day,
  finale,
  monsterSize,
}: {
  day: ActiveDay;
  finale: Finale;
  monsterSize: MonsterSize | null;
}) {
  const progress = day.productiveSeconds / Math.max(1, day.targetMinutes * 60);
  const hatched = finale === "hatched" || finale === "promise";

  return (
    <div className={`biome-scene ${finale === "promise" ? "biome-scene--promise" : ""}`}>
      <div className="sun-orb" />
      <div className="cloud cloud--one" />
      <div className="cloud cloud--two" />
      <div className="hill hill--back" />
      <div className="hill hill--front" />
      <div className="ground-dots" />
      <div className={`plant-stage ${hatched ? "plant-stage--eaten" : ""}`}>
        <Plant seed={`${day.dateKey}:${day.goal}:${day.category}`} progress={progress} eaten={hatched} />
      </div>
      {day.interruptions > 0 && (
        <svg className="egg-stage" viewBox="0 0 300 270" aria-label="Яйцо монстра">
          <Egg cracks={day.interruptions} broken={hatched} />
          {hatched && monsterSize && <Monster size={monsterSize} promise={finale === "promise"} />}
        </svg>
      )}
      {finale === "promise" && <div className="dust-cloud"><i /><i /><i /><i /><i /></div>}
      <div className="scene-caption">
        <span>{day.goal || "Ваше намерение появится здесь"}</span>
        <small>{day.category}</small>
      </div>
    </div>
  );
}

function App() {
  const [day, setDay] = useState<ActiveDay>(readStoredDay);
  const [garden, setGarden] = useState<GardenRecord[]>(readGarden);
  const [view, setView] = useState<View>("today");
  const [finale, setFinale] = useState<Finale>(null);
  const [finaleDialogVisible, setFinaleDialogVisible] = useState(false);
  const lastTick = useRef(Date.now());

  const verdict = getMonsterVerdict(day.productiveSeconds, day.lostSeconds);
  const remaining = Math.max(0, day.targetMinutes * 60 - day.productiveSeconds);
  const progress = Math.min(1, day.productiveSeconds / Math.max(1, day.targetMinutes * 60));

  useEffect(() => {
    localStorage.setItem(DAY_STORAGE_KEY, JSON.stringify(day));
  }, [day]);

  useEffect(() => {
    localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(garden));
  }, [garden]);

  useEffect(() => {
    lastTick.current = Date.now();
  }, [day.mode]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsed = Math.floor((now - lastTick.current) / 1000);
      if (elapsed < 1) return;
      lastTick.current += elapsed * 1000;

      setDay((current) => {
        if (current.mode === "focus") {
          const productiveSeconds = Math.min(
            current.targetMinutes * 60,
            current.productiveSeconds + elapsed,
          );
          return {
            ...current,
            productiveSeconds,
            mode: productiveSeconds >= current.targetMinutes * 60 ? "ready" : "focus",
          };
        }
        if (current.mode === "paused" || current.mode === "distracted") {
          return { ...current, lostSeconds: current.lostSeconds + elapsed };
        }
        return current;
      });
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

  function startFocus() {
    if (day.targetMinutes < 1) return;
    setDay((current) => ({ ...current, mode: "focus" }));
  }

  function enterLostMode(mode: "paused" | "distracted") {
    setDay((current) => ({
      ...current,
      mode,
      interruptions: current.interruptions + 1,
    }));
  }

  function finishDay() {
    if (day.productiveSeconds + day.lostSeconds === 0) return;
    if (verdict.hatched) {
      setFinaleDialogVisible(false);
      setFinale("hatched");
      window.setTimeout(() => setFinaleDialogVisible(true), 1200);
      return;
    }
    setFinale("success");
    setFinaleDialogVisible(true);
  }

  function archiveDay(result: "plant" | "monster") {
    const record: GardenRecord = {
      id: `${day.dateKey}-${Date.now()}`,
      dateKey: day.dateKey,
      goal: day.goal || "День без названия",
      category: day.category,
      productiveSeconds: day.productiveSeconds,
      lostSeconds: day.lostSeconds,
      interruptions: day.interruptions,
      result,
      monsterSize: result === "monster" ? verdict.size : null,
    };
    setGarden((current) => [record, ...current]);
    setDay(createFreshDay());
    setFinale(null);
    setFinaleDialogVisible(false);
    setView("garden");
  }

  function promiseToImprove() {
    setFinale("promise");
    window.setTimeout(() => archiveDay("plant"), 2100);
  }

  const todayLabel = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("today")}>
          <span className="brand-mark">fb</span>
          <span>Focus Biome</span>
        </button>
        <nav className="nav-tabs" aria-label="Навигация">
          <button className={view === "today" ? "active" : ""} onClick={() => setView("today")}>Сегодня</button>
          <button className={view === "garden" ? "active" : ""} onClick={() => setView("garden")}>
            Мой сад <span className="count-badge">{garden.length}</span>
          </button>
        </nav>
      </header>

      {view === "today" ? (
        <main className="today-layout">
          <section className="control-column">
            <div className="eyebrow"><span /> {todayLabel}</div>
            <h1 className="hero-title">
              <span>Вырасти что-то</span>
              <span>важное сегодня.</span>
            </h1>
            <p className="intro">Сфокусируйся на одной цели. Каждая минута работы становится частью живого растения.</p>

            <div className="focus-card">
              <label className="field-label" htmlFor="goal">Намерение дня</label>
              <input
                id="goal"
                value={day.goal}
                disabled={day.mode !== "idle"}
                onChange={(event) => setDay({ ...day, goal: event.target.value })}
                placeholder="Например, собрать первый прототип"
              />

              <div className="field-row">
                <div>
                  <span className="field-label">Тип работы</span>
                  <div className="select-wrap">
                    <select
                      value={day.category}
                      disabled={day.mode !== "idle"}
                      onChange={(event) => setDay({ ...day, category: event.target.value })}
                    >
                      {categoryOptions.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <span className="field-label">План</span>
                  <div className="duration-input">
                    <input
                      id="target-minutes"
                      type="number"
                      min="1"
                      max="720"
                      step="1"
                      inputMode="numeric"
                      aria-label="План в минутах"
                      value={day.targetMinutes === 0 ? "" : day.targetMinutes}
                      disabled={day.mode !== "idle"}
                      onChange={(event) => {
                        const value = event.target.valueAsNumber;
                        setDay({
                          ...day,
                          targetMinutes: Number.isFinite(value)
                            ? Math.min(720, Math.max(0, Math.trunc(value)))
                            : 0,
                        });
                      }}
                      onBlur={() => {
                        if (day.targetMinutes < 1) setDay({ ...day, targetMinutes: 25 });
                      }}
                    />
                    <span>мин</span>
                  </div>
                </div>
              </div>

              <div className="timer-block">
                <div>
                  <span className="timer-label">
                    {day.mode === "distracted" ? "Время отвлечения" : day.mode === "paused" ? "Пауза считается" : day.mode === "ready" ? "План выполнен" : "До цветения"}
                  </span>
                  <strong>
                    {day.mode === "ready"
                      ? "00:00"
                      : day.mode === "distracted" || day.mode === "paused"
                        ? formatClock(day.lostSeconds)
                        : formatClock(remaining)}
                  </strong>
                </div>
                <div className={`status-dot status-dot--${day.mode}`} title={day.mode} />
              </div>

              <div className="progress-track"><span style={{ width: `${progress * 100}%` }} /></div>

              {day.mode === "idle" && (
                <button className="primary-action" disabled={day.targetMinutes < 1} onClick={startFocus}>Начать фокус <span>→</span></button>
              )}
              {day.mode === "focus" && (
                <div className="action-grid">
                  <button className="secondary-action" onClick={() => enterLostMode("paused")}>Пауза</button>
                  <button className="danger-action" onClick={() => enterLostMode("distracted")}>Я отвлёкся</button>
                </div>
              )}
              {(day.mode === "paused" || day.mode === "distracted") && (
                <button className="primary-action return-action" onClick={startFocus}>Я вернулся <span>↗</span></button>
              )}
              {day.mode === "ready" && (
                <button className="primary-action" onClick={finishDay}>Завершить день <span>→</span></button>
              )}
              {day.mode !== "idle" && day.mode !== "ready" && (
                <button className="finish-link" onClick={finishDay}>Завершить день сейчас</button>
              )}
            </div>

          </section>

          <section className="scene-column">
            <BiomeScene day={day} finale={finale} monsterSize={verdict.size} />
            <div className="daily-stats">
              <div><span>Фокус</span><strong>{formatHumanMinutes(day.productiveSeconds)}</strong></div>
              <div><span>Потеряно</span><strong>{formatHumanMinutes(day.lostSeconds)}</strong></div>
              <div><span>Отвлечения</span><strong>{day.interruptions}</strong></div>
            </div>
          </section>

          {finale && finaleDialogVisible && (
            <div className="finale-backdrop" role="dialog" aria-modal="true">
              <div className="finale-card">
                {finale === "success" ? (
                  <>
                    <span className="finale-kicker">День завершён</span>
                    <h2>Растение остаётся в саду</h2>
                    <p>Сегодня фокуса было больше, чем пауз и отвлечений. Отличная почва.</p>
                    <button className="primary-action" onClick={() => archiveDay("plant")}>Посадить в сад <span>→</span></button>
                    <button className="modal-close" onClick={() => { setFinale(null); setFinaleDialogVisible(false); }}>Вернуться</button>
                  </>
                ) : (
                  <>
                    <span className="finale-kicker">Яйцо раскололось</span>
                    <h2>{verdict.size === "tiny" ? "Вылупился крохотный вредина" : verdict.size === "medium" ? "Монстр съел растение" : "Большой обжора всё съел"}</h2>
                    <p>Отвлечения победили на {formatHumanMinutes(verdict.deltaSeconds)}. Оставить нового жителя или попросить сад о прощении?</p>
                    {finale !== "promise" ? (
                      <div className="finale-actions">
                        <button className="primary-action" onClick={() => archiveDay("monster")}>Оставить монстрика</button>
                        <button className="promise-action" onClick={promiseToImprove}>Я обещаю исправиться</button>
                      </div>
                    ) : (
                      <div className="promise-message">Ладно-ладно. Он уже убегает…</div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      ) : (
        <main className="garden-view">
          <div className="garden-heading">
            <div>
              <div className="eyebrow"><span /> Личная экосистема</div>
              <h1>Мой сад</h1>
              <p>Здесь остаются растения продуктивных дней и монстры тех дней, когда отвлечения победили.</p>
            </div>
            <button className="primary-action garden-back" onClick={() => setView("today")}>Вернуться к фокусу <span>→</span></button>
          </div>

          {garden.length === 0 ? (
            <div className="empty-garden">
              <div className="empty-sprout">⌇</div>
              <h2>Здесь пока тихо</h2>
              <p>Заверши первый рабочий день — и у сада появится первый житель.</p>
              <button className="secondary-action" onClick={() => setView("today")}>Начать день</button>
            </div>
          ) : (
            <div className="garden-grid">
              {garden.map((record) => {
                const cardProgress = Math.min(1, record.productiveSeconds / (25 * 60));
                return (
                  <article className={`garden-plot garden-plot--${record.result}`} key={record.id}>
                    <div className="plot-date">{new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(new Date(`${record.dateKey}T12:00:00`))}</div>
                    <div className="plot-visual">
                      {record.result === "plant" ? (
                        <Plant seed={`${record.dateKey}:${record.goal}:${record.category}`} progress={cardProgress} compact />
                      ) : (
                        <svg
                          viewBox="0 0 300 270"
                          className="garden-monster"
                          role="img"
                          aria-label="Монстр отвлечений"
                        >
                          <Monster size={record.monsterSize ?? "tiny"} />
                        </svg>
                      )}
                    </div>
                    <span className="plot-category">{record.category}</span>
                    <h3>{record.goal}</h3>
                    <div className="plot-meta"><span>{formatHumanMinutes(record.productiveSeconds)} фокуса</span><span>{record.interruptions} отвл.</span></div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

export default App;
