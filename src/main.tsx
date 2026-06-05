// monaco-setup은 반드시 최상단에서 먼저 실행되어야 한다 (worker/loader/진단 설정).
import "./monaco-setup";

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
