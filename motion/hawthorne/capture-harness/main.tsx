import { createRoot } from 'react-dom/client';
import './index.css';
import './utils/chartSetup';
import TodayView from './components/Dashboard/TodayView';
import ProgressView from './components/Dashboard/ProgressView';
import MealPlanView from './components/Dashboard/MealPlanView';
import LinhaRetaView from './components/Dashboard/LinhaRetaView';
import BottomNav, { type PatientTab } from './components/Dashboard/BottomNav';

const day = (offset: number) => {
  const value = new Date('2026-07-14T12:00:00-03:00');
  value.setDate(value.getDate() + offset);
  return value.toISOString().slice(0, 10);
};

const dailyLogs = Array.from({ length: 30 }, (_, index) => ({
  id: `demo-log-${index + 1}`,
  date: day(index - 29),
  energy: 1540 + ((index * 47) % 380),
  protein: 104 + ((index * 7) % 38),
  carbs: 145 + ((index * 11) % 45),
  fats: 45 + ((index * 5) % 18),
  weight: Number((78.6 - index * 0.045).toFixed(1)),
}));

const todayFoodLogs = [
  { id: 'demo-meal-1', date: day(0), time: '07:40:00', food: 'Iogurte natural, aveia e frutas', overview: 'Café da manhã demonstrativo', energy: 382, protein: 24, carbs: 51, fats: 10, picture: null, fromImage: false },
  { id: 'demo-meal-2', date: day(0), time: '12:35:00', food: 'Arroz, feijão, legumes e frango', overview: 'Almoço demonstrativo', energy: 618, protein: 46, carbs: 72, fats: 16, picture: null, fromImage: false },
  { id: 'demo-meal-3', date: day(0), time: '16:20:00', food: 'Fruta e castanhas', overview: 'Lanche demonstrativo', energy: 218, protein: 6, carbs: 28, fats: 10, picture: null, fromImage: false },
];

const activities = [
  ...Array.from({ length: 8 }, (_, index) => ({ type: 'peso', date: day(index * 4 - 28), value: Number((78.6 - index * 0.23).toFixed(1)), durationMin: null, notes: 'Dado sintético', source: 'demo', dateTime: `${day(index * 4 - 28)}T07:15:00` })),
  { type: 'treino', date: day(0), value: null, durationMin: 48, notes: 'Treino demonstrativo', source: 'demo', dateTime: `${day(0)}T18:00:00` },
];

