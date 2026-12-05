/**
 * 程式名稱：App.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:23
 * 程式用途：組合主框架、延遲載入九大認知訓練模組並傳遞返回主畫面導覽控制
 */

import React, { Suspense, lazy, useCallback, useState } from 'react';
import type { SessionPhase } from './core/types';
import { I18nProvider, useI18n } from './i18n/context';
import { Dashboard } from './ui/Dashboard';
import { Layout, type ActiveRoute } from './ui/Layout';

const SchulteView = lazy(() =>
  import('./modules/schulte/View').then((m) => ({ default: m.SchulteView })),
);
const MotView = lazy(() =>
  import('./modules/mot/View').then((m) => ({ default: m.MotView })),
);
const TmtView = lazy(() =>
  import('./modules/tmt/View').then((m) => ({ default: m.TmtView })),
);
const StroopView = lazy(() =>
  import('./modules/stroop/View').then((m) => ({ default: m.StroopView })),
);
const FlankerView = lazy(() =>
  import('./modules/flanker/View').then((m) => ({ default: m.FlankerView })),
);
const SdmtView = lazy(() =>
  import('./modules/sdmt/View').then((m) => ({ default: m.SdmtView })),
);
const DualNBackView = lazy(() =>
  import('./modules/dual-n-back/View').then((m) => ({ default: m.DualNBackView })),
);
const CorsiView = lazy(() =>
  import('./modules/corsi/View').then((m) => ({ default: m.CorsiView })),
);
const RsvpView = lazy(() =>
  import('./modules/rsvp/View').then((m) => ({ default: m.RsvpView })),
);

const AppShell: React.FC = () => {
  const { t } = useI18n();
  const [route, setRoute] = useState<ActiveRoute>('dashboard');
  const [sessionPhase, setSessionPhase] = useState<SessionPhase>('IDLE');
  const [refreshSignal, setRefreshSignal] = useState(0);

  const handleSelectRoute = useCallback((next: ActiveRoute) => {
    setSessionPhase('IDLE');
    setRoute(next);
  }, []);

  const handleReturnHome = useCallback(() => {
    setSessionPhase('IDLE');
    setRoute('dashboard');
  }, []);

  const handleSessionSaved = useCallback(() => {
    setRefreshSignal((c) => c + 1);
  }, []);

  return (
    <Layout activeRoute={route} onSelectRoute={handleSelectRoute} sessionPhase={sessionPhase}>
      <Suspense
        fallback={
          <div className="p-10 text-center text-sm text-[#74777f]">{t.common.loadingModule}</div>
        }
      >
        {route === 'dashboard' && (
          <Dashboard refreshSignal={refreshSignal} onLaunchModule={handleSelectRoute} />
        )}
        {route === 'schulte' && (
          <SchulteView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'mot' && (
          <MotView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'tmt' && (
          <TmtView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'stroop' && (
          <StroopView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'flanker' && (
          <FlankerView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'sdmt' && (
          <SdmtView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'dual-n-back' && (
          <DualNBackView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'corsi' && (
          <CorsiView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
        {route === 'rsvp' && (
          <RsvpView
            onPhaseChange={setSessionPhase}
            onSessionSaved={handleSessionSaved}
            onReturnHome={handleReturnHome}
          />
        )}
      </Suspense>
    </Layout>
  );
};

export const App: React.FC = () => (
  <I18nProvider>
    <AppShell />
  </I18nProvider>
);
