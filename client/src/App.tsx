import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import ModeSelect from "@/pages/mode-select";
import CameraView from "@/pages/camera-view";
import Result from "@/pages/result";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/mode-select" component={ModeSelect} />
      <Route path="/camera" component={CameraView} />
      <Route path="/result" component={Result} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Router />
    </QueryClientProvider>
  );
}

export default App;
