import React, { useState } from 'react';
import { PRESET_SCENARIOS } from './data/cropMetadata';
import {
  loadHistory,
  loadUserProfile,
  saveHistory,
  saveUserProfile,
} from './lib/storage';
import { PredictionHistoryItem, SoilInput, UserProfile } from './types';
import { LandingPage } from './components/LandingPage';
import { NavTab, SidebarLayout } from './components/SidebarLayout';
import { OverviewPage } from './components/OverviewPage';
import { PredictStudioPage } from './components/PredictStudioPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import { CropCatalogPage } from './components/CropCatalogPage';
import { BatchPredictPage } from './components/BatchPredictPage';
import { HistoryProfilePage } from './components/HistoryProfilePage';

export function App() {
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [user, setUser] = useState<UserProfile>(() => loadUserProfile());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [history, setHistory] = useState<PredictionHistoryItem[]>(() =>
    loadHistory()
  );

  // Shared Studio state initialized to Notebook Cell 29 Padi preset
  const [studioSoil, setStudioSoil] = useState<SoilInput>({
    ...PRESET_SCENARIOS[0].values,
  });
  const [studioPlotName, setStudioPlotName] = useState<string>(
    PRESET_SCENARIOS[0].name
  );

  const handleEnterDashboard = (
    targetTab: NavTab = 'overview',
    presetSoil?: SoilInput,
    presetName?: string
  ) => {
    if (presetSoil) setStudioSoil({ ...presetSoil });
    if (presetName) setStudioPlotName(presetName);
    setActiveTab(targetTab);
    setShowLanding(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateUser = (next: UserProfile) => {
    saveUserProfile(next);
    setUser(next);
  };

  const handleSaveHistory = (item: PredictionHistoryItem) => {
    setHistory((prev) => {
      const next = [item, ...prev].slice(0, 50);
      saveHistory(next);
      return next;
    });
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  const handleLoadIntoStudio = (soil: SoilInput, plotName?: string) => {
    setStudioSoil({ ...soil });
    if (plotName) setStudioPlotName(plotName);
    setActiveTab('predict');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (showLanding) {
    return <LandingPage onEnterDashboard={handleEnterDashboard} />;
  }

  return (
    <SidebarLayout
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      user={user}
      onBackToLanding={() => {
        setShowLanding(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      historyCount={history.length}
    >
      {activeTab === 'overview' && (
        <OverviewPage
          user={user}
          history={history}
          onNavigate={setActiveTab}
          onLoadIntoStudio={handleLoadIntoStudio}
        />
      )}

      {activeTab === 'predict' && (
        <PredictStudioPage
          soil={studioSoil}
          plotName={studioPlotName}
          onChangeSoil={setStudioSoil}
          onChangePlotName={setStudioPlotName}
          onSaveHistory={handleSaveHistory}
        />
      )}

      {activeTab === 'analytics' && <AnalyticsPage />}

      {activeTab === 'catalog' && (
        <CropCatalogPage onLoadIntoStudio={handleLoadIntoStudio} />
      )}

      {activeTab === 'batch' && (
        <BatchPredictPage onLoadIntoStudio={handleLoadIntoStudio} />
      )}

      {activeTab === 'history' && (
        <HistoryProfilePage
          user={user}
          history={history}
          onUpdateUser={handleUpdateUser}
          onDeleteHistory={handleDeleteHistory}
          onClearHistory={handleClearHistory}
          onLoadIntoStudio={handleLoadIntoStudio}
        />
      )}
    </SidebarLayout>
  );
}

export default App;
