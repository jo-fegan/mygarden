import { useCallback, useEffect, useRef, useState } from "react";
import { missingSupabaseVariables } from "./config.js";
import { supabase } from "./lib/supabase.js";
import { createYard, deleteYard, listYards, loadGardenSettings, loadYard, loadYardOverview, renameYard, saveWeatherPlace, saveYardLayout } from "./lib/database.js";
import ConfigError from "./components/ConfigError.jsx";
import SignIn from "./components/SignIn.jsx";
import YardEditor from "./components/YardEditor.jsx";
import YardHome from "./components/YardHome.jsx";
import StageDurationPage from "./components/StageDurationPage.jsx";
import PlantProfilePage from "./components/PlantProfilePage.jsx";

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [yards, setYards] = useState([]);
  const [yardsLoading, setYardsLoading] = useState(false);
  const [yardError, setYardError] = useState("");
  const [activeYard, setActiveYard] = useState(null);
  const [weatherPlace, setWeatherPlace] = useState("");
  const authUserId = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setYardError(error.message);
      authUserId.current = data?.session?.user.id || null;
      setSession(data?.session || null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const nextUserId = nextSession?.user.id || null;
      if (authUserId.current !== nextUserId) {
        authUserId.current = nextUserId;
        setActiveYard(null);
      }
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const refreshYards = useCallback(async () => {
    setYardsLoading(true);
    setYardError("");
    try {
      setYards(await listYards());
    } catch (error) {
      setYardError(error.message || "Could not load your yards.");
    } finally {
      setYardsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) refreshYards();
    else setYards([]);
  }, [session, refreshYards]);

  useEffect(() => {
    if (!session) {
      setWeatherPlace("");
      return;
    }
    loadGardenSettings().then(({ weather_place: place }) => setWeatherPlace(place)).catch((error) => {
      setYardError(error.message || "Could not load garden settings.");
    });
  }, [session]);

  async function handleSaveWeatherPlace(place) {
    const savedPlace = await saveWeatherPlace(place);
    setWeatherPlace(savedPlace);
  }

  async function handleCreateYard(name) {
    setYardError("");
    try {
      const yard = await createYard(name);
      setYards((current) => [...current, yard]);
      setActiveYard(yard);
      return true;
    } catch (error) {
      setYardError(error.message || "Could not create this yard.");
      return false;
    }
  }

  async function handleRenameYard(yardId, name) {
    const updated = await renameYard(yardId, name);
    setYards((current) => current.map((yard) => yard.id === updated.id ? updated : yard));
    setActiveYard(updated);
    return updated;
  }

  async function handleDeleteYard(yardId) {
    await deleteYard(yardId);
    setActiveYard(null);
    await refreshYards();
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setYardError(error.message);
  }

  useEffect(() => {
    if ("serviceWorker" in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
        console.error("Service worker registration failed:", error);
      });
    }
  }, []);

  if (missingSupabaseVariables.length) return <ConfigError missingVariables={missingSupabaseVariables} />;
  if (authLoading) {
    return <main className="page-shell"><p className="loading-message" role="status">Checking your sign-in…</p></main>;
  }
  if (!session) return <SignIn />;
  if (new URLSearchParams(window.location.search).get("view") === "stage-durations") {
    return <StageDurationPage />;
  }
  if (new URLSearchParams(window.location.search).get("view") === "manual-populate") {
    return <PlantProfilePage />;
  }
  if (activeYard) {
    return (
      <YardEditor
        yard={activeYard}
        onBack={() => { setActiveYard(null); refreshYards(); }}
        onLoad={loadYard}
        onSave={saveYardLayout}
        onRename={handleRenameYard}
        onDelete={handleDeleteYard}
        weatherPlace={weatherPlace}
        onSaveWeatherPlace={handleSaveWeatherPlace}
      />
    );
  }
  return (
    <YardHome
      yards={yards}
      loading={yardsLoading}
      error={yardError}
      onCreate={handleCreateYard}
      onOpen={setActiveYard}
      onLoadOverview={loadYardOverview}
      onSignOut={handleSignOut}
      weatherPlace={weatherPlace}
      onSaveWeatherPlace={handleSaveWeatherPlace}
    />
  );
}
