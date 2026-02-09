import { useState, lazy, Suspense } from 'react';
import LaunchPage from './components/LaunchPage';
import ErrorBoundary from './components/ErrorBoundary';
import SimpleLoader from './components/SimpleLoader';
import './App.css';

const LoaderExperience = lazy(() => import('./components/LoaderExperience'));

function App() {
  const [showLoader, setShowLoader] = useState(false);

  return (
    <>
      {!showLoader && <LaunchPage onLaunch={() => setShowLoader(true)} />}
      {showLoader && (
        <ErrorBoundary fallback={<SimpleLoader />}>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center bg-surabhi-dark">
                <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              </div>
            }
          >
            <LoaderExperience />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
}

export default App;
