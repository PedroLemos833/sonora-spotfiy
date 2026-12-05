// Conexão do site com o banco de dados (Cloud Firestore)
// Este arquivo é escrito uma vez e reaproveitado em todas as páginas.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Configuração do projeto "sonora-2026" (Firebase > Configurações do projeto > Seus apps)
const firebaseConfig = {
  apiKey: "AIzaSyBPd2SEV3wvqGteBaxxbdai9X37N-FkqfE",
  authDomain: "sonora-2026.firebaseapp.com",
  projectId: "sonora-2026",
  storageBucket: "sonora-2026.firebasestorage.app",
  messagingSenderId: "190436674500",
  appId: "1:190436674500:web:b6ac6216e46d9d20d47291",
  measurementId: "G-YYZNVZWREN"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