const readings = Array.from({ length: 73 }, (_, index) => {
  const minutes = index * 20;
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const mealWave = [8 * 60, 13 * 60, 19 * 60].reduce((sum, target) => sum + 34 * Math.exp(-Math.pow(minutes - target, 2) / (2 * 58 * 58)), 0);
  const exerciseDip = -12 * Math.exp(-Math.pow(minutes - 18 * 60, 2) / (2 * 48 * 48));
  const baseline = 91 + 5 * Math.sin(index / 4.2) + 3 * Math.cos(index / 2.9);
  const glucose = Math.round(baseline + mealWave + exerciseDip);
  const local = `${day(0)}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
  return { id: `demo-reading-${index + 1}`, measuredAtLocal: local, measuredAtUtc: `${day(0)}T${String((hour + 3) % 24).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`, glucoseMgdl: glucose };
});

const mealPlan = {
  plano: {
    cafe: [
      { id: 1, tipo: 'plano', refeicao: 'cafe', opcao: 'Iogurte, aveia e frutas', descricao: 'Iogurte natural, aveia em flocos, morangos e sementes.', kcal: 390, protein: 25, carbs: 50, fat: 11 },
      { id: 2, tipo: 'plano', refeicao: 'cafe', opcao: 'Ovos e pão de fermentação natural', descricao: 'Ovos mexidos, pão de fermentação natural e fruta.', kcal: 420, protein: 27, carbs: 43, fat: 16 },
    ],
    almoco: [
      { id: 3, tipo: 'plano', refeicao: 'almoco', opcao: 'Prato brasileiro equilibrado', descricao: 'Arroz, feijão, proteína magra, legumes e salada.', kcal: 610, protein: 45, carbs: 72, fat: 16 },
      { id: 4, tipo: 'plano', refeicao: 'almoco', opcao: 'Bowl de grãos e frango', descricao: 'Quinoa, frango, vegetais assados e folhas.', kcal: 575, protein: 43, carbs: 58, fat: 18 },
    ],
    lanche_tarde: [
      { id: 5, tipo: 'plano', refeicao: 'lanche_tarde', opcao: 'Fruta, iogurte e castanhas', descricao: 'Combinação demonstrativa para a rotina.', kcal: 285, protein: 16, carbs: 30, fat: 11 },
    ],
  },
  favoritas: [],
};

const demoPatient = {
  id: 'demo-patient', grupo: 'demo-patient', name: 'Paciente demonstrativo', startDate: '2026-06-15', endDate: '2026-09-15',
  targets: { energy: 1850, protein: 130, carbs: 190, fats: 60 }, initialWeight: 78.6, finalWeight: 72,
  goal: 'Demonstração de interface', medication: '', email: '',
};

const summary = {
  id: 'demo-summary', date: day(0), dailyAvgMgdl: 103, tir70140Pct: 91, tarGt140Pct: 4, cvPct: 17, sensorWarmup: false,
  fastingMgdl: 92, fastingMedianMgdl: 92, fastingStatus: 'adequate', fastingConfidence: 0.94, fastingTimeGt100Min: 0,
  score: { value: 88, label: 'consistente', components: [] }, status: 'ready', dataQualityScore: 96, confidence: 0.94,
  ruleVersion: 'demo-v1', analysisVersion: 'synthetic-demo', generatedAt: `${day(0)}T23:50:00-03:00`,
};

const mealImpacts = [
  { id: 'demo-impact-1', date: day(0), mealStartLocal: `${day(0)}T07:40:00`, preMgdl: 91, peakMgdl: 126, deltaMgdl: 35, timeToPeakMin: 48, mealLabel: 'Café da manhã' },
  { id: 'demo-impact-2', date: day(0), mealStartLocal: `${day(0)}T12:35:00`, preMgdl: 94, peakMgdl: 133, deltaMgdl: 39, timeToPeakMin: 52, mealLabel: 'Almoço' },
];

const jsonResponse = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

window.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.origin);
  if (init?.method && init.method !== 'GET') return jsonResponse({ success: true });
  if (url.pathname === '/api/health') return jsonResponse({ status: 'ok', sheetsConnected: true });
  if (url.pathname === '/api/patients/demo-patient') return jsonResponse(demoPatient);
  if (url.pathname === '/api/daily-logs/demo-patient') return jsonResponse(dailyLogs);
  if (url.pathname === '/api/food-logs/demo-patient') return jsonResponse(todayFoodLogs);
  if (url.pathname === '/api/activities/demo-patient') return jsonResponse(activities);
  if (url.pathname === '/api/meal-plan/demo-patient') return jsonResponse(mealPlan);
  if (url.pathname === '/api/bioimpedancia/demo-patient') return jsonResponse([]);
  if (url.pathname === '/api/lab-results/demo-patient') return jsonResponse({ panels: [], dates: [], totalMarkers: 0 });
  if (url.pathname === '/api/energy-model/demo-patient') return jsonResponse({
    profile: { sex: 'female', age: 41, height_cm: 168, PAL0: 1.48 },
    series: dailyLogs.map((item) => ({ date: item.date, weight_kg: item.weight, EI_rep_kcal: item.energy })),
  });
  if (url.pathname === '/api/cgm/demo-patient/daily-summary') {
    return url.searchParams.get('preview') === '1'
      ? jsonResponse({ preview: summary, summaries: [summary] })
      : jsonResponse({ summaries: [summary] });
  }
  if (url.pathname === '/api/cgm/demo-patient/readings') return jsonResponse({ readings, availableRange: { firstReadingDate: day(-6), lastReadingDate: day(0) }, availableDates: Array.from({ length: 7 }, (_, i) => day(i - 6)) });
  if (url.pathname === '/api/cgm/demo-patient/meal-impacts') return jsonResponse({ impacts: mealImpacts });
  throw new Error(`Capture network blocked: ${url.pathname}${url.search}`);
};

function CaptureApp() {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') || 'today';
  const active: PatientTab = view === 'progress' ? 'progress' : view === 'plan' ? 'meal-plan' : 'today';
  return (
    <div className="capture-shell">
      <div className="capture-watermark" aria-label="Dados sintéticos">PACIENTE DEMONSTRATIVO · DADOS SINTÉTICOS</div>
      <div className="capture-content">
        {view === 'today' && <TodayView userId="demo-patient" onOpenLinhaReta={() => {}} />}
        {view === 'progress' && <ProgressView userId="demo-patient" protocolSince="2026-06-15" />}
        {view === 'plan' && <MealPlanView grupoId="demo-patient" />}
        {view === 'linha-reta' && <LinhaRetaView grupoId="demo-patient" onBack={() => {}} />}
      </div>
      {view !== 'linha-reta' && <BottomNav activeTab={active} onTabChange={() => {}} />}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<CaptureApp />);
