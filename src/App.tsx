import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { WorkspaceProvider, useWorkspace } from './contexts/WorkspaceContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';
import { SkeletonBlock } from './components/ui/Primitives';
import { DashboardPage } from './pages/DashboardPage';
import { GroupFinderPage } from './pages/GroupFinderPage';
import { AudienceAnalyzerPage } from './pages/AudienceAnalyzerPage';
import { TelegramParserPage } from './pages/TelegramParserPage';
import { CompetitorResearchPage } from './pages/CompetitorResearchPage';
import { CampaignManagerPage } from './pages/CampaignManagerPage';
import { AutomationWorkflowsPage } from './pages/AutomationWorkflowsPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ConnectedAccountsPage } from './pages/ConnectedAccountsPage';
import { TasksPage } from './pages/TasksPage';
import { ReportsPage } from './pages/ReportsPage';
import { BillingPage } from './pages/BillingPage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpCenterPage } from './pages/HelpCenterPage';

function WorkspaceShell() {
  const { activeSection, isLoadingData } = useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage />;
      case 'group-finder':
        return <GroupFinderPage />;
      case 'audience-analyzer':
        return <AudienceAnalyzerPage />;
      case 'telegram-parser':
        return <TelegramParserPage />;
      case 'competitor-research':
        return <CompetitorResearchPage />;
      case 'campaigns':
        return <CampaignManagerPage />;
      case 'workflows':
        return <AutomationWorkflowsPage />;
      case 'ai-assistant':
        return <AIAssistantPage />;
      case 'connected-accounts':
        return <ConnectedAccountsPage />;
      case 'tasks':
        return <TasksPage />;
      case 'reports':
        return <ReportsPage />;
      case 'billing':
        return <BillingPage />;
      case 'settings':
        return <SettingsPage />;
      case 'help-center':
        return <HelpCenterPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-[#F2F2F5] flex">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 nexora-grid-bg opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 nexora-grain opacity-[0.022]"
      />

      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <TopNav onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 max-w-[1480px] w-full mx-auto">
          {isLoadingData ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <SkeletonBlock className="h-3.5 w-32" />
                <SkeletonBlock className="h-8 w-64" />
              </div>
              <SkeletonBlock className="h-[420px]" />
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonBlock key={i} className="h-28" />
                ))}
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {renderSection()}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceProvider>
          <WorkspaceShell />
        </WorkspaceProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
